package com.kunmusliman.app;
import org.json.*;import org.junit.Test;import static org.junit.Assert.*;
public class PrayerScheduleTest {
    private static final long NOW=1780000000000L;
    private JSONObject sample()throws Exception {return new JSONObject().put("city","Грозный").put("district","").put("source","Расписание").put("timezone","Europe/Moscow").put("events",new JSONArray().put(new JSONObject().put("key","Fajr").put("name","Фаджр").put("time","05:00").put("at",NOW+600000)).put(new JSONObject().put("key","Dhuhr").put("name","Зухр").put("time","12:30").put("at",NOW+3600000)));}
    @Test public void valid()throws Exception {PrayerSchedule s=PrayerSchedule.parse(sample(),NOW);assertNotNull(s);assertEquals("Fajr",s.next(NOW).key);assertEquals(1,s.upcoming(NOW+400000,5).size());assertEquals("Dhuhr",s.upcoming(NOW+400000,5).get(0).key);assertNull(s.next(NOW+4000000));}
    @Test public void invalidZone()throws Exception {assertNull(PrayerSchedule.parse(sample().put("timezone","invalid"),NOW));}
    @Test public void stale()throws Exception{assertNull(PrayerSchedule.parse(sample(),NOW+10*86400000L));}
    @Test public void invalidTime()throws Exception {JSONObject v=sample();v.getJSONArray("events").getJSONObject(0).put("time","24:10");assertNull(PrayerSchedule.parse(v,NOW));}
    @Test public void duplicate()throws Exception{JSONObject v=sample();v.getJSONArray("events").put(v.getJSONArray("events").getJSONObject(1));assertNull(PrayerSchedule.parse(v,NOW));}
}
