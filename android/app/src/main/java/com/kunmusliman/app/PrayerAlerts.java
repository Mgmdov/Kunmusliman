package com.kunmusliman.app;
import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.media.*;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import java.time.*;
import java.util.*;
import org.json.JSONObject;

/** Local one-shot alarms. Revalidate the schedule on receipt, never trust a title or a time from a caller. */
final class PrayerAlerts {
    static final String FIRE="kun.prayer.time",STOP="kun.prayer.dismiss",TEST="kun.prayer.demo";
    static final int NOTICE=5301,EARLY=5302,DEMO=5303;
    private static final long EARLY_MS=300000L;
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("kun",0);}
    static boolean permitted(Context c){
        return (Build.VERSION.SDK_INT<33||c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED)
                && c.getSystemService(NotificationManager.class).areNotificationsEnabled();
    }
    static boolean precise(Context c){return Build.VERSION.SDK_INT<31||c.getSystemService(AlarmManager.class).canScheduleExactAlarms();}
    static String valid(String v){return v!=null&&v.matches("azan-[16]")?v:"none";}
    static String choice(Context c){return valid(prefs(c).getString("sound","none"));}
    static String channelId(String sound){return "prayer_v1_"+("early".equals(sound)?"early":valid(sound));}
    static Uri uri(Context c,String sound){
        return "none".equals(valid(sound))?null:Uri.parse("android.resource://"+c.getPackageName()+"/raw/"+sound.replace('-','_'));
    }
    static NotificationChannel channel(Context c,String sound){
        NotificationManager m=c.getSystemService(NotificationManager.class);
        String id=channelId(sound);
        NotificationChannel existing=m.getNotificationChannel(id);
        if(existing!=null)return existing;
        boolean early="early".equals(sound);
        Uri tone=uri(c,sound); boolean audible=tone!=null;
        String label=early?"За 5 минут до намаза":audible?("azan-1".equals(sound)?"Время намаза · Пение птиц":"Время намаза · Медина"):"Время намаза · без звука";
        NotificationChannel n=new NotificationChannel(id,label,audible?NotificationManager.IMPORTANCE_HIGH:NotificationManager.IMPORTANCE_LOW);
        n.setSound(tone,audible?new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build():null);
        n.enableVibration(false);n.setShowBadge(false);
        m.createNotificationChannel(n);
        return m.getNotificationChannel(id);
    }
    private static PendingIntent broadcast(Context c,Intent intent,int code,int flag){
        return PendingIntent.getBroadcast(c,code,intent,PendingIntent.FLAG_IMMUTABLE|flag);
    }
    static void dismiss(Context c,int id){
        if(id==NOTICE||id==EARLY||id==DEMO)c.getSystemService(NotificationManager.class).cancel(id);
    }
    static boolean notify(Context c,int id,String title,String body,String sound){
        if(!permitted(c))return false;
        NotificationChannel ch=channel(c,sound);
        if(ch==null||ch.getImportance()==NotificationManager.IMPORTANCE_NONE)return false;
        Intent launch=new Intent(c,MainActivity.class).setAction("kun.prayer.show").putExtra("widgetRoute","prayer")
                .setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent open=PendingIntent.getActivity(c,5331,launch,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent close=broadcast(c,new Intent(c,PrayerReceiver.class).setAction(STOP).putExtra("id",id),id,PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b=new Notification.Builder(c,ch.getId()).setContentTitle(title).setContentText(body)
                .setSmallIcon(R.drawable.ic_azan).setColor(0xff246657).setCategory(Notification.CATEGORY_REMINDER)
                .setAutoCancel(true).setContentIntent(open).setStyle(new Notification.BigTextStyle().bigText(body))
                .setTimeoutAfter(id==EARLY?EARLY_MS:15*60000L)
                .addAction(new Notification.Action.Builder((android.graphics.drawable.Icon)null,uri(c,sound)==null?"Закрыть":"Остановить",close).build());
        try{
            NotificationManager m=c.getSystemService(NotificationManager.class);
            if(id==NOTICE){m.cancel(EARLY);m.cancel(DEMO);}
            m.notify(id,b.build());return true;
        }catch(SecurityException ex){return false;}
    }
    static Intent eventIntent(Context c,PrayerSchedule.Event e,boolean early,boolean backup){
        String key=e.at+"-"+(early?"pre":"at")+(backup?"-spare":"");
        return new Intent(c,PrayerReceiver.class).setAction(FIRE).setData(Uri.parse("kunalert://timer/"+key))
            .putExtra("at",e.at).putExtra("early",early);
    }
    private static void cancel(Context c,AlarmManager am,String key){
        Intent i=new Intent(c,PrayerReceiver.class).setAction(FIRE).setData(Uri.parse("kunalert://timer/"+key));
        PendingIntent pi=broadcast(c,i,9110,PendingIntent.FLAG_NO_CREATE);if(pi!=null){am.cancel(pi);pi.cancel();}
    }
    static boolean plan(AlarmManager am,long when,PendingIntent pi,boolean exact,boolean idle){
        if(exact)try{
            if(idle)am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,when,pi);
            else am.setExact(AlarmManager.RTC_WAKEUP,when,pi);
            return true;
        }catch(SecurityException ignored){}
        if(idle)am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,when,pi);
        else am.set(AlarmManager.RTC_WAKEUP,when,pi);
        return false;
    }
    static void schedule(Context c){
        schedule(c,PrayerSchedule.read(c),System.currentTimeMillis());
    }
    static void schedule(Context c,PrayerSchedule table,long now){
        SharedPreferences p=prefs(c);
        AlarmManager am=c.getSystemService(AlarmManager.class);
        boolean enabled=p.getBoolean("reminders",false)&&permitted(c), advance=p.getBoolean("pre",false);
        boolean exact=precise(c);
        Set<String> old=new HashSet<>(p.getStringSet("planned",Collections.emptySet())),next=new HashSet<>();
        if(enabled&&table!=null){
            int remaining=12;
            for(PrayerSchedule.Event e:table.events){
                if(e.at<=now)continue;
                if(remaining--==0)break;
                for(int phase=0;phase<=1;phase++){
                    boolean pre=phase==1;
                    long at=e.at-(pre?EARLY_MS:0);
                    if(pre&&(!advance||at<=now))continue;
                    Intent i=eventIntent(c,e,pre,false);
                    next.add(i.getData().getLastPathSegment());
                    PendingIntent pi=broadcast(c,i,9110,PendingIntent.FLAG_UPDATE_CURRENT);
                    boolean scheduledExact=plan(am,at,pi,exact,!pre);
                    // Revoking "Alarms & reminders" removes exact alarms. An inexact backup remains.
                    if(!pre&&scheduledExact){
                        Intent backup=eventIntent(c,e,false,true);
                        next.add(backup.getData().getLastPathSegment());
                        am.set(AlarmManager.RTC_WAKEUP,at+60000L,broadcast(c,backup,9110,PendingIntent.FLAG_UPDATE_CURRENT));
                    }
                }
            }
        }
        // Preserve a due alarm across an immediate application resume or time refresh.
        if(enabled&&table!=null)for(String oldKey:old){
            try{
                long eventAt=Long.parseLong(oldKey.substring(0,oldKey.indexOf('-')));
                boolean pre=oldKey.contains("-pre");
                if(pre&&!advance||table.find(eventAt)==null)continue;
                long late=now-(eventAt-(pre?EARLY_MS:0));
                if(late>=0&&late<=(pre?59000L:600000L)&&p.getLong(pre?"lastPre":"lastAt",0)!=eventAt)next.add(oldKey);
            }catch(RuntimeException ignored){}
        }
        old.removeAll(next);
        for(String k:old)cancel(c,am,k);
        p.edit().putStringSet("planned",next).apply();
        if(!enabled){dismiss(c,NOTICE);dismiss(c,EARLY);}
    }
    static boolean deliver(Context c,Intent intent,long now){
        SharedPreferences p=prefs(c);if(!p.getBoolean("reminders",false)||!permitted(c))return false;
        boolean early=intent.getBooleanExtra("early",false);
        if(early&&!p.getBoolean("pre",false))return false;
        long at=intent.getLongExtra("at",0);
        PrayerSchedule table=PrayerSchedule.read(c);
        PrayerSchedule.Event e=table==null?null:table.find(at);
        if(e==null)return false;
        long late=now-(at-(early?EARLY_MS:0));
        if(late<0||late>(early?59000L:10*60000L))return false;
        String last=early?"lastPre":"lastAt";
        if(p.getLong(last,0)==at)return false;
        String title=early?e.name+" через 5 минут":"Время намаза · "+e.name;
        String text=e.time+"  ·  "+table.location()+(e.fallback?"  ·  локальный расчёт":"");
        if(!notify(c,early?EARLY:NOTICE,title,text,early?"early":choice(c)))return false;
        p.edit().putLong(last,at).apply();return true;
    }
    static void cancelTest(Context c){
        PendingIntent pi=broadcast(c,new Intent(c,PrayerReceiver.class).setAction(TEST),9120,PendingIntent.FLAG_NO_CREATE);
        if(pi!=null){c.getSystemService(AlarmManager.class).cancel(pi);pi.cancel();}
        prefs(c).edit().remove("demoAt").apply();dismiss(c,DEMO);
    }
    static boolean startTest(Context c){
        if(!permitted(c))return false;
        cancelTest(c);
        long when=System.currentTimeMillis()+15000;
        prefs(c).edit().putLong("demoAt",when).apply();
        Intent test=new Intent(c,PrayerReceiver.class).setAction(TEST).putExtra("at",when);
        plan(c.getSystemService(AlarmManager.class),when,broadcast(c,test,9120,PendingIntent.FLAG_UPDATE_CURRENT),precise(c),true);
        return true;
    }
    static boolean testDelivery(Context c,Intent i,long now){
        long at=i.getLongExtra("at",0);
        if(at<=0||at!=prefs(c).getLong("demoAt",0)||now<at||now-at>10*60000L)return false;
        prefs(c).edit().remove("demoAt").apply();
        String sound=choice(c);
        return notify(c,DEMO,"Проверка уведомлений",sound.equals("none")?"Без звука · KunMusliman":("azan-1".equals(sound)?"Пение птиц":"Медина")+" · KunMusliman",sound);
    }
    static JSONObject status(Context c){
        JSONObject x=new JSONObject();
        try{
            String sound=choice(c); boolean enabled=prefs(c).getBoolean("reminders",false);
            x.put("sound",sound).put("enabled",enabled).put("pre",prefs(c).getBoolean("pre",false))
             .put("allowed",permitted(c)).put("exact",precise(c)).put("demo",prefs(c).getLong("demoAt",0))
             .put("last",prefs(c).getLong("lastAt",0));
            NotificationChannel ch=c.getSystemService(NotificationManager.class).getNotificationChannel(channelId(sound));
            boolean blocked=ch!=null&&ch.getImportance()==NotificationManager.IMPORTANCE_NONE;
            boolean muted=ch!=null&&!sound.equals("none")&&(ch.getSound()==null||ch.getImportance()<NotificationManager.IMPORTANCE_DEFAULT);
            x.put("blocked",blocked).put("muted",muted);
            AudioManager audio=c.getSystemService(AudioManager.class);
            x.put("quiet",audio.getRingerMode()!=AudioManager.RINGER_MODE_NORMAL||audio.getStreamVolume(AudioManager.STREAM_NOTIFICATION)==0);
            x.put("changed",ch!=null&&!Objects.equals(ch.getSound(),uri(c,sound)));
            PrayerSchedule t=PrayerSchedule.read(c);
            if(t!=null){
                PrayerSchedule.Event e=t.next(System.currentTimeMillis());
                if(e!=null){
                    x.put("next",e.name+" · "+e.time+" · "+t.location());
                    x.put("until",t.events.get(t.events.size()-1).day.format(java.time.format.DateTimeFormatter.ofPattern("dd.MM.yyyy",Locale.ROOT)));
                    x.put("backup",t.events.stream().anyMatch(a->a.fallback));
                }
            }
        }catch(Exception ignored){}
        return x;
    }
}
