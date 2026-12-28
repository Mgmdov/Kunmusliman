package com.kunmusliman.app;

import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.content.res.*;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.os.*;
import android.view.*;
import android.widget.*;
import java.util.*;
import org.json.*;

public final class WidgetConfigActivity extends Activity {
    int id=-1,type=0,theme=0,form=0,width=330,height=156;
    int bg,card,ink,muted,edge;boolean night;
    AppWidgetManager manager;
    LinearLayout body;ImageView preview;
    TextView sizeLabel,sampleLabel;
    final ArrayList<Runnable> repaint=new ArrayList<>();
    int dp(float x){return Math.round(getResources().getDisplayMetrics().density*x);}
    @Override public void onCreate(Bundle b){
        super.onCreate(b);setResult(RESULT_CANCELED);
        manager=AppWidgetManager.getInstance(this);
        id=getIntent().getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,-1);
        if(id!=-1){
            type=KunWidgets.type(this,id);
            if(type<0){finish();return;}
            Bundle options=manager.getAppWidgetOptions(id);
            width=KunWidgets.bound(options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH,320),100,470);
            height=KunWidgets.bound(options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT,152),48,330);
        }
        theme=KunWidgets.mode(this,id,"theme");form=KunWidgets.mode(this,id,"form");
        if(b!=null){type=b.getInt("type",type);theme=b.getInt("theme",theme);form=b.getInt("form",form);width=b.getInt("width",width);height=b.getInt("height",height);}
        night=KunWidgets.dark(this,0);
        bg=night?0xff050506:0xfff3f3f7;card=night?0xff1a1a1d:0xffffffff;ink=night?0xfff7f7fa:0xff17171a;
        muted=night?0xffababaf:0xff68686e;edge=night?0xff29292d:0xffdcdde4;
        ScrollView scroll=new ScrollView(this);scroll.setBackgroundColor(bg);scroll.setFillViewport(true);
        scroll.setOnApplyWindowInsetsListener((v,insets)->{
            v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),
                         insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());return insets;});
        if(!night)getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        body=new LinearLayout(this);body.setOrientation(LinearLayout.VERTICAL);body.setPadding(dp(18),dp(16),dp(18),dp(24));
        scroll.addView(body);setContentView(scroll);
        LinearLayout row=line();TextView title=text(id==-1?"Виджеты":KunWidgets.NAMES[type],24,ink,true);
        row.addView(title,new LinearLayout.LayoutParams(0,dp(52),1));
        TextView close=text("Закрыть",15,muted,false);close.setOnClickListener(v->finish());row.addView(close,new LinearLayout.LayoutParams(-2,dp(52)));
        if(id==-1)group(new String[]{"Намаз","Карты","Зикр","Салават","Оба"},0);
        preview=new ImageView(this);
        preview.setBackground(round(night?0xff303135:0xffdfe1e7,25));
        preview.setPadding(dp(10),dp(12),dp(10),dp(12));
        preview.setScaleType(ImageView.ScaleType.FIT_CENTER);
        add(preview,207,14);
        sampleLabel=text("",12,muted,false);add(sampleLabel,-2,7);
        heading("Тема");group(new String[]{"Системная","Белая","Чёрная"},1);
        heading("Форма");group(new String[]{"Авто","Плашка","Кубик"},2);
        sizeLabel=text("",14,ink,true);add(sizeLabel,30,12);
        LinearLayout demos=line();
        for(int i=0;i<3;i++){
            int n=i;TextView v=button(new String[]{"4 × 1","2 × 2","4 × 2"}[n],false);
            LinearLayout.LayoutParams par=new LinearLayout.LayoutParams(0,dp(42),1);par.setMargins(0,0,n==2?0:dp(6),0);demos.addView(v,par);
            v.setOnClickListener(k->{width=n==1?150:330;height=n==0?68:150;update();});
        }
        TextView description=text("Для изменения размера удерживайте виджет на рабочем столе и потяните за края. В режиме «Авто» содержимое подстроится под свободное место.",14,muted,false);
        add(description,-2,12);
        TextView save=button(id==-1?"Применить ко всем виджетам":"Сохранить",true);add(save,53,18);save.setOnClickListener(v->save(true));
        if(id==-1&&manager.isRequestPinAppWidgetSupported()){
            TextView pin=button("Добавить на рабочий стол",false);add(pin,51,9);
            pin.setOnClickListener(v->{
                save(false);
                boolean result=manager.requestPinAppWidget(new ComponentName(this,KunWidgets.CLASSES[type]),null,null);
                if(!result)Toast.makeText(this,"Добавьте виджет через меню рабочего стола",Toast.LENGTH_LONG).show();
            });
        }
        update();
    }
    void save(boolean finish){
        SharedPreferences.Editor ed=KunWidgets.prefs(this).edit();
        if(id==-1&&finish)ed.clear();
        ed.putInt("form"+id,form).putInt("theme"+id,theme).apply();
        KunWidgets.refresh(this);
        if(finish){setResult(RESULT_OK,new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,id));finish();}
    }
    @Override public void onSaveInstanceState(Bundle b){
        b.putInt("type",type);b.putInt("theme",theme);b.putInt("form",form);b.putInt("width",width);b.putInt("height",height);super.onSaveInstanceState(b);
    }
    GradientDrawable round(int c,int r){GradientDrawable d=new GradientDrawable();d.setColor(c);d.setCornerRadius(dp(r));return d;}
    TextView text(String s,int size,int color,boolean bold){
        TextView v=new TextView(this);v.setText(s);v.setTextSize(size);v.setTextColor(color);v.setTypeface(bold?TileArt.BOLD:Typeface.DEFAULT);
        v.setGravity(Gravity.CENTER_VERTICAL|Gravity.START);v.setLineSpacing(dp(2),1);return v;
    }
    TextView button(String s,boolean primary){
        TextView v=text(s,15,primary?bg:ink,true);v.setGravity(Gravity.CENTER);v.setBackground(round(primary?ink:card,15));return v;
    }
    void add(View v,int height,int space){
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,height<0?height:dp(height));p.topMargin=dp(space);body.addView(v,p);
    }
    void heading(String s){add(text(s,16,ink,true),30,11);}
    LinearLayout line(){LinearLayout r=new LinearLayout(this);r.setOrientation(LinearLayout.HORIZONTAL);add(r,-2,0);return r;}
    void group(String[] labels,int category){
        LinearLayout r=line();r.setPadding(dp(3),dp(3),dp(3),dp(3));r.setBackground(round(edge,16));
        for(int i=0;i<labels.length;i++){
            int n=i;TextView v=text(labels[i],category==0?13:14,ink,true);v.setGravity(Gravity.CENTER);
            v.setMaxLines(1);v.setAutoSizeTextTypeUniformWithConfiguration(9,category==0?13:14,1,android.util.TypedValue.COMPLEX_UNIT_SP);
            v.setOnClickListener(b->{if(category==0)type=n;else if(category==1)theme=n;else form=n;update();});
            r.addView(v,new LinearLayout.LayoutParams(0,dp(40),1));
            repaint.add(()->{boolean selected=(category==0?type:category==1?theme:form)==n;v.setSelected(selected);v.setBackground(round(selected?card:Color.TRANSPARENT,13));v.setTextColor(selected?ink:muted);});
        }
    }
    void update(){
        for(Runnable r:repaint)r.run();
        sizeLabel.setText(form==2&&Math.min(width,height)<105?"Для кубика увеличьте высоту":"Пример размера");
        WidgetStorage store=new WidgetStorage(this);WidgetStorage.Profile profile=store.read();PrayerSchedule schedule=PrayerSchedule.read(this);
        long now=System.currentTimeMillis();
        boolean sample=type==0?(schedule==null||schedule.next(now)==null):profile==null||type==1&&profile.cards.isEmpty();
        if(sample)try{
            if(type==0){schedule=WidgetSamples.table();now=WidgetSamples.now();}
            else profile=WidgetSamples.profile();
        }catch(Exception ignored){}
        sampleLabel.setText(sample?"Предпросмотр с примерными данными":"Предпросмотр с вашими данными");
        TileArt art=new TileArt(this,width,height,KunWidgets.dark(this,theme),form,false,now,true,320000).draw(type,schedule,profile,store);
        preview.setImageBitmap(art.bitmap);
        preview.setContentDescription(art.label);
    }
}
