package com.kunmusliman.app;
import java.time.*;import org.json.*;import org.junit.Test;import static org.junit.Assert.*;
public class PrayerScheduleTest {
 private static final ZoneId ZONE=ZoneId.of("Europe/Moscow");
 private static final LocalDate DATE=LocalDate.of(2026,12,28);
 private static final long NOW=DATE.atStartOfDay(ZONE).toInstant().toEpochMilli();
 private JSONObject sample()throws Exception {JSONArray a=new JSONArray();String[] times={"05:00","12:30","14:20","16:20","18:00"};for(int i=0;i<5;i++){long at=DATE.atTime(LocalTime.parse(times[i])).atZone(ZONE).toInstant().toEpochMilli();a.put(new JSONObject().put("key",PrayerSchedule.KEYS[i]).put("time",times[i]).put("at",at));}return new JSONObject().put("city","Грозный").put("district","").put("source","Расписание").put("timezone","Europe/Moscow").put("events",a);}
 @Test public void valid()throws Exception {PrayerSchedule s=PrayerSchedule.parse(sample(),NOW);assertNotNull(s);assertEquals("Fajr",s.next(NOW).key);assertEquals("Dhuhr",s.next(NOW+6*3600000).key);assertEquals(5,s.onDay(s.next(NOW)).size());assertNull(s.next(NOW+19*3600000));}
 @Test public void invalidZone()throws Exception{assertNull(PrayerSchedule.parse(sample().put("timezone","invalid"),NOW));}
 @Test public void stale()throws Exception{assertNull(PrayerSchedule.parse(sample(),NOW+34*86400000L));}
 @Test public void invalidTime()throws Exception{JSONObject v=sample();v.getJSONArray("events").getJSONObject(0).put("time","24:10");assertNull(PrayerSchedule.parse(v,NOW));}
 @Test public void duplicate()throws Exception{JSONObject v=sample();v.getJSONArray("events").getJSONObject(1).put("at",v.getJSONArray("events").getJSONObject(0).getLong("at"));assertNull(PrayerSchedule.parse(v,NOW));}
 @Test public void requiresCompleteDay()throws Exception{JSONObject v=sample();v.getJSONArray("events").remove(4);assertNull(PrayerSchedule.parse(v,NOW));}
}
