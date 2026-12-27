package com.kunmusliman.app;
import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
public final class PrayerReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context,Intent intent){
        if(!context.getSharedPreferences("kun",0).getBoolean("reminders",false))return;
        if(Build.VERSION.SDK_INT>=33&&context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)return;
        String name=intent.getStringExtra("name"), body=intent.getStringExtra("body");long at=intent.getLongExtra("at",0);if(name==null||body==null||at==0||System.currentTimeMillis()-at>60*60*1000L)return;
        NotificationManager m=context.getSystemService(NotificationManager.class);m.createNotificationChannel(new NotificationChannel("prayer","Напоминания о намазе",NotificationManager.IMPORTANCE_DEFAULT));
        PendingIntent open=PendingIntent.getActivity(context,0,new Intent(context,MainActivity.class),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        Notification n=new Notification.Builder(context,"prayer").setSmallIcon(android.R.drawable.ic_lock_idle_alarm).setContentTitle(name).setContentText(body).setStyle(new Notification.BigTextStyle().bigText(body)).setContentIntent(open).setAutoCancel(true).build();m.notify((int)(at%Integer.MAX_VALUE),n);
    }
}
