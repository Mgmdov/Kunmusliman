package com.kunmusliman.app;
import android.Manifest;
import android.app.Activity;
import android.provider.Settings;
import android.app.AlertDialog;
import android.widget.Toast;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebResourceResponse;
import android.webkit.ServiceWorkerController;
import android.webkit.ServiceWorkerClient;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import org.json.JSONArray;
import org.json.JSONObject;

public final class MainActivity extends Activity {
    private String queuedWidget;private boolean demoRequested;
    private CassetteMediaSession cassetteMedia;
    private void widgetReply(){
        if(!activeSite())return;
        JSONObject x=new WidgetStorage(this).reply();
        if(x!=null)web.evaluateJavascript("window.KunWidgets?.receive("+x+");",null);
    }
    private boolean activeSite(){return web!=null&&web.getUrl()!=null&&own(Uri.parse(web.getUrl()));}
    private void widgetRoute(String target){
        if(target==null||!target.matches("settings|collection|prayer|zikr|salawat|alerts"))return;
        queuedWidget=target;deliverWidgetRoute();
    }
    private void deliverWidgetRoute(){
        if(queuedWidget==null||!activeSite())return;
        String where=queuedWidget;
        String action="alerts".equals(where)?"if(!window.KunAlerts)return false;window.KunAlerts.open();":
            "if(!window.KunWidgets)return false;window.KunWidgets.route("+JSONObject.quote(where)+");";
        web.evaluateJavascript("(()=>{"+action+"return true;})()",ok->{if("true".equals(ok)&&where.equals(queuedWidget))queuedWidget=null;});
    }
    @Override protected void onNewIntent(Intent intent){super.onNewIntent(intent);setIntent(intent);widgetRoute(intent.getStringExtra("widgetRoute"));}
    @Override protected void onResume(){
        super.onResume();KunWidgets.refresh(this);widgetReply();deliverWidgetRoute();PrayerAlerts.schedule(this);alertStatus();
    }
    private void alertStatus(){
        if(activeSite())web.evaluateJavascript("window.KunAlerts?.render("+PrayerAlerts.status(this)+");",null);
    }
    private void sound(JSONObject msg){
        String tone=PrayerAlerts.valid(msg.optString("sound","none"));
        if(!tone.equals(PrayerAlerts.choice(this))){
            PrayerAlerts.cancelTest(this);PrayerAlerts.dismiss(this,PrayerAlerts.NOTICE);
            prefs.edit().putString("sound",tone).apply();
        }
        PrayerAlerts.channel(this,tone);alertStatus();
    }
    private void settings(String type){
        try{
            Intent i;
            if(type.equals("exact")&&Build.VERSION.SDK_INT>=31)i=new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,Uri.parse("package:"+getPackageName()));
            else{
                i=new Intent(type.equals("channel")?Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS:Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                i.putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName());
                if(type.equals("channel"))i.putExtra(Settings.EXTRA_CHANNEL_ID,PrayerAlerts.channel(this,PrayerAlerts.choice(this)).getId());
            }
            startActivity(i);
        }catch(Exception e){
            try{startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName())));}
            catch(Exception ignored){Toast.makeText(this,"Откройте настройки приложения в Android",Toast.LENGTH_LONG).show();}
        }
    }
    private void enable(boolean requested,boolean test){
        if(requested&&!PrayerAlerts.permitted(this)){
            demoRequested=test;
            if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED&&
                    (!prefs.getBoolean("asked",false)||shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS))){
                prefs.edit().putBoolean("asked",true).apply();
                requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},NOTIFY);
            }else settings("app");
            alertStatus();return;
        }
        if(test){
            if(prefs.getLong("demoAt",0)>System.currentTimeMillis())PrayerAlerts.cancelTest(this);
            else if(PrayerAlerts.channel(this,PrayerAlerts.choice(this)).getImportance()==android.app.NotificationManager.IMPORTANCE_NONE)settings("channel");
            else PrayerAlerts.startTest(this);
        }else{
            prefs.edit().putBoolean("reminders",requested).apply();if(!requested)PrayerAlerts.cancelTest(this);
            PrayerAlerts.schedule(this);
        }
        alertStatus();
    }
    private void handleNative(String k,JSONObject obj)throws Exception{
        switch(k){
            case "cassetteMedia":
                if(cassetteMedia==null)cassetteMedia=new CassetteMediaSession(this,action->{if(activeSite())web.evaluateJavascript("(()=>{const a=window.KunQuranDeckAudio,s=a?.state();if(s?.active&&s?.deck)a["+JSONObject.quote(action)+"]?.();})()",null);});
                cassetteMedia.update(obj);break;
            case "widgets":
                if(new WidgetStorage(this).save(obj.getJSONObject("snapshot"))){KunWidgets.refresh(this);widgetReply();}
                break;
            case "widgetRead":widgetReply();break;
            case "widgetsClear":new WidgetStorage(this).clear();KunWidgets.refresh(this);break;
            case "alertChoice":sound(obj);break;
            case "alertEnable":sound(obj);enable(obj.getBoolean("enabled"),false);break;
            case "alertTest":sound(obj);enable(true,true);break;
            case "alertPre":
                prefs.edit().putBoolean("pre",obj.getBoolean("enabled")).apply();
                if(!obj.getBoolean("enabled"))PrayerAlerts.dismiss(this,PrayerAlerts.EARLY);
                PrayerAlerts.schedule(this);alertStatus();break;
            case "alertStatus":alertStatus();break;
            case "alertPermission":settings("app");break;
            case "alertExact":settings("exact");break;
            case "alertChannel":settings("channel");break;
            case "prayerPending":
                if(schedule!=null&&(!schedule.city.equals(obj.optString("city"))||!schedule.district.equals(obj.optString("district")))){
                    schedule=null;prefs.edit().remove("schedule").apply();PrayerAlerts.schedule(this);KunWidgets.refresh(this);alertStatus();
                }
                break;
        }
    }
    private static final String HOME="https://mgmdov.github.io/Kunmusliman/";
    private static final int GEO=12,NOTIFY=13;
    private BundledSite bundledSite; private WebView web;private FrameLayout root;private View overlay;private SharedPreferences prefs;private PrayerSchedule schedule;private JSONArray pages;private int page=1;private boolean offline=false,failed=false;
    private GeolocationPermissions.Callback geoCallback;private String geoOrigin;private long lastHaptic=0;
    private static final int BG=0xff0a100b,GOLD=0xffd5ba79,WHITE=0xfff9f6ec;
    static boolean own(Uri u){return u!=null&&"https".equals(u.getScheme())&&"mgmdov.github.io".equals(u.getHost())&&(u.getPort()==-1||u.getPort()==443)&&u.getPath()!=null&&u.getPath().startsWith("/Kunmusliman/");}
    private int dp(float v){return Math.round(v*getResources().getDisplayMetrics().density);}
    @Override public void onCreate(Bundle state){super.onCreate(state);if(state==null)widgetRoute(getIntent().getStringExtra("widgetRoute"));prefs=getSharedPreferences("kun",MODE_PRIVATE);try{schedule=PrayerSchedule.parse(new JSONObject(prefs.getString("schedule","{}")),System.currentTimeMillis());}catch(Exception ignored){}
        root=new FrameLayout(this);root.setBackgroundColor(BG);setContentView(root);
        root.setOnApplyWindowInsetsListener((v,insets)->{if(Build.VERSION.SDK_INT>=30){android.graphics.Insets a=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());android.graphics.Insets ime=insets.getInsets(WindowInsets.Type.ime());v.setPadding(a.left,a.top,a.right,Math.max(a.bottom,ime.bottom));}else v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());return insets;});root.requestApplyInsets();
        bundledSite=new BundledSite(getAssets());
        ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient(){@Override public WebResourceResponse shouldInterceptRequest(WebResourceRequest r){return bundledSite.intercept(r);}});
        web=new WebView(this);web.setBackgroundColor(BG);root.addView(web,new FrameLayout.LayoutParams(-1,-1));WebSettings s=web.getSettings();s.setCacheMode(WebSettings.LOAD_NO_CACHE);s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setMediaPlaybackRequiresUserGesture(true);s.setJavaScriptCanOpenWindowsAutomatically(false);s.setSupportMultipleWindows(false);s.setGeolocationEnabled(true);CookieManager.getInstance().setAcceptCookie(true);CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))WebViewCompat.addWebMessageListener(web,"kunAndroid",Collections.singleton("https://mgmdov.github.io"),(v,msg,origin,main,reply)->{if(!main||!"https".equals(origin.getScheme())||!"mgmdov.github.io".equals(origin.getHost())||!own(Uri.parse(v.getUrl()==null?"":v.getUrl())))return;try{String value=msg.getData();if(value==null||value.length()>40000)return;JSONObject obj=new JSONObject(value);switch(obj.getString("kind")){
            case "tools":showTools();break;case "google":GoogleSignIn.request(this,v,reply,obj.optString("requestId"));break;case "haptic":long now=System.currentTimeMillis();if(now-lastHaptic>60){web.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK);lastHaptic=now;}break;case "volumeHaptic":long detentNow=System.currentTimeMillis();if(v.isShown()&&v.hasWindowFocus()&&detentNow-lastHaptic>=45){lastHaptic=detentNow;boolean accepted=v.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK);android.util.Log.d("KunHaptic","volume detent accepted="+accepted);}break;case "prayer":receive(obj.getJSONObject("snapshot"));break;default:handleNative(obj.getString("kind"),obj);break;}}catch(Exception ignored){}});
        web.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){return bundledSite.intercept(r);}
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){if(!r.isForMainFrame())return false;Uri u=r.getUrl();if(own(u))return false;if(r.hasGesture()&&"https".equals(u.getScheme()))external(u);return true;}
            @Override public void onPageStarted(WebView w,String url,android.graphics.Bitmap favicon){if(cassetteMedia!=null)cassetteMedia.close();super.onPageStarted(w,url,favicon);}
            @Override public void onPageFinished(WebView w,String url){if(own(Uri.parse(url))){if(!failed&&!offline)hideOverlay();try{w.evaluateJavascript(asset("bridge.js"),null);
              w.evaluateJavascript(asset("cassette-media.js"),null);w.evaluateJavascript(asset("alerts.js"),null);w.evaluateJavascript(asset("widgets.js"),ok->deliverWidgetRoute());}catch(Exception ignored){}}}
            @Override public void onReceivedError(WebView w,WebResourceRequest r,WebResourceError e){if(r.isForMainFrame())showFailure();}
            @Override public void onReceivedHttpError(WebView w,WebResourceRequest r,android.webkit.WebResourceResponse response){if(r.isForMainFrame())showFailure();}
            @Override public boolean onRenderProcessGone(WebView w,android.webkit.RenderProcessGoneDetail detail){if(cassetteMedia!=null)cassetteMedia.close();root.removeView(web);web.destroy();web=null;showFailure();return true;}
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public void onPermissionRequest(PermissionRequest r){r.deny();}
            @Override public void onGeolocationPermissionsShowPrompt(String origin,GeolocationPermissions.Callback cb){if(!"https://mgmdov.github.io".equals(origin)||!own(Uri.parse(web.getUrl()==null?"":web.getUrl()))){cb.invoke(origin,false,false);return;}if(checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)==PackageManager.PERMISSION_GRANTED){cb.invoke(origin,true,false);return;}geoCallback=cb;geoOrigin=origin;requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION,Manifest.permission.ACCESS_FINE_LOCATION},GEO);}
        });
        if(getIntent().getBooleanExtra("offline_test",false))showOffline();else web.loadUrl(HOME);
    }
    private String asset(String file)throws Exception{try(java.io.InputStream in=getAssets().open(file)){java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream();byte[] buffer=new byte[8192];for(int n;(n=in.read(buffer))!=-1;)out.write(buffer,0,n);return new String(out.toByteArray(),StandardCharsets.UTF_8);}}
    private void external(Uri u){try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception ignored){}}

    private void hideOverlay(){if(overlay!=null){root.removeView(overlay);overlay=null;}if(web!=null)web.setVisibility(View.VISIBLE);}
    private LinearLayout panel(){hideOverlay();if(web!=null)web.setVisibility(View.INVISIBLE);LinearLayout p=new LinearLayout(this);p.setOrientation(LinearLayout.VERTICAL);p.setPadding(dp(20),dp(16),dp(20),dp(16));p.setBackgroundColor(BG);root.addView(p,new FrameLayout.LayoutParams(-1,-1));overlay=p;return p;}
    private TextView label(String t,int size){TextView v=new TextView(this);v.setText(t);v.setTextSize(size);v.setTextColor(WHITE);v.setGravity(Gravity.CENTER);return v;}
    private Button btn(String t,Runnable click){Button b=new Button(this);b.setText(t);b.setTextColor(GOLD);b.setOnClickListener(v->click.run());return b;}
    private void showFailure(){if(offline)return;failed=true;LinearLayout p=panel();p.setGravity(Gravity.CENTER);p.addView(label("Нет подключения",24));p.addView(label("Коран можно читать без интернета.",16));p.addView(btn("Коран офлайн",this::showOffline));p.addView(btn("Повторить",()->{failed=false;if(web==null)recreate();else{hideOverlay();web.loadUrl(HOME);}}));p.addView(btn("Функции Android",this::showTools));}
    private void showOffline(){offline=true;try{if(pages==null)pages=new JSONArray(asset("QuranPages.json"));if(pages.length()!=604)throw new IllegalStateException();page=Math.max(1,Math.min(604,prefs.getInt("page",1)));}catch(Exception e){new AlertDialog.Builder(this).setMessage("Не удалось открыть встроенный Коран").setPositiveButton("Закрыть",null).show();offline=false;return;}renderPage();}
    private void renderPage(){LinearLayout p=panel();LinearLayout bar=new LinearLayout(this);bar.addView(btn("Закрыть",()->{offline=false;if(failed)showFailure();else hideOverlay();}));TextView head=label("Коран офлайн",20);bar.addView(head,new LinearLayout.LayoutParams(0,-2,1));p.addView(bar);ScrollView scroll=new ScrollView(this);LinearLayout text=new LinearLayout(this);text.setOrientation(LinearLayout.VERTICAL);text.setPadding(dp(4),dp(8),dp(4),dp(16));try{JSONArray a=pages.getJSONArray(page-1);for(int i=0;i<a.length();i++){TextView v=label(a.getJSONObject(i).getString("text"),30);v.setTextDirection(View.TEXT_DIRECTION_RTL);v.setGravity(Gravity.END);v.setTextIsSelectable(true);v.setPadding(0,dp(8),0,dp(8));text.addView(v,new LinearLayout.LayoutParams(-1,-2));}}catch(Exception ignored){}scroll.addView(text);p.addView(scroll,new LinearLayout.LayoutParams(-1,0,1));LinearLayout controls=new LinearLayout(this);Button next=btn("‹ Следующая",()->{page=Math.min(604,page+1);prefs.edit().putInt("page",page).apply();renderPage();});next.setEnabled(page<604);controls.addView(next);controls.addView(label(page+" / 604",17),new LinearLayout.LayoutParams(0,-2,1));Button prev=btn("Назад ›",()->{page=Math.max(1,page-1);prefs.edit().putInt("page",page).apply();renderPage();});prev.setEnabled(page>1);controls.addView(prev);p.addView(controls);TextView attribution=label("Арабский текст · Tanzil Uthmani 1.1 · Без начисления наград",11);attribution.setOnClickListener(v->external(Uri.parse("https://tanzil.net/docs/Text_License")));p.addView(attribution);}
    private void showTools(){
        String sound=PrayerAlerts.choice(this);
        String status=!prefs.getBoolean("reminders",false)?"выключены":!PrayerAlerts.permitted(this)?"нет доступа":
                sound.equals("none")?"без звука":"азан "+sound.substring(5);
        new AlertDialog.Builder(this).setTitle("Функции Android").setItems(
            new String[]{"Азан и уведомления · "+status,"Темы и форма виджетов","Мои карточки и цели","Коран офлайн · 604 страницы"},
            (dialog,index)->{
                if(index==0)widgetRoute("alerts");
                else if(index==1)startActivity(new Intent(this,WidgetConfigActivity.class));
                else if(index==2)widgetRoute("settings");else showOffline();
            }).show();
    }
    private void receive(JSONObject o){
        PrayerSchedule next=PrayerSchedule.parse(o,System.currentTimeMillis());
        if(next==null||!next.localDate(System.currentTimeMillis()).equals(next.events.get(0).day))return;
        if(o.toString().equals(prefs.getString("schedule","")))return;
        schedule=next;prefs.edit().putString("schedule",o.toString()).apply();
        PrayerAlerts.schedule(this);KunWidgets.refresh(this);alertStatus();
    }
    @Override public void onRequestPermissionsResult(int code,String[] p,int[] grants){
        super.onRequestPermissionsResult(code,p,grants);
        if(code==GEO&&geoCallback!=null){geoCallback.invoke(geoOrigin,checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)==PackageManager.PERMISSION_GRANTED,false);geoCallback=null;geoOrigin=null;}
        else if(code==NOTIFY){
            boolean test=demoRequested;demoRequested=false;
            if(grants.length>0&&grants[0]==PackageManager.PERMISSION_GRANTED&&PrayerAlerts.permitted(this))enable(true,test);
            else alertStatus();
        }
    }
    @Override public void onBackPressed(){if(offline){offline=false;if(failed)showFailure();else hideOverlay();}else if(web!=null&&web.canGoBack())web.goBack();else super.onBackPressed();}
    @Override protected void onDestroy(){if(cassetteMedia!=null)cassetteMedia.close();if(web!=null){root.removeView(web);web.destroy();}super.onDestroy();}
}

