package com.kunmusliman.app;
import java.time.*;
import org.json.*;
/** Only the gallery and the explicitly labelled preview use examples. */
final class WidgetSamples {
    static long now(){return Instant.parse("2026-12-27T13:36:00Z").toEpochMilli();}
    static PrayerSchedule table()throws Exception{
        JSONArray a=new JSONArray();String[] times={"05:44","12:30","14:08","16:34","18:00"};
        for(String d:new String[]{"27","28"})for(int i=0;i<5;i++){
            long at=Instant.parse("2026-12-"+d+"T"+times[i]+":00+03:00").toEpochMilli();
            a.put(new JSONObject().put("key",PrayerSchedule.KEYS[i]).put("time",times[i]).put("at",at));
        }
        return PrayerSchedule.parse(new JSONObject().put("city","Бено-Юрт").put("district","").put("source","Пример")
                        .put("timezone","Europe/Moscow").put("events",a),now());
    }
    static JSONObject data()throws Exception{
        JSONArray cards=new JSONArray();int[] ids={1,18,67};String[] names={"Аль-Фатиха","Аль-Кахф","Аль-Мульк"};
        for(int i=0;i<3;i++)cards.put(new JSONObject().put("id","su"+ids[i]).put("name",names[i]));
        return new JSONObject().put("cards",cards).put("scope","aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa")
            .put("day",WidgetStorage.today()).put("zikr",27).put("salawat",72).put("zGoal",33).put("sGoal",100);
    }
    static WidgetStorage.Profile profile()throws Exception{return new WidgetStorage.Profile(data());}
}
