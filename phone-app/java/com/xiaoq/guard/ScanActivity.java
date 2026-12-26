package com.xiaoq.guard;

import android.Manifest;
import android.app.Activity;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.hardware.Camera;
import android.os.Bundle;
import android.os.Handler;
import android.os.HandlerThread;
import android.text.TextUtils;
import android.view.Gravity;
import android.view.SurfaceHolder;
import android.view.SurfaceView;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.widget.Toast;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.BinaryBitmap;
import com.google.zxing.DecodeHintType;
import com.google.zxing.MultiFormatReader;
import com.google.zxing.NotFoundException;
import com.google.zxing.PlanarYUVLuminanceSource;
import com.google.zxing.Result;
import com.google.zxing.common.HybridBinarizer;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

public class ScanActivity extends Activity implements SurfaceHolder.Callback {
    private static final int REQ_CAMERA = 11;

    private SurfaceView surfaceView;
    private TextView hintView;
    private SurfaceHolder surfaceHolder;
    private Camera camera;
    private int previewWidth = 0;
    private int previewHeight = 0;
    private HandlerThread workerThread;
    private Handler worker;
    private final MultiFormatReader reader = new MultiFormatReader();
    private long lastDecodeAt = 0;
    private volatile boolean done = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        FrameLayout root = new FrameLayout(this);
        surfaceView = new SurfaceView(this);
        root.addView(surfaceView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        hintView = new TextView(this);
        hintView.setText("对准电脑屏幕上阿楷的二维码");
        hintView.setTextColor(Color.WHITE);
        hintView.setTextSize(16);
        hintView.setGravity(Gravity.CENTER);
        hintView.setBackgroundColor(0x99000000);
        hintView.setPadding(24, 36, 24, 36);
        FrameLayout.LayoutParams hp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        hp.gravity = Gravity.BOTTOM;
        root.addView(hintView, hp);

        setContentView(root);
        surfaceView.getHolder().addCallback(this);

        Map<DecodeHintType, Object> hints = new EnumMap<>(DecodeHintType.class);
        hints.put(DecodeHintType.TRY_HARDER, Boolean.TRUE);
        List<BarcodeFormat> formats = new ArrayList<>();
        formats.add(BarcodeFormat.QR_CODE);
        hints.put(DecodeHintType.POSSIBLE_FORMATS, formats);
        reader.setHints(hints);

        workerThread = new HandlerThread("xiaoq-scan");
        workerThread.start();
        worker = new Handler(workerThread.getLooper());

        if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.CAMERA}, REQ_CAMERA);
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        if (requestCode != REQ_CAMERA) return;
        if (grantResults.length == 0 || grantResults[0] != PackageManager.PERMISSION_GRANTED) {
            Toast.makeText(this, "需要相机权限才能扫码", Toast.LENGTH_SHORT).show();
            finish();
            return;
        }
        if (surfaceHolder != null) openCamera();
    }

    @Override
    public void surfaceCreated(SurfaceHolder holder) {
        surfaceHolder = holder;
        if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
            openCamera();
        }
    }

    @Override
    public void surfaceChanged(SurfaceHolder holder, int format, int width, int height) {
    }

    @Override
    public void surfaceDestroyed(SurfaceHolder holder) {
        surfaceHolder = null;
        closeCamera();
    }

    @Override
    protected void onPause() {
        closeCamera();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        done = true;
        closeCamera();
        if (workerThread != null) workerThread.quitSafely();
        super.onDestroy();
    }

    private void openCamera() {
        if (camera != null || surfaceHolder == null) return;
        try {
            camera = Camera.open();
            if (camera == null) {
                Toast.makeText(this, "没有找到摄像头", Toast.LENGTH_SHORT).show();
                finish();
                return;
            }
            Camera.Parameters params = camera.getParameters();
            Camera.Size best = pickPreviewSize(params.getSupportedPreviewSizes());
            if (best != null) {
                params.setPreviewSize(best.width, best.height);
                previewWidth = best.width;
                previewHeight = best.height;
            }
            List<String> focusModes = params.getSupportedFocusModes();
            if (focusModes != null && focusModes.contains(Camera.Parameters.FOCUS_MODE_CONTINUOUS_PICTURE)) {
                params.setFocusMode(Camera.Parameters.FOCUS_MODE_CONTINUOUS_PICTURE);
            }
            try {
                camera.setParameters(params);
            } catch (Exception ignored) {
            }
            Camera.Size actual = camera.getParameters().getPreviewSize();
            previewWidth = actual.width;
            previewHeight = actual.height;
            camera.setDisplayOrientation(90);
            camera.setPreviewDisplay(surfaceHolder);
            camera.setPreviewCallback(new Camera.PreviewCallback() {
                @Override
                public void onPreviewFrame(byte[] data, Camera cam) {
                    if (done || data == null) return;
                    long now = System.currentTimeMillis();
                    if (now - lastDecodeAt < 220) return;
                    lastDecodeAt = now;
                    final byte[] frame = data.clone();
                    final int w = previewWidth;
                    final int h = previewHeight;
                    worker.post(new Runnable() {
                        @Override
                        public void run() {
                            decodeFrame(frame, w, h);
                        }
                    });
                }
            });
            camera.startPreview();
        } catch (Exception e) {
            Toast.makeText(this, "相机启动失败：" + e.getMessage(), Toast.LENGTH_LONG).show();
            finish();
        }
    }

    private Camera.Size pickPreviewSize(List<Camera.Size> sizes) {
        if (sizes == null || sizes.isEmpty()) return null;
        Camera.Size best = null;
        long target = 1280L * 720L;
        for (Camera.Size s : sizes) {
            long area = (long) s.width * s.height;
            if (best == null || Math.abs(area - target) < Math.abs((long) best.width * best.height - target)) {
                best = s;
            }
        }
        return best;
    }

    private void closeCamera() {
        Camera cam = camera;
        camera = null;
        if (cam != null) {
            try {
                cam.setPreviewCallback(null);
                cam.stopPreview();
            } catch (Exception ignored) {
            }
            try {
                cam.release();
            } catch (Exception ignored) {
            }
        }
    }

    private void decodeFrame(byte[] data, int width, int height) {
        if (done || width <= 0 || height <= 0) return;
        try {
            PlanarYUVLuminanceSource source = new PlanarYUVLuminanceSource(
                    data, width, height, 0, 0, width, height, false);
            BinaryBitmap bitmap = new BinaryBitmap(new HybridBinarizer(source));
            Result result = reader.decodeWithState(bitmap);
            if (result != null) handlePayload(result.getText());
        } catch (NotFoundException e) {
            reader.reset();
        } catch (Exception e) {
            reader.reset();
        }
    }

    private void handlePayload(String text) {
        if (done || TextUtils.isEmpty(text)) return;
        final String payload = text.trim();
        JSONObject obj;
        try {
            obj = new JSONObject(payload);
            if (obj.optInt("v", 0) != 1 || !"xq-phone".equals(obj.optString("t", ""))) return;
            final String token = obj.optString("token", "");
            if (!token.matches("[a-f0-9]{16,64}")) return;
            final int port = obj.optInt("port", 0);
            if (port <= 0 || port > 65535) return;
            JSONArray hosts = obj.optJSONArray("hosts");
            if (hosts == null || hosts.length() == 0) return;
            final List<String> cleanHosts = new ArrayList<>();
            for (int i = 0; i < hosts.length() && cleanHosts.size() < 8; i++) {
                String host = hosts.optString(i, "").trim();
                if (host.matches("[0-9]{1,3}(\\.[0-9]{1,3}){3}")) cleanHosts.add(host);
            }
            if (cleanHosts.isEmpty()) return;
            final JSONArray hostArray = new JSONArray(cleanHosts);
            done = true;
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        SharedPreferences sp = getSharedPreferences(GuardService.PREFS, MODE_PRIVATE);
                        sp.edit()
                                .putString("token", token)
                                .putString("hosts", hostArray.toString())
                                .putInt("port", port)
                                .putBoolean("bound", true)
                                .apply();
                        GuardService.start(ScanActivity.this);
                        Toast.makeText(ScanActivity.this, "绑定成功，阿楷手机监督已启动", Toast.LENGTH_LONG).show();
                        finish();
                    } catch (Exception e) {
                        done = false;
                    }
                }
            });
        } catch (Exception ignored) {
            // Not our QR code; keep scanning.
        }
    }
}
