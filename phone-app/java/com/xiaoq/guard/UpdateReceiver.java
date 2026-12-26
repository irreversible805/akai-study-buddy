package com.xiaoq.guard;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInstaller;

public class UpdateReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        if ("android.intent.action.MY_PACKAGE_REPLACED".equals(intent.getAction())) {
            SharedPreferences sp = context.getSharedPreferences(GuardService.PREFS, Context.MODE_PRIVATE);
            if (!sp.getString("token", "").isEmpty() && sp.getInt("port", 0) > 0) {
                GuardService.start(context);
            }
            return;
        }
        int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent confirm = intent.getParcelableExtra(Intent.EXTRA_INTENT);
            if (confirm != null) {
                confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try {
                    context.startActivity(confirm);
                } catch (Exception ignored) {
                }
            }
        } else if (status == PackageInstaller.STATUS_SUCCESS) {
            GuardService.updateNote = "";
        } else {
            String msg = intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
            GuardService.updateNote = "更新未完成：" + (msg == null || msg.isEmpty() ? "已取消安装" : msg);
            SharedPreferences sp = context.getSharedPreferences(GuardService.PREFS, Context.MODE_PRIVATE);
            if (!sp.getString("token", "").isEmpty() && !GuardService.running) {
                GuardService.start(context);
            }
        }
    }
}
