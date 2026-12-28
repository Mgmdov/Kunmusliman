package com.kunmusliman.app;
import android.content.*;
public final class PrayerReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c,Intent intent) {
        String a=intent.getAction();
        if(PrayerAlerts.STOP.equals(a)){PrayerAlerts.dismiss(c,intent.getIntExtra("id",0));return;}
        if(PrayerAlerts.TEST.equals(a)){PrayerAlerts.testDelivery(c,intent,System.currentTimeMillis());return;}
        if(PrayerAlerts.FIRE.equals(a)) PrayerAlerts.deliver(c,intent,System.currentTimeMillis());
        PrayerAlerts.schedule(c);
        KunWidgets.refresh(c);
    }
}
