package com.kunmusliman.app;
import android.app.*;
import android.content.*;
import android.graphics.*;
import android.view.*;
import android.widget.*;
import android.os.Build;
import org.junit.*;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.*;
import static org.junit.Assert.*;
import java.io.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk={34,36},qualifiers="ru-rRU-w412dp-h900dp-xhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
public class WidgetConfigTest {
    TextView find(View v,String label){
        if(v instanceof TextView&&label.contentEquals(((TextView)v).getText()))return (TextView)v;
        if(v instanceof ViewGroup){
            ViewGroup group=(ViewGroup)v;
            for(int i=0;i<group.getChildCount();i++){TextView t=find(group.getChildAt(i),label);if(t!=null)return t;}
        }
        return null;
    }
    @Test public void actualSettingsChangeAndSave()throws Exception{
        WidgetConfigActivity activity=Robolectric.buildActivity(WidgetConfigActivity.class).setup().get();
        find(activity.body,"Чёрная").performClick();find(activity.body,"Плашка").performClick();find(activity.body,"4 × 1").performClick();
        assertEquals(2,activity.theme);assertEquals(1,activity.form);assertEquals(68,activity.height);
        assertNotNull(activity.preview.getDrawable());
        find(activity.body,"Карты").performClick();assertEquals(1,activity.type);
        find(activity.body,"Белая").performClick();find(activity.body,"Кубик").performClick();find(activity.body,"2 × 2").performClick();
        assertEquals(150,activity.width);assertEquals(150,activity.height);
        assertEquals(2,activity.form);assertEquals(1,activity.theme);
        String out=System.getProperty("kun.snapshots");
        {
            View v=activity.body;int w=752,h=1650;
            v.measure(View.MeasureSpec.makeMeasureSpec(w,View.MeasureSpec.EXACTLY),View.MeasureSpec.makeMeasureSpec(h,View.MeasureSpec.EXACTLY));
            v.layout(0,0,w,h);
            Bitmap b=Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888);Canvas cv=new Canvas(b);cv.drawColor(activity.bg);v.draw(cv);
            assertTrue(activity.preview.getContentDescription().toString().contains("Аль-Фатиха"));
            int mid=activity.preview.getTop()+activity.preview.getHeight()/2;
            assertNotEquals("Preview must be visible after first layout",b.getPixel(90,mid),b.getPixel(w/2,mid));
            if(out!=null&&Build.VERSION.SDK_INT==36)
                try(FileOutputStream s=new FileOutputStream(new File(out,"config.png"))){b.compress(Bitmap.CompressFormat.PNG,100,s);}
            b.recycle();
        }
        find(activity.body,"Применить ко всем виджетам").performClick();
        assertEquals(1,KunWidgets.mode(activity,41,"theme"));assertEquals(2,KunWidgets.mode(activity,41,"form"));
    }
    @Test public void followsSystemThemeUnlessOverridden(){
        Application c=RuntimeEnvironment.getApplication();
        RuntimeEnvironment.setQualifiers("+night");
        assertTrue(KunWidgets.dark(c,0));
        assertFalse(KunWidgets.dark(c,1));
        RuntimeEnvironment.setQualifiers("+notnight");
        assertFalse(KunWidgets.dark(c,0));
        assertTrue(KunWidgets.dark(c,2));
    }
    @Test public void shapesAndSystemColors(){
        Application c=RuntimeEnvironment.getApplication();
        TileArt t=new TileArt(c,350,154,true,2,false,System.currentTimeMillis(),true,150000);
        assertEquals(t.w,t.h,.01);assertEquals(154,t.w,.01);
        TileArt strip=new TileArt(c,350,154,false,1,false,System.currentTimeMillis(),true,150000);
        assertTrue(strip.w>=4*strip.h);
        assertNotEquals(strip.ink,t.ink);assertNotEquals(strip.paper,t.paper);
        assertTrue(KunWidgets.dark(c,2));assertFalse(KunWidgets.dark(c,1));
        TileArt a=new TileArt(c,350,154,true,0,false,System.currentTimeMillis(),true,150000);
        assertEquals(350,a.w,.01);assertEquals(154,a.h,.01);
    }
}
