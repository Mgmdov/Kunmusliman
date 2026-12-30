package com.kunmusliman.app;
import android.Manifest;
import android.app.*;
import android.content.*;
import android.os.Build;
import org.json.*;
import org.junit.*;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.*;
import org.robolectric.shadows.*;
import java.util.*;
import java.io.*;
import java.time.*;
import static org.junit.Assert.*;
import static org.robolectric.Shadows.shadowOf;

@RunWith(RobolectricTestRunner.class)
@Config(sdk={26,34,36})
public class NotificationTest {
    Application app;SharedPreferences prefs;AlarmManager am;NotificationManager nm;
    PrayerSchedule table;long before,at;
    @Before public void init()throws Exception{
        app=RuntimeEnvironment.getApplication();
        nm=app.getSystemService(NotificationManager.class);am=app.getSystemService(AlarmManager.class);
        shadowOf(app).grantPermissions(Manifest.permission.POST_NOTIFICATIONS);
        shadowOf(nm).setNotificationsEnabled(true);ShadowAlarmManager.setCanScheduleExactAlarms(true);
        prefs=PrayerAlerts.prefs(app);prefs.edit().clear().commit();
        JSONObject f=new JSONObject(WidgetSamples.table().raw.toString());
        long first=LocalDate.now(ZoneId.of("Europe/Moscow")).plusDays(1).atStartOfDay(ZoneId.of("Europe/Moscow")).toInstant().toEpochMilli();
        JSONArray events=f.getJSONArray("events");
        for(int i=0;i<events.length();i++){
            JSONObject row=events.getJSONObject(i);
            row.put("at",first+86400000L*(i/5)+LocalTime.parse(row.getString("time")).toSecondOfDay()*1000L);
        }
        table=PrayerSchedule.parse(f,System.currentTimeMillis());assertNotNull(table);
        at=table.events.get(0).at;before=at-900000L;
        prefs.edit().putString("schedule",f.toString()).putString("sound","azan-6").putBoolean("reminders",true).commit();
    }
    Intent alarm(boolean pre){return PrayerAlerts.eventIntent(app,table.events.get(0),pre,false);}
    @Test public void exactTriggersAndAdvance(){
        prefs.edit().putBoolean("pre",true).apply();
        PrayerAlerts.schedule(app,table,before);
        List<ShadowAlarmManager.ScheduledAlarm> alarms=shadowOf(am).getScheduledAlarms();
        assertEquals(30,alarms.size());
        for(PrayerSchedule.Event e:table.events){
            assertTrue(alarms.stream().anyMatch(a->a.getTriggerAtMs()==e.at&&a.getWindowLengthMs()==0&&a.allowWhileIdle));
            assertTrue(alarms.stream().anyMatch(a->a.getTriggerAtMs()==e.at-300000&&!a.allowWhileIdle));
        }
        PrayerAlerts.schedule(app,table,before);
        assertEquals(30,shadowOf(am).getScheduledAlarms().size());
        prefs.edit().putBoolean("reminders",false).apply();
        PrayerAlerts.schedule(app,table,before);
        assertTrue(shadowOf(am).getScheduledAlarms().isEmpty());
    }
    @Test public void inexactAndRestore(){
        ShadowAlarmManager.setCanScheduleExactAlarms(false);
        new PrayerReceiver().onReceive(app,new Intent(Intent.ACTION_BOOT_COMPLETED));
        int size=shadowOf(am).getScheduledAlarms().size();
        assertEquals(Build.VERSION.SDK_INT>=31?10:20,size);
        new PrayerReceiver().onReceive(app,new Intent(Intent.ACTION_TIMEZONE_CHANGED));
        assertEquals(size,shadowOf(am).getScheduledAlarms().size());
    }
    @Test public void notificationWithEachSound()throws Exception{
        for(int n:new int[]{1,6}){
            String sound="azan-"+n;prefs.edit().putString("sound",sound).remove("lastAt").apply();
            assertTrue(PrayerAlerts.deliver(app,alarm(false),at));
            Notification notification=shadowOf(nm).getNotification(PrayerAlerts.NOTICE);assertNotNull(notification);
            assertEquals(PrayerAlerts.channelId(sound),notification.getChannelId());
            NotificationChannel ch=nm.getNotificationChannel(notification.getChannelId());
            assertEquals("android.resource://"+app.getPackageName()+"/raw/azan_"+n,ch.getSound().toString());
            assertEquals(android.media.AudioAttributes.USAGE_NOTIFICATION,ch.getAudioAttributes().getUsage());
            assertTrue(notification.extras.getCharSequence(Notification.EXTRA_TITLE).toString().contains("Фаджр"));
            assertTrue(notification.extras.getCharSequence(Notification.EXTRA_TEXT).toString().contains("Бено-Юрт"));
            assertNotNull(notification.contentIntent);
            assertEquals("Остановить",notification.actions[0].title.toString());
            try(InputStream in=app.getContentResolver().openInputStream(ch.getSound())){assertNotNull(in);assertTrue(in.read()!=-1);}
        }
    }
    @Test public void silentAndAdvanceAreSeparate(){
        prefs.edit().putBoolean("pre",true).apply();
        assertTrue(PrayerAlerts.deliver(app,alarm(true),at-300000));
        Notification early=shadowOf(nm).getNotification(PrayerAlerts.EARLY);
        assertNotNull(early);assertNull(nm.getNotificationChannel(early.getChannelId()).getSound());
        assertTrue(PrayerAlerts.deliver(app,alarm(false),at));assertNull(shadowOf(nm).getNotification(PrayerAlerts.EARLY));
        assertEquals(PrayerAlerts.uri(app,"azan-6"),nm.getNotificationChannel(shadowOf(nm).getNotification(PrayerAlerts.NOTICE).getChannelId()).getSound());
        assertNull(PrayerAlerts.channel(app,"none").getSound());
    }
    @Test public void suppressStaleOrDuplicated(){
        assertFalse(PrayerAlerts.deliver(app,alarm(false),at-1));
        assertFalse(PrayerAlerts.deliver(app,alarm(false),at+660000L));
        assertFalse(PrayerAlerts.deliver(app,alarm(true),at-300000L));
        assertFalse(PrayerAlerts.deliver(app,alarm(false).putExtra("at",at+1),at+1));
        assertTrue(PrayerAlerts.deliver(app,alarm(false),at+1000L));
        assertFalse(PrayerAlerts.deliver(app,PrayerAlerts.eventIntent(app,table.events.get(0),false,true),at+60000L));
        new PrayerReceiver().onReceive(app,new Intent(PrayerAlerts.STOP).putExtra("id",PrayerAlerts.NOTICE));assertNull(shadowOf(nm).getNotification(PrayerAlerts.NOTICE));
    }
    @Test public void permissionAndDisabled(){
        shadowOf(nm).setNotificationsEnabled(false);
        assertFalse(PrayerAlerts.deliver(app,alarm(false),at));assertFalse(PrayerAlerts.startTest(app));
        shadowOf(nm).setNotificationsEnabled(true);
        if(Build.VERSION.SDK_INT>=33){
            shadowOf(app).denyPermissions(Manifest.permission.POST_NOTIFICATIONS);assertFalse(PrayerAlerts.deliver(app,alarm(false),at));
            shadowOf(app).grantPermissions(Manifest.permission.POST_NOTIFICATIONS);
        }
        prefs.edit().putBoolean("reminders",false).apply();assertFalse(PrayerAlerts.deliver(app,alarm(false),at));
    }
    @Test public void demoFollowsSelectedSound(){
        assertTrue(PrayerAlerts.startTest(app));
        ShadowAlarmManager.ScheduledAlarm timer=shadowOf(am).getScheduledAlarms().get(0);
        long when=timer.getTriggerAtMs();assertEquals(when,prefs.getLong("demoAt",0));
        assertTrue(when-System.currentTimeMillis()>13000L);
        Intent data=shadowOf(timer.operation).getSavedIntent();assertEquals(PrayerAlerts.TEST,data.getAction());
        assertFalse(PrayerAlerts.testDelivery(app,data,when-1));assertTrue(PrayerAlerts.testDelivery(app,data,when));
        assertEquals("prayer_v1_azan-6",shadowOf(nm).getNotification(PrayerAlerts.DEMO).getChannelId());
        assertFalse(PrayerAlerts.testDelivery(app,data,when+1));PrayerAlerts.cancelTest(app);
        assertNull(shadowOf(nm).getNotification(PrayerAlerts.DEMO));
    }
    @Test public void realScheduleData()throws Exception{
        try(InputStream in=getClass().getResourceAsStream("/beno.json")){
            assertNotNull(in);Scanner scanner=new Scanner(in,"UTF-8").useDelimiter("\\A");JSONObject data=new JSONObject(scanner.next());
            long now=data.getJSONArray("events").getJSONObject(0).getLong("at");
            PrayerSchedule p=PrayerSchedule.parse(data,now);
            assertNotNull(p);assertEquals(150,p.events.size());assertEquals("12:30",p.events.get(146).time);
            assertEquals("Фаджр",p.next(p.events.get(4).at).name);assertNull(p.next(p.events.get(149).at));
            data.getJSONArray("events").getJSONObject(1).put("time","08:53");assertNull(PrayerSchedule.parse(data,now));
        }
    }
}
