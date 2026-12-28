package com.kunmusliman.app;
import android.appwidget.*;
import android.content.*;
import android.graphics.*;
import android.os.*;
import android.util.SizeF;
import android.view.*;
import android.widget.*;
import java.util.*;
import java.io.*;
import org.junit.*;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.*;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk={34,36},qualifiers="ru-rRU-w412dp-h900dp-xhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
public class WidgetRenderTest {
    Context c;WidgetStorage store;PrayerSchedule table;
    @Before public void setup()throws Exception{
        c=RuntimeEnvironment.getApplication();store=new WidgetStorage(c);store.clear();
        assertTrue(store.save(WidgetSamples.data()));table=WidgetSamples.table();
        KunWidgets.prefs(c).edit().clear().apply();
    }
    View view(int t,int w,int h,boolean lock,int theme,int form)throws Exception{
        RemoteViews rv=KunWidgets.one(c,t,14,w,h,form,theme==2,lock,WidgetSamples.now(),table,store,store.read(),212000);
        Parcel p=Parcel.obtain();rv.writeToParcel(p,0);assertTrue(p.dataSize()<1024*1024);p.setDataPosition(0);
        RemoteViews copy=RemoteViews.CREATOR.createFromParcel(p);p.recycle();
        View v=copy.apply(c,new FrameLayout(c));w*=2;h*=2;
        v.measure(View.MeasureSpec.makeMeasureSpec(w,View.MeasureSpec.EXACTLY),View.MeasureSpec.makeMeasureSpec(h,View.MeasureSpec.EXACTLY));v.layout(0,0,w,h);
        return v;
    }
    void save(Bitmap b,String name)throws Exception{
        String path=System.getProperty("kun.snapshots");
        if(path!=null&&Build.VERSION.SDK_INT==36)try(FileOutputStream s=new FileOutputStream(new File(path,name+".png"))){b.compress(Bitmap.CompressFormat.PNG,100,s);}
    }
    void place(Canvas cv,int x,int y,int type,int w,int h,int theme,int form)throws Exception{
        View v=view(type,w,h,false,theme,form);cv.save();cv.translate(x*2,y*2);v.draw(cv);cv.restore();
        assertNotNull(v.getContentDescription());
        if(type==0)assertTrue(v.getContentDescription().toString().contains("18:00"));
        if(type==1)assertTrue(v.getContentDescription().toString().contains("Аль-Фатиха"));
        if(type==2)assertTrue(v.getContentDescription().toString().contains("27 / 33"));
        if(type==3)assertTrue(v.getContentDescription().toString().contains("72 / 100"));
    }
    @Test public void actualWidgetPreviews()throws Exception{
        for(int theme=1;theme<=2;theme++){
            Bitmap b=Bitmap.createBitmap(780,1640,Bitmap.Config.ARGB_8888);Canvas cv=new Canvas(b);cv.drawColor(theme==1?0xffe6e7ed:0xff36363b);
            Paint p=new Paint(3);p.setTypeface(TileArt.BOLD);p.setTextSize(35);p.setColor(theme==1?0xff212125:0xfff8f8fb);
            cv.drawText("KunMusliman",40,62,p);p.setTextSize(27);p.setTypeface(TileArt.MEDIUM);p.setTextAlign(Paint.Align.RIGHT);
            cv.drawText(theme==1?"Белая тема":"Чёрная тема",740,62,p);
            place(cv,20,51,0,350,158,theme,0);place(cv,20,221,1,350,156,theme,0);
            place(cv,20,389,2,169,169,theme,2);place(cv,201,389,3,169,169,theme,2);
            place(cv,20,570,4,350,80,theme,1);place(cv,20,662,0,350,80,theme,1);
            p.setTextAlign(Paint.Align.LEFT);p.setTextSize(24);cv.drawText("Пример плашек и квадратных виджетов",40,1564,p);
            cv.drawText("Android 16  ·  Тестовые данные",40,1602,p);
            save(b,theme==1?"White":"Black");b.recycle();
        }
        for(int t=0;t<5;t++){
            int w=t==2||t==3?164:342,h=t==4?80:164;
            Bitmap b=Bitmap.createBitmap(w*2,h*2,Bitmap.Config.ARGB_8888);
            view(t,w,h,false,1,0).draw(new Canvas(b)); save(b,"preview"+t);b.recycle();
        }
    }
    @Test public void lockNeverExposesAddOrConfigure()throws Exception{
        for(int t=0;t<5;t++){
            View v=view(t,150,146,true,2,0);
            for(int id:KunWidgets.BOX)assertEquals(View.GONE,v.findViewById(id).getVisibility());
        }
    }
    @Test public void narrowAndLarge()throws Exception{
        for(int t=0;t<5;t++)for(int[] a:new int[][]{{105,53},{147,148},{300,66},{351,145},{303,300},{450,192}}){
            View v=view(t,a[0],a[1],false,1,0);assertNotNull(((ImageView)v.findViewById(R.id.kw_art)).getDrawable());
        }
    }
    @Test public void themeIsPerWidget(){
        KunWidgets.prefs(c).edit().putInt("theme-1",1).putInt("theme8",2).putInt("form8",1).apply();
        assertEquals(2,KunWidgets.mode(c,8,"theme"));assertEquals(1,KunWidgets.mode(c,7,"theme"));
        new KunWidgets.Zikr().onDeleted(c,new int[]{8});assertEquals(1,KunWidgets.mode(c,8,"theme"));
    }
    @Test public void responsiveSizesParcel(){
        Bundle o=new Bundle();o.putParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES,new ArrayList<>(Arrays.asList(new SizeF(310,70),new SizeF(164,164))));
        RemoteViews rv=KunWidgets.render(c,0,123,o,WidgetSamples.now(),table,store,store.read());
        Parcel p=Parcel.obtain();rv.writeToParcel(p,0);assertTrue(p.dataSize()<1250000);p.recycle();
    }
    @Test public void tapAndAccountSwitch()throws Exception{
        View v=view(4,344,80,false,1,0);
        for(int i=1;i<=2;i++){
            org.robolectric.shadows.ShadowApplication app=Shadows.shadowOf(RuntimeEnvironment.getApplication());app.clearBroadcastIntents();
            assertTrue(v.findViewById(KunWidgets.BUTTON[i]).performClick());Shadows.shadowOf(Looper.getMainLooper()).idle();
            Intent sent=app.getBroadcastIntents().stream().filter(x->KunWidgets.PLUS.equals(x.getAction())).findFirst().orElseThrow(AssertionError::new);
            assertEquals(new ComponentName(c,KunWidgets.Refresh.class),sent.getComponent());
            new KunWidgets.Refresh().onReceive(c,sent);assertEquals(1,store.extra(i-1));
        }
        assertTrue(store.save(WidgetSamples.data().put("scope","bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb")));
        assertFalse(store.increment("aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",1));assertEquals(0,store.extra(1));
    }
    @Test public void appDoesNotUseSamplesForEmptyData()throws Exception{
        table=null;store.clear();
        for(int i=0;i<5;i++){
            View v=view(i,160,160,false,1,0);assertFalse(v.getContentDescription().toString().contains("18:00"));
            assertEquals(View.GONE,v.findViewById(R.id.kw_z_box).getVisibility());
        }
    }
}
