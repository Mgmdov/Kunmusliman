package com.kunmusliman.app;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import org.json.*;
import android.content.*;

final class PrayerSchedule {
    static final String[] KEYS={"Fajr","Dhuhr","Asr","Maghrib","Isha"};
    static final String[] NAMES={"Фаджр","Зухр","Аср","Магриб","Иша"};
    static final DateTimeFormatter CLOCK=DateTimeFormatter.ofPattern("HH:mm",Locale.ROOT);
    static final class Event {
        final String key,name,time; final long at; final LocalDate day;final boolean fallback;
        Event(int idx,long ms,ZonedDateTime date,boolean local){
            key=KEYS[idx];name=NAMES[idx];at=ms;time=CLOCK.format(date);day=date.toLocalDate();fallback=local;
        }
        String id(){return key+"-"+at;}
    }
    final String city,district,source,timezone;
    final List<Event> events;
    final JSONObject raw;
    private PrayerSchedule(String city,String district,String source,String timezone,List<Event> events,JSONObject raw){
        this.city=city;this.district=district;this.source=source;this.timezone=timezone;this.events=events;this.raw=raw;
    }
    String location(){return district.isEmpty()?city:city+" · "+district;}
    LocalDate localDate(long ms){return Instant.ofEpochMilli(ms).atZone(ZoneId.of(timezone)).toLocalDate();}
    static String clean(JSONObject o,String k,int max)throws Exception{
        String v=o.getString(k).trim();if(v.length()>max||v.matches("(?s).*[\\p{Cntrl}\\u202A-\\u202E\\u2066-\\u2069].*"))throw new Exception();return v;
    }
    static PrayerSchedule parse(JSONObject obj,long now){
        try{
            String city=clean(obj,"city",120),district=clean(obj,"district",120),source=clean(obj,"source",250),timezone=obj.getString("timezone");
            if(city.isEmpty()||source.isEmpty())return null;
            ZoneId zone=ZoneId.of(timezone);JSONArray array=obj.getJSONArray("events");
            if(array.length()==0||array.length()>155||array.length()%5!=0)return null;
            List<Event> events=new ArrayList<>();Event prev=null;
            for(int i=0;i<array.length();i++){
                JSONObject row=array.getJSONObject(i);long at=row.getLong("at");
                if(!KEYS[i%5].equals(row.getString("key"))||at<now-33L*86400000||at>now+33L*86400000)return null;
                Event e=new Event(i%5,at,Instant.ofEpochMilli(at).atZone(zone),row.optBoolean("local",false));
                if(!e.time.equals(row.getString("time"))||prev!=null&&(e.at<=prev.at||!e.day.equals(i%5==0?prev.day.plusDays(1):prev.day)))return null;
                events.add(e); prev=e;
            }
            return new PrayerSchedule(city,district,source,timezone,events,obj);
        }catch(Exception e){return null;}
    }
    static PrayerSchedule read(Context c){
        try{return parse(new JSONObject(c.getSharedPreferences("kun",0).getString("schedule","")),System.currentTimeMillis());}
        catch(Exception e){return null;}
    }
    Event next(long now){for(Event e:events)if(e.at>now)return e;return null;}
    Event find(long at){for(Event e:events)if(e.at==at)return e;return null;}
    List<Event> onDay(Event e){
        List<Event> out=new ArrayList<>();for(Event x:events)if(x.day.equals(e.day))out.add(x);return out;
    }
}
