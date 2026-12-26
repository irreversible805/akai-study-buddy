package com.xiaoq.guard;

import android.app.KeyguardManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.app.admin.DevicePolicyManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.provider.Settings;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

public class GuardService extends Service {
    public static final String PREFS = "xiaoq";
    private static final String CHANNEL_ID = "xiaoq_guard";
    private static final int NOTIFY_ID = 1;
    public static final int DEFAULT_THRESHOLD_MS = 4000;

    public static volatile boolean running = false;
    public static volatile boolean connected = false;
    public static volatile boolean focusing = false;
    public static volatile int thresholdMs = DEFAULT_THRESHOLD_MS;
    public static volatile String lastError = "";
    public static volatile String updateNote = "";

    private volatile boolean stopped = false;
    private volatile boolean updating = false;
    private volatile Socket socket;
    private final Object writeLock = new Object();
    private final Handler handler = new Handler(Looper.getMainLooper());
    private Thread workerThread;
    private WifiManager.WifiLock wifiLock;
    private long unlockSince = 0;
    private boolean warnedAdmin = false;
    private String notifyText = "";

    public static void start(Context ctx) {
        Intent intent = new Intent(ctx, GuardService.class);
        if (Build.VERSION.SDK_INT >= 26) ctx.startForegroundService(intent);
        else ctx.startService(intent);
    }

    public static void stop(Context ctx) {
        ctx.stopService(new Intent(ctx, GuardService.class));
    }

    @Override
    public void onCreate() {
        super.onCreate();
        running = true;
        connected = false;
        focusing = false;
        thresholdMs = DEFAULT_THRESHOLD_MS;
        lastError = "";
        unlockSince = 0;
        warnedAdmin = false;
        updating = false;
        createChannel();
        startForeground(NOTIFY_ID, buildNotification("正在连接电脑…"));
        acquireWifiLock();
        stopped = false;
        workerThread = new Thread(new Runnable() {
            @Override
            public void run() {
                connectionLoop();
            }
        }, "xiaoq-socket");
        workerThread.start();
        handler.post(poller);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        stopped = true;
        running = false;
        connected = false;
        focusing = false;
        handler.removeCallbacks(poller);
        closeSocket();
        releaseWifiLock();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (nm == null) return;
            NotificationChannel ch = new NotificationChannel(CHANNEL_ID, "阿楷专注监督", NotificationManager.IMPORTANCE_LOW);
            ch.setDescription("专注期间监测手机亮屏并自动息屏");
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
    }

    private Notification buildNotification(String text) {
        Intent open = new Intent(this, MainActivity.class);
        PendingIntent pi = PendingIntent.getActivity(this, 0, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) b = new Notification.Builder(this, CHANNEL_ID);
        else b = new Notification.Builder(this);
        b.setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle("阿楷 · 手机专注监督")
                .setContentText(text)
                .setContentIntent(pi)
                .setOngoing(true);
        if (Build.VERSION.SDK_INT >= 21) b.setPriority(Notification.PRIORITY_LOW);
        return b.build();
    }

    private void updateNotification(String text) {
        if (text.equals(notifyText)) return;
        notifyText = text;
        try {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (nm != null) nm.notify(NOTIFY_ID, buildNotification(text));
        } catch (Exception ignored) {
        }
    }

    private void acquireWifiLock() {
        try {
            WifiManager wm = (WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE);
            if (wm != null) {
                wifiLock = wm.createWifiLock(WifiManager.WIFI_MODE_FULL_HIGH_PERF, "xiaoq:guard");
                wifiLock.setReferenceCounted(false);
                wifiLock.acquire();
            }
        } catch (Exception ignored) {
        }
    }

    private void releaseWifiLock() {
        try {
            if (wifiLock != null && wifiLock.isHeld()) wifiLock.release();
        } catch (Exception ignored) {
        }
        wifiLock = null;
    }

    private void closeSocket() {
        Socket s = socket;
        socket = null;
        if (s != null) {
            try {
                s.close();
            } catch (Exception ignored) {
            }
        }
    }

