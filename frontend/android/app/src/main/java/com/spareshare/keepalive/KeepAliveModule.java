package com.spareshare.keepalive;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;

/** JavaScript name: NativeModules.SpareShareKeepAlive */
public class KeepAliveModule extends ReactContextBaseJavaModule {
    public static final String ALERT_CHANNEL_ID = "spareshare_alerts";
    private final ReactApplicationContext context;

    public KeepAliveModule(ReactApplicationContext context) {
        super(context);
        this.context = context;
    }

    @Override
    public String getName() {
        return "SpareShareKeepAlive";
    }

    @ReactMethod
    public void start(String title, String text, Promise promise) {
        try {
            Intent intent = new Intent(context, KeepAliveService.class)
                    .putExtra(KeepAliveService.EXTRA_TITLE, title)
                    .putExtra(KeepAliveService.EXTRA_TEXT, text);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent);
            } else {
                context.startService(intent);
            }
            promise.resolve(true);
        } catch (Exception error) {
            promise.reject("KEEP_ALIVE_START_FAILED", error);
        }
    }

    @ReactMethod
    public void stop(Promise promise) {
        try {
            context.stopService(new Intent(context, KeepAliveService.class));
            promise.resolve(true);
        } catch (Exception error) {
            promise.reject("KEEP_ALIVE_STOP_FAILED", error);
        }
    }

    @ReactMethod
    public void isRunning(Promise promise) {
        promise.resolve(KeepAliveService.running);
    }

    /** A normal, dismissable notification for deploy results and outages. */
    @ReactMethod
    public void notify(String title, String text, Promise promise) {
        try {
            NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                manager.createNotificationChannel(
                        new NotificationChannel(ALERT_CHANNEL_ID, "Alerts", NotificationManager.IMPORTANCE_DEFAULT));
            }
            Notification.Builder builder;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                builder = new Notification.Builder(context, ALERT_CHANNEL_ID);
            } else {
                builder = new Notification.Builder(context);
            }
            Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
            if (launch != null) {
                int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    flags |= PendingIntent.FLAG_IMMUTABLE;
                }
                builder.setContentIntent(PendingIntent.getActivity(context, 0, launch, flags));
            }
            Notification notification = builder
                    .setContentTitle(title)
                    .setContentText(text)
                    .setSmallIcon(context.getApplicationInfo().icon)
                    .setAutoCancel(true)
                    .build();
            manager.notify((int) (System.currentTimeMillis() % Integer.MAX_VALUE), notification);
            promise.resolve(true);
        } catch (Exception error) {
            promise.reject("NOTIFY_FAILED", error);
        }
    }

    @ReactMethod
    public void isIgnoringBatteryOptimizations(Promise promise) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PowerManager power = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
                promise.resolve(power.isIgnoringBatteryOptimizations(context.getPackageName()));
            } else {
                promise.resolve(true);
            }
        } catch (Exception error) {
            promise.resolve(false);
        }
    }

    @ReactMethod
    public void requestIgnoreBatteryOptimizations(Promise promise) {
        try {
            Intent intent;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS)
                        .setData(Uri.parse("package:" + context.getPackageName()));
            } else {
                intent = new Intent(Settings.ACTION_SETTINGS);
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(intent);
            promise.resolve(true);
        } catch (Exception error) {
            promise.reject("BATTERY_SETTINGS_FAILED", error);
        }
    }
}
