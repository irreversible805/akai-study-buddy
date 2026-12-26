package com.xiaoq.guard;

import android.app.Activity;
import android.app.admin.DevicePolicyManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.os.Handler;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

public class MainActivity extends Activity {
    private TextView statusView;
    private TextView hintView;
    private Button scanBtn;
    private Button adminBtn;
    private Button unbindBtn;
    private final Handler handler = new Handler();

    private final Runnable refresher = new Runnable() {
        @Override
        public void run() {
            refreshStatus();
            handler.postDelayed(this, 500);
        }
    };

    private int dp(int value) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, value, getResources().getDisplayMetrics()));
    }

    private Button makeButton(String text, boolean primary) {
        Button b = new Button(this);
        b.setText(text);
        b.setAllCaps(false);
        b.setTextSize(16);
        b.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.NORMAL));
        GradientDrawable bg = new GradientDrawable();
        bg.setCornerRadius(dp(10));
        if (primary) {
            bg.setColor(Color.rgb(94, 78, 62));
            b.setTextColor(Color.rgb(250, 246, 238));
        } else {
            bg.setColor(Color.rgb(236, 230, 220));
            b.setTextColor(Color.rgb(94, 78, 62));
        }
        b.setBackground(bg);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, dp(48));
        lp.topMargin = dp(12);
        b.setLayoutParams(lp);
        return b;
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(Color.rgb(250, 247, 241));
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        int pad = dp(22);
        root.setPadding(pad, pad, pad, pad);
        scroll.addView(root);

        TextView title = new TextView(this);
        title.setText("阿楷 · 手机专注监督");
        title.setTextSize(22);
        title.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD));
        title.setTextColor(Color.rgb(52, 44, 36));
        root.addView(title);

        TextView sub = new TextView(this);
        sub.setText("专注时段里，手机一旦解锁亮屏超过设定的秒数，会自动息屏。动画和计时都在电脑上的阿楷那里，这里只管手机。");
        sub.setTextSize(14);
        sub.setTextColor(Color.rgb(120, 105, 90));
        sub.setLineSpacing(dp(3), 1f);
        LinearLayout.LayoutParams subLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        subLp.topMargin = dp(6);
        root.addView(sub, subLp);

        statusView = new TextView(this);
        statusView.setTextSize(15);
        statusView.setTextColor(Color.rgb(52, 44, 36));
        statusView.setLineSpacing(dp(4), 1f);
        statusView.setBackgroundColor(Color.rgb(241, 235, 225));
        statusView.setPadding(dp(14), dp(14), dp(14), dp(14));
        LinearLayout.LayoutParams stLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        stLp.topMargin = dp(16);
        root.addView(statusView, stLp);

        scanBtn = makeButton("扫二维码绑定电脑", true);
        root.addView(scanBtn);

        adminBtn = makeButton("开启锁屏权限（必需）", true);
        root.addView(adminBtn);

        unbindBtn = makeButton("断开绑定", false);
        root.addView(unbindBtn);

        hintView = new TextView(this);
        hintView.setText("使用步骤：\n1. 电脑打开阿楷 → 设置 → 手机专注监督，打开开关，出现二维码；\n2. 点「扫二维码绑定电脑」，对准电脑屏幕上的二维码；\n3. 点「开启锁屏权限」，在系统弹窗里点「激活」；\n4. 保持手机与本机在同一 Wi-Fi（或插着电脑 USB 共享网络）；\n5. 华为手机建议在 设置 → 应用 → 应用启动管理 里把阿楷专注改为「手动管理」并允许后台活动，避免被系统清理；\n6. 绑定后手机端会自动跟随电脑版更新：电脑上的阿楷升级后，手机连上电脑会自动下载新版本并弹出系统安装确认，点「更新」即可（若提示，请允许阿楷专注安装未知应用）。");
        hintView.setTextSize(13);
        hintView.setTextColor(Color.rgb(130, 116, 100));
        hintView.setLineSpacing(dp(4), 1f);
        LinearLayout.LayoutParams hintLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        hintLp.topMargin = dp(18);
        root.addView(hintView, hintLp);

        setContentView(scroll);

        scanBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                startActivity(new Intent(MainActivity.this, ScanActivity.class));
            }
        });

        adminBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                DevicePolicyManager dpm = (DevicePolicyManager) getSystemService(Context.DEVICE_POLICY_SERVICE);
                ComponentName admin = new ComponentName(MainActivity.this, GuardAdminReceiver.class);
                if (dpm != null && dpm.isAdminActive(admin)) return;
                Intent intent = new Intent(DevicePolicyManager.ACTION_ADD_DEVICE_ADMIN);
                intent.putExtra(DevicePolicyManager.EXTRA_DEVICE_ADMIN, admin);
                intent.putExtra(DevicePolicyManager.EXTRA_ADD_EXPLANATION, "用于在专注时段把解锁亮屏超过设定秒数的手机立刻息屏。");
                try {
                    startActivity(intent);
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "无法打开设备管理器，请到 设置 → 安全 → 设备管理器 手动激活", Toast.LENGTH_LONG).show();
                }
            }
        });

        unbindBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                SharedPreferences sp = getSharedPreferences(GuardService.PREFS, MODE_PRIVATE);
                if (TextUtils.isEmpty(sp.getString("token", ""))) {
                    Toast.makeText(MainActivity.this, "还没有绑定电脑", Toast.LENGTH_SHORT).show();
                    return;
                }
                GuardService.stop(MainActivity.this);
                sp.edit().clear().apply();
                Toast.makeText(MainActivity.this, "已断开绑定", Toast.LENGTH_SHORT).show();
                refreshStatus();
            }
        });
    }

    @Override
    protected void onResume() {
        super.onResume();
        ensureService();
        handler.post(refresher);
    }

    private void ensureService() {
        SharedPreferences sp = getSharedPreferences(GuardService.PREFS, MODE_PRIVATE);
        if (!TextUtils.isEmpty(sp.getString("token", "")) && sp.getInt("port", 0) > 0 && !GuardService.running) {
            GuardService.start(this);
        }
    }

    private String appVersionName() {
        try {
            String name = getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
            return name == null ? "" : name;
        } catch (Exception e) {
            return "";
        }
    }

    @Override
    protected void onPause() {
        handler.removeCallbacks(refresher);
        super.onPause();
    }

    private void refreshStatus() {
        SharedPreferences sp = getSharedPreferences(GuardService.PREFS, MODE_PRIVATE);
        String token = sp.getString("token", "");
        int port = sp.getInt("port", 0);
        String hosts = sp.getString("hosts", "[]");
        DevicePolicyManager dpm = (DevicePolicyManager) getSystemService(Context.DEVICE_POLICY_SERVICE);
        ComponentName admin = new ComponentName(this, GuardAdminReceiver.class);
        boolean isAdmin = dpm != null && dpm.isAdminActive(admin);

        if (isAdmin) {
            adminBtn.setText("锁屏权限已开启");
            adminBtn.setEnabled(false);
            adminBtn.setAlpha(0.55f);
        } else {
            adminBtn.setText("开启锁屏权限（必需）");
            adminBtn.setEnabled(true);
            adminBtn.setAlpha(1f);
        }

        StringBuilder sb = new StringBuilder();
        sb.append("手机端版本：v").append(appVersionName()).append("\n");
        if (TextUtils.isEmpty(token) || port <= 0) {
            sb.append("绑定状态：尚未绑定电脑\n");
            sb.append("请在电脑上阿楷的「设置 → 手机专注监督」里打开开关，再点下方按钮扫描二维码。");
        } else {
            sb.append("绑定状态：已绑定 ").append(hosts).append(" : ").append(port).append("\n");
            if (GuardService.running) {
                sb.append("连接状态：").append(GuardService.connected ? "已连接电脑" : "正在连接电脑…").append("\n");
                if (GuardService.focusing) {
                    sb.append("专注监督：进行中（解锁亮屏超过 ")
                            .append(Math.max(1, GuardService.thresholdMs / 1000))
                            .append(" 秒自动息屏）");
                } else {
                    sb.append("专注监督：待命（电脑开始专注后生效）");
                }
            } else {
                sb.append("连接状态：监督服务未运行，请重新扫码绑定");
            }
            if (!TextUtils.isEmpty(GuardService.lastError)) {
                sb.append("\n提示：").append(GuardService.lastError);
            }
            if (!TextUtils.isEmpty(GuardService.updateNote)) {
                sb.append("\n更新：").append(GuardService.updateNote);
            }
        }
        sb.append("\n锁屏权限：").append(isAdmin ? "已开启" : "未开启");
        statusView.setText(sb.toString());
    }
}
