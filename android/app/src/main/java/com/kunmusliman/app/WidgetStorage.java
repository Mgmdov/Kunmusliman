package com.kunmusliman.app;

import android.content.*;
import java.util.*;
import java.time.*;
import org.json.*;

final class WidgetStorage {
    private final SharedPreferences p;
    static String today(){return LocalDate.now().toString();}
    WidgetStorage(Context c){p=c.getSharedPreferences("widget_profile",Context.MODE_PRIVATE);}
    static class Card {
        final String id,name;
        Card(String id,String name){this.id=id;this.name=name;}
    }
    static class Profile {
        String scope,day;
        int z,s,zGoal,sGoal;
        List<Card> cards=new ArrayList<>();
        private static int number(JSONObject j,String key,int min,int max)throws Exception {
            Object value=j.get(key);
            if(!(value instanceof Integer||value instanceof Long))throw new Exception();
            long n=((Number)value).longValue();
            if(n<min||n>max)throw new Exception();
            return (int)n;
        }
        Profile(JSONObject j)throws Exception {
            scope=j.getString("scope");day=j.getString("day");
            if(!scope.matches("[0-9a-f]{32}")||!LocalDate.parse(day).toString().equals(day))throw new Exception();
            z=number(j,"zikr",0,9999999);s=number(j,"salawat",0,9999999);
            zGoal=number(j,"zGoal",1,9999);sGoal=number(j,"sGoal",1,9999);
            JSONArray a=j.getJSONArray("cards");if(a.length()>3)throw new Exception();
            Set<String> seen=new HashSet<>();
            for(int i=0;i<a.length();i++){
                JSONObject x=a.getJSONObject(i);
                String id=x.getString("id"),name=x.getString("name");
                if(!id.matches("[A-Za-z0-9_]{1,60}")||id.startsWith("ee_")||id.equals("p24")||id.equals("prophet_story")||
                    !seen.add(id)||name.trim().isEmpty()||name.length()>70||name.matches("(?s).*[\\p{Cntrl}\\u202A-\\u202E\\u2066-\\u2069].*"))throw new Exception();
                cards.add(new Card(id,name));
            }
        }
        int count(int n,WidgetStorage store){return (today().equals(day)?(n==0?z:s):0)+store.extra(n);}
        int goal(int n){return n==0?zGoal:sGoal;}
    }
    Profile read(){try{return new Profile(new JSONObject(p.getString("profile","")));}catch(Exception e){return null;}}
    void clear(){p.edit().clear().apply();}
    boolean save(JSONObject j){
        try{
            Profile next=new Profile(j);if(!today().equals(next.day))return false;
            Profile old=read();SharedPreferences.Editor ed=p.edit();
            if(old==null||!next.scope.equals(old.scope))ed.clear();
            ed.putString("profile",j.toString()).apply();return true;
        }catch(Exception e){return false;}
    }
    int extra(int n){return today().equals(p.getString("localDay",""))?p.getInt("extra"+n,0):0;}
    boolean increment(String scope,int which){
        Profile current=read();
        if(current==null||!current.scope.equals(scope)||(which!=0&&which!=1))return false;
        int a=extra(0),b=extra(1);
        p.edit().putString("localDay",today()).putInt("extra0",Math.min(9999999,a+(which==0?1:0)))
            .putInt("extra1",Math.min(9999999,b+(which==1?1:0))).apply();return true;
    }
    JSONObject reply(){
        Profile s=read();if(s==null)return null;
        try{return new JSONObject().put("scope",s.scope).put("day",today()).put("zikr",extra(0)).put("salawat",extra(1));}
        catch(Exception e){return null;}
    }
}
