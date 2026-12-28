package com.kunmusliman.app;

import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.content.res.Configuration;
import android.graphics.*;
import android.net.Uri;
import android.os.*;
import android.util.*;
import android.view.View;
import android.widget.RemoteViews;
import java.time.*;
import java.util.*;

public final class KunWidgets {
    static final Class<?>[] CLASSES={Prayer.class,Collection.class,Zikr.class,Salawat.class,Pair.class};
    static final String[] NAMES={"Время намазов","Моя коллекция","Зикр","Салават","Зикр и салават"};
    static final String[] ROUTES={"prayer","collection","zikr","salawat","settings"};
    static final String PLUS="kun.widget.increment";
    static final int[] BOX={R.id.kw_gear_box,R.id.kw_z_box,R.id.kw_s_box},BUTTON={R.id.kw_gear,R.id.kw_z,R.id.kw_s};
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("widget_appearance",0);}
    static int mode(Context c,int id,String attr){return prefs(c).getInt(attr+id,prefs(c).getInt(attr+"-1",0));}
    static boolean dark(Context c,int mode){
        return mode==2||(mode==0&&(c.getResources().getConfiguration().uiMode&Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES);
    }
    static int type(Context c,int id){
        AppWidgetProviderInfo info=AppWidgetManager.getInstance(c).getAppWidgetInfo(id);if(info==null)return -1;
        for(int i=0;i<5;i++)if(new ComponentName(c,CLASSES[i]).equals(info.provider))return i;
        return -1;
    }
    public abstract static class Provider extends AppWidgetProvider {
        @Override public void onUpdate(Context c,AppWidgetManager m,int[] ids){refresh(c);}
        @Override public void onDisabled(Context c){refresh(c);}
        @Override public void onAppWidgetOptionsChanged(Context c,AppWidgetManager m,int id,Bundle options){refresh(c);}
        @Override public void onDeleted(Context c,int[] ids){
            SharedPreferences.Editor ed=prefs(c).edit();
            for(int id:ids)ed.remove("form"+id).remove("theme"+id);ed.apply();
        }
    }
    public static final class Prayer extends Provider {}
    public static final class Collection extends Provider {}
    public static final class Zikr extends Provider {}
    public static final class Salawat extends Provider {}
    public static final class Pair extends Provider {}
    public static final class Refresh extends BroadcastReceiver {
        @Override public void onReceive(Context c,Intent i){
            if(PLUS.equals(i.getAction())){
                if(c.getSystemService(KeyguardManager.class).isDeviceLocked())return;
                if(!new WidgetStorage(c).increment(i.getStringExtra("scope"),i.getIntExtra("which",-1)))return;
                update(c,true);
            }else refresh(c);
        }
    }
    static void refresh(Context c){update(c,false);}
    private static void update(Context c,boolean counts){
        AppWidgetManager manager=AppWidgetManager.getInstance(c);if(manager==null)return;
        long now=System.currentTimeMillis();WidgetStorage store=new WidgetStorage(c);
        WidgetStorage.Profile state=store.read();PrayerSchedule schedule=counts?null:PrayerSchedule.read(c);
        boolean hasCounters=false,hasPrayer=false;
        for(int i=counts?2:0;i<5;i++){
            int[] ids=manager.getAppWidgetIds(new ComponentName(c,CLASSES[i]));
            for(int id:ids){
                hasCounters|=i>=2;hasPrayer|=i==0;
                try{manager.updateAppWidget(id,render(c,i,id,manager.getAppWidgetOptions(id),now,schedule,store,state));}
                catch(IllegalArgumentException ex){Log.w("KunMusliman","Widget host rejected this size");}
            }
        }
        if(counts)return;
        long wake=Long.MAX_VALUE;
        if(hasCounters)wake=LocalDate.now().plusDays(1).atStartOfDay(ZoneId.systemDefault()).toInstant().toEpochMilli();
        if(hasPrayer&&schedule!=null&&schedule.next(now)!=null){
            wake=Math.min(wake,schedule.next(now).at);
            wake=Math.min(wake,schedule.localDate(now).plusDays(1).atStartOfDay(ZoneId.of(schedule.timezone)).toInstant().toEpochMilli());
        }
        PendingIntent pulse=PendingIntent.getBroadcast(c,7038,new Intent(c,Refresh.class).setAction("kun.widget.refresh"),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        AlarmManager am=c.getSystemService(AlarmManager.class);
        if(wake==Long.MAX_VALUE)am.cancel(pulse);
        else am.set(AlarmManager.RTC,wake+750,pulse);
    }
    static int bound(int n,int min,int max){return Math.max(min,Math.min(max,n));}
    static RemoteViews render(Context c,int type,int id,Bundle options,long now,PrayerSchedule schedule,WidgetStorage store,WidgetStorage.Profile state){
        boolean locked=(options.getInt(AppWidgetManager.OPTION_APPWIDGET_HOST_CATEGORY,1)&AppWidgetProviderInfo.WIDGET_CATEGORY_KEYGUARD)!=0;
        int theme=mode(c,id,"theme"),form=mode(c,id,"form");
        boolean dark=dark(c,theme);
        if(Build.VERSION.SDK_INT>=31){
            ArrayList<SizeF> sizes=options.getParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES);
            if(sizes!=null&&!sizes.isEmpty()){
                LinkedHashMap<SizeF,RemoteViews> mapping=new LinkedHashMap<>();
                for(SizeF size:sizes){
                    if(size==null||size.getWidth()<44||size.getHeight()<30)continue;
                    if(mapping.size()>=4)break;
                    mapping.put(size,one(c,type,id,Math.round(size.getWidth()),Math.round(size.getHeight()),form,dark,locked,now,schedule,store,state,260000/Math.min(4,sizes.size())));
                }
                if(!mapping.isEmpty())return new RemoteViews(mapping);
            }
        }
        int w=options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH,type==2||type==3?145:307);
        int h=options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT,145);
        int wide=options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH,w);
        int low=options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT,h);
        RemoteViews portrait=one(c,type,id,w,h,form,dark,locked,now,schedule,store,state,155000);
        if(w==wide&&h==low)return portrait;
        return new RemoteViews(one(c,type,id,wide,low,form,dark,locked,now,schedule,store,state,129000),portrait);
    }
    static RemoteViews one(Context c,int type,int id,int w,int h,int form,boolean dark,boolean locked,long now,
            PrayerSchedule schedule,WidgetStorage store,WidgetStorage.Profile state,int budget){
        TileArt art=new TileArt(c,bound(w,74,850),bound(h,42,780),dark,form,locked,now,false,budget).draw(type,schedule,state,store);
        RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.kw_widget);
        v.setImageViewBitmap(R.id.kw_art,art.bitmap);v.setContentDescription(R.id.kw_root,art.label);
        Intent open=new Intent(c,MainActivity.class).setAction("kun.open."+ROUTES[type]).putExtra("widgetRoute",ROUTES[type])
                    .setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        int flags=PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT;
        v.setOnClickPendingIntent(R.id.kw_root,PendingIntent.getActivity(c,8010+type,open,flags));
        float density=c.getResources().getDisplayMetrics().density;
        v.setViewVisibility(R.id.kw_timer,art.tx>=0?View.VISIBLE:View.GONE);
        if(art.tx>=0){
            v.setTextColor(R.id.kw_timer,art.muted);
            v.setTextViewTextSize(R.id.kw_timer,TypedValue.COMPLEX_UNIT_DIP,art.ts);
            v.setViewPadding(R.id.kw_timer,Math.round(art.tx*density),Math.round((art.ty-art.ts*.59f)*density),0,0);
            v.setChronometerCountDown(R.id.kw_timer,true);
            v.setChronometer(R.id.kw_timer,SystemClock.elapsedRealtime()+art.until-now,null,true);
        }
        for(int idx=0;idx<3;idx++){
            PointF pt=art.targets[idx];
            v.setViewVisibility(BOX[idx],pt==null?View.GONE:View.VISIBLE);
            if(pt==null)continue;
            int side=idx==0?32:42;
            float dx=Math.min(Math.max(0,pt.x-side*.5f),Math.max(0,w-side));
            float dy=Math.min(Math.max(0,pt.y-side*.5f),Math.max(0,h-side));
            v.setViewPadding(BOX[idx],Math.round(dx*density),Math.round(dy*density),0,0);
            PendingIntent action;
            if(idx==0){
                Intent edit=new Intent(c,WidgetConfigActivity.class).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,id)
                    .setData(Uri.parse("kunwidget://config/"+id));
                action=PendingIntent.getActivity(c,7900+id,edit,flags);
            }else{
                int which=idx-1;
                Intent i=new Intent(c,Refresh.class).setAction(PLUS).putExtra("which",which).putExtra("scope",state.scope)
                        .setData(Uri.parse("kunwidget://plus/"+which+"/"+state.scope));
                action=PendingIntent.getBroadcast(c,7300+which,i,flags);
            }
            v.setOnClickPendingIntent(BUTTON[idx],action);
        }
        return v;
    }
}