    private void sendLine(String line) {
        synchronized (writeLock) {
            Socket s = socket;
            if (s == null) return;
            try {
                OutputStream os = s.getOutputStream();
                os.write((line + "\n").getBytes(StandardCharsets.UTF_8));
                os.flush();
            } catch (Exception ignored) {
            }
        }
    }

    private static void sleepQuiet(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException ignored) {
        }
    }

    private void connectionLoop() {
        while (!stopped) {
            SharedPreferences sp = getSharedPreferences(PREFS, MODE_PRIVATE);
            String token = sp.getString("token", "");
            String hostsJson = sp.getString("hosts", "[]");
            int port = sp.getInt("port", 0);
            if (token.isEmpty() || port <= 0) {
                lastError = "尚未绑定电脑";
                break;
            }
            boolean badToken = false;
            long retryDelay = 1200;
            try {
                JSONArray arr = new JSONArray(hostsJson);
                Socket sock = null;
                for (int i = 0; i < arr.length() && sock == null && !stopped; i++) {
                    String host = arr.optString(i, "").trim();
                    if (host.isEmpty()) continue;
                    Socket candidate = new Socket();
                    try {
                        candidate.connect(new InetSocketAddress(host, port), 2500);
                        sock = candidate;
                    } catch (Exception e) {
                        try {
                            candidate.close();
                        } catch (Exception ignored) {
                        }
                    }
                }
                if (sock == null) throw new java.io.IOException("连不上电脑");
                if (stopped) {
                    try { sock.close(); } catch (Exception ignored) {}
                    break;
                }
                socket = sock;
                sock.setTcpNoDelay(true);

                JSONObject hello = new JSONObject();
                hello.put("type", "hello");
                hello.put("token", token);
                hello.put("model", Build.MODEL);
                hello.put("android", Build.VERSION.RELEASE);
                hello.put("app", 1);
                hello.put("version", selfVersionCode());
                hello.put("versionName", selfVersionName());
                sendLine(hello.toString());

                BufferedReader reader = new BufferedReader(new InputStreamReader(sock.getInputStream(), StandardCharsets.UTF_8));
                String line;
                while (!stopped && (line = reader.readLine()) != null) {
                    JSONObject msg;
                    try {
                        msg = new JSONObject(line);
                    } catch (Exception e) {
                        continue;
                    }
                    String type = msg.optString("type", "");
                    if ("ack".equals(type)) {
                        if (msg.optBoolean("ok", false)) {
                            connected = true;
                            lastError = "";
                            warnedAdmin = false;
                            updateNotification("已连接电脑 · 等待专注");
                        } else {
                            connected = false;
                            badToken = true;
                            lastError = "绑定已失效，请在电脑上刷新二维码后重新扫码";
                            updateNotification("绑定已失效，请重新扫码");
                            break;
                        }
                    } else if ("state".equals(type)) {
                        boolean nextFocus = msg.optBoolean("focusing", false);
                        int t = msg.optInt("thresholdMs", DEFAULT_THRESHOLD_MS);
                        int nextThreshold = Math.max(1000, Math.min(60000, t));
                        if (nextFocus != focusing || nextThreshold != thresholdMs) {
                            focusing = nextFocus;
                            thresholdMs = nextThreshold;
                            if (!focusing) {
                                unlockSince = 0;
                                warnedAdmin = false;
                                updateNotification("已连接电脑 · 等待专注");
                            } else {
                                updateNotification("专注监督中：解锁亮屏超过 " + (thresholdMs / 1000) + " 秒自动息屏");
                            }
                        }
                    } else if ("ping".equals(type)) {
                        JSONObject pong = new JSONObject();
                        pong.put("type", "pong");
                        sendLine(pong.toString());
                    } else if ("update".equals(type)) {
                        int vc = msg.optInt("versionCode", 0);
                        String vn = msg.optString("versionName", "");
                        long sz = msg.optLong("size", 0);
                        String sha = msg.optString("sha256", "");
                        if (vc > selfVersionCode() && sz > 0 && sha.length() == 64 && !updating) {
                            startUpdate(vc, vn, sz, sha);
                        }
                    }
                }
            } catch (Exception e) {
                if (!stopped) {
                    lastError = e.getMessage() == null ? "连接中断" : e.getMessage();
                }
            } finally {
                // 电脑端退出时收不到「专注结束」，连接一断就必须停止锁屏
                connected = false;
                focusing = false;
                unlockSince = 0;
                warnedAdmin = false;
                closeSocket();
                if (!badToken && !stopped) updateNotification("未连接电脑 · 监督已暂停");
            }
            if (stopped) break;
            retryDelay = badToken ? 5000 : 1200;
            sleepQuiet(retryDelay);
        }
        if (!stopped && "尚未绑定电脑".equals(lastError)) {
            stopSelf();
        }
    }

    private final Runnable poller = new Runnable() {
        @Override
        public void run() {
            try {
                poll();
            } catch (Exception ignored) {
            }
            if (!stopped) handler.postDelayed(this, 300);
        }
    };

    private void poll() {
        if (!connected || !focusing) {
            unlockSince = 0;
            warnedAdmin = false;
            return;
        }
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        KeyguardManager km = (KeyguardManager) getSystemService(KEYGUARD_SERVICE);
        boolean interactive = pm != null && pm.isInteractive();
        boolean locked = km != null && km.isKeyguardLocked();
        boolean using = interactive && !locked;
        long now = SystemClock.elapsedRealtime();
        if (!using) {
            unlockSince = 0;
            return;
        }
        if (unlockSince == 0) {
            unlockSince = now;
            return;
        }
        if (now - unlockSince < thresholdMs) return;
        DevicePolicyManager dpm = (DevicePolicyManager) getSystemService(DEVICE_POLICY_SERVICE);
        ComponentName admin = new ComponentName(this, GuardAdminReceiver.class);
        if (dpm != null && dpm.isAdminActive(admin)) {
            try {
                dpm.lockNow();
                JSONObject msg = new JSONObject();
                msg.put("type", "locked");
                msg.put("at", System.currentTimeMillis());
                sendLine(msg.toString());
                unlockSince = now;
            } catch (Exception e) {
                sendNeedAdmin();
            }
        } else {
            unlockSince = now;
            sendNeedAdmin();
        }
    }

    private void sendNeedAdmin() {
        if (warnedAdmin) return;
        warnedAdmin = true;
        try {
            JSONObject msg = new JSONObject();
            msg.put("type", "need-admin");
            sendLine(msg.toString());
        } catch (Exception ignored) {
        }
    }

    private int selfVersionCode() {
        try {
            PackageInfo info = getPackageManager().getPackageInfo(getPackageName(), 0);
            return info.versionCode;
        } catch (Exception e) {
            return 0;
        }
    }

    private String selfVersionName() {
        try {
            PackageInfo info = getPackageManager().getPackageInfo(getPackageName(), 0);
            return info.versionName == null ? "" : info.versionName;
        } catch (Exception e) {
            return "";
        }
    }

    // ---- 自动跟随电脑版更新：向电脑下载新版 APK、校验，再交给系统安装器确认安装 ----
    private void startUpdate(final int versionCode, final String versionName, final long size, final String sha256) {
        updating = true;
        String label = versionName.isEmpty() ? String.valueOf(versionCode) : versionName;
        updateNote = "正在下载更新 v" + label;
        updateNotification("发现新版本 v" + label + "，正在下载更新…");
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    File file = new File(getCacheDir(), "xiaoq-update-" + versionCode + ".apk");
                    boolean cached = file.exists() && file.length() == size && sha256Hex(file).equalsIgnoreCase(sha256);
                    if (!cached) {
                        downloadApk(file, size);
                        if (file.length() != size || !sha256Hex(file).equalsIgnoreCase(sha256)) {
                            file.delete();
                            throw new java.io.IOException("更新包校验失败");
                        }
                    }
                    installApk(file, versionCode, versionName, size);
                } catch (Exception e) {
                    updating = false;
                    String reason = e.getMessage() == null ? "请稍后再试" : e.getMessage();
                    updateNote = "自动更新失败：" + reason;
                    updateNotification("更新未完成：" + reason);
                }
            }
        }, "xiaoq-update").start();
    }

    private void downloadApk(File file, long size) throws Exception {
        SharedPreferences sp = getSharedPreferences(PREFS, MODE_PRIVATE);
        String token = sp.getString("token", "");
        String hostsJson = sp.getString("hosts", "[]");
        int port = sp.getInt("port", 0);
        JSONArray arr = new JSONArray(hostsJson);
        Exception last = new java.io.IOException("连不上电脑");
        for (int i = 0; i < arr.length(); i++) {
            String host = arr.optString(i, "").trim();
            if (host.isEmpty()) continue;
            Socket s = new Socket();
            try {
                s.connect(new InetSocketAddress(host, port), 2500);
                s.setSoTimeout(15000);
                OutputStream os = s.getOutputStream();
                os.write(("xqapk " + token + "\n").getBytes(StandardCharsets.UTF_8));
                os.flush();
                InputStream in = s.getInputStream();
                String header = readLine(in);
                if (header == null || !header.startsWith("xqapk ")) throw new java.io.IOException("电脑端暂未提供更新");
                String arg = header.substring(6).trim();
                if (!arg.matches("\\d+")) throw new java.io.IOException("更新包尚未就绪");
                long want = Long.parseLong(arg);
                if (want != size) throw new java.io.IOException("更新包大小不符");
                File tmp = new File(file.getAbsolutePath() + ".part");
                FileOutputStream out = new FileOutputStream(tmp);
                byte[] buf = new byte[16384];
                long got = 0;
                while (got < want) {
                    int n = in.read(buf, 0, (int) Math.min(buf.length, want - got));
                    if (n < 0) break;
                    out.write(buf, 0, n);
                    got += n;
                }
                out.flush();
                out.getFD().sync();
                out.close();
                try { s.close(); } catch (Exception ignored) {}
                if (got != want) {
                    tmp.delete();
                    throw new java.io.IOException("下载中断");
                }
                if (file.exists()) file.delete();
                if (!tmp.renameTo(file)) throw new java.io.IOException("无法保存更新包");
                return;
            } catch (Exception e) {
                last = e;
                try { s.close(); } catch (Exception ignored) {}
            }
        }
        throw last;
    }

    private static String readLine(InputStream in) throws java.io.IOException {
        StringBuilder sb = new StringBuilder();
        int c;
        while ((c = in.read()) >= 0) {
            if (c == '\n') break;
            if (c != '\r') sb.append((char) c);
            if (sb.length() > 500) break;
        }
        return sb.length() == 0 ? null : sb.toString();
    }

    private static String sha256Hex(File file) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        FileInputStream in = new FileInputStream(file);
        try {
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) md.update(buf, 0, n);
        } finally {
            try { in.close(); } catch (Exception ignored) {}
        }
        StringBuilder sb = new StringBuilder();
        for (byte b : md.digest()) sb.append(String.format("%02x", b));
        return sb.toString();
    }

    private void installApk(File file, int versionCode, String versionName, long size) throws Exception {
        String label = versionName.isEmpty() ? String.valueOf(versionCode) : versionName;
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            updating = false;
            updateNote = "请在系统设置里允许「阿楷专注」安装未知应用，再回到本应用继续更新";
            updateNotification("请允许安装未知应用以完成更新");
            try {
                Intent allow = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()));
                allow.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(allow);
            } catch (Exception ignored) {
            }
            return;
        }
        PackageInstaller installer = getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setSize(size);
        int sessionId = installer.createSession(params);
        PackageInstaller.Session session = installer.openSession(sessionId);
        try {
            FileInputStream in = new FileInputStream(file);
            OutputStream out = session.openWrite("xiaoq-update.apk", 0, size);
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            out.flush();
            session.fsync(out);
            out.close();
            in.close();
            Intent intent = new Intent(this, UpdateReceiver.class);
            PendingIntent pi = PendingIntent.getBroadcast(this, sessionId, intent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE);
            session.commit(pi.getIntentSender());
            updating = false;
            updateNote = "正在安装更新 v" + label;
            updateNotification("正在安装新版本 v" + label + "…");
        } finally {
            try { session.close(); } catch (Exception ignored) {}
        }
    }
}
