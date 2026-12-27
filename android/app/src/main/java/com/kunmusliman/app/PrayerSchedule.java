package com.kunmusliman.app;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;
final class PrayerSchedule {
    static final Set<String> KEYS = new HashSet<>(java.util.Arrays.asList("Fajr","Dhuhr","Asr","Maghrib","Isha"));
    static final long RANGE = 3L * 86400000;
    static final class Event {
        final String key,name,time; final long at;
        Event(String key,String name,String time,long at){this.key=key;this.name=name;this.time=time;this.at=at;}
        String id(){return key+"-"+at;}
    }
    final String city,district,source,timezone; final List<Event> events; final JSONObject raw;
    PrayerSchedule(String city,String district,String source,String timezone,List<Event> events,JSONObject raw){this.city=city;this.district=district;this.source=source;this.timezone=timezone;this.events=events;this.raw=raw;}
    String location(){return district.isEmpty()?city:city+" · "+district;}
    static PrayerSchedule parse(JSONObject obj,long now){
        try {
            String city=obj.getString("city"), district=obj.getString("district"), source=obj.getString("source"), timezone=obj.getString("timezone");
            if(city.isEmpty()||city.length()>120||district.length()>120||source.isEmpty()||source.length()>250)return null;
            ZoneId.of(timezone);JSONArray array=obj.getJSONArray("events");if(array.length()<1||array.length()>10)return null;
            ArrayList<Event> events=new ArrayList<>();HashSet<String> ids=new HashSet<>();long prev=0;
            for(int i=0;i<array.length();i++){
                JSONObject row=array.getJSONObject(i);String key=row.getString("key"),name=row.getString("name"),time=row.getString("time");long at=row.getLong("at");
                if(!KEYS.contains(key)||name.isEmpty()||name.length()>30||at<=prev||at<now-RANGE||at>now+RANGE||!time.matches("(?:[01][0-9]|2[0-3]):[0-5][0-9]"))return null;
                Event e=new Event(key,name,time,at);if(!ids.add(e.id()))return null;events.add(e);prev=at;
            }
            return new PrayerSchedule(city,district,source,timezone,events,obj);
        }catch(Exception e){return null;}
    }
    Event next(long now){for(Event e:events)if(e.at>now)return e;return null;}
    List<Event> upcoming(long now,int lead){List<Event> list=new ArrayList<>();for(Event e:events)if(e.at-lead*60000L>now)list.add(e);return list;}
}
