package com.kunmusliman.app;
import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.AlertDialog;
import android.app.PendingIntent;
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
    private static final String HOME="https://mgmdov.github.io/Kunmusliman/";
    private static final int GEO=12,NOTIFY=13;
    private BundledSite bundledSite; private WebView web;private FrameLayout root;private View overlay;private SharedPreferences prefs;private PrayerSchedule schedule;private JSONArray pages;private int page=1;private boolean offline=false,failed=false;
    private GeolocationPermissions.Callback geoCallback;private String geoOrigin;private long lastHaptic=0;
    private static final int BG=0xff0a100b,GOLD=0xffd5ba79,WHITE=0xfff9f6ec;
    static boolean own(Uri u){return u!=null&&"https".equals(u.getScheme())&&"mgmdov.github.io".equals(u.getHost())&&(u.getPort()==-1||u.getPort()==443)&&u.getPath()!=null&&u.getPath().startsWith("/Kunmusliman/");}
    private int dp(float v){return Math.round(v*getResources().getDisplayMetrics().density);}
    @Override public void onCreate(Bundle state){super.onCreate(state);prefs=getSharedPreferences("kun",MODE_PRIVATE);try{schedule=PrayerSchedule.parse(new JSONObject(prefs.getString("schedule","{}")),System.currentTimeMillis());}catch(Exception ignored){}
        root=new FrameLayout(this);root.setBackgroundColor(BG);setContentView(root);
        root.setOnApplyWindowInsetsListener((v,insets)->{if(Build.VERSION.SDK_INT>=30){android.graphics.Insets a=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());android.graphics.Insets ime=insets.getInsets(WindowInsets.Type.ime());v.setPadding(a.left,a.top,a.right,Math.max(a.bottom,ime.bottom));}else v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());return insets;});root.requestApplyInsets();
        bundledSite=new BundledSite(getAssets());
        ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient(){@Override public WebResourceResponse shouldInterceptRequest(WebResourceRequest r){return bundledSite.intercept(r);}});
        web=new WebView(this);web.setBackgroundColor(BG);root.addView(web,new FrameLayout.LayoutParams(-1,-1));WebSettings s=web.getSettings();s.setCacheMode(WebSettings.LOAD_NO_CACHE);s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setMediaPlaybackRequiresUserGesture(true);s.setJavaScriptCanOpenWindowsAutomatically(false);s.setSupportMultipleWindows(false);s.setGeolocationEnabled(true);CookieManager.getInstance().setAcceptCookie(true);CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))WebViewCompat.addWebMessageListener(web,"kunAndroid",Collections.singleton("https://mgmdov.github.io"),(v,msg,origin,main,reply)->{if(!main||!"https".equals(origin.getScheme())||!"mgmdov.github.io".equals(origin.getHost())||!own(Uri.parse(v.getUrl()==null?"":v.getUrl())))return;try{String value=msg.getData();if(value==null||value.length()>8192)return;JSONObject obj=new JSONObject(value);switch(obj.getString("kind")){
            case "tools":showTools();break;case "google":showGoogle();break;case "haptic":long now=System.currentTimeMillis();if(now-lastHaptic>60){web.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK);lastHaptic=now;}break;case "prayer":receive(obj.getJSONObject("snapshot"));break;default:break;}}catch(Exception ignored){}});
        web.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){return bundledSite.intercept(r);}
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){if(!r.isForMainFrame())return false;Uri u=r.getUrl();if(own(u))return false;if(r.hasGesture()&&"https".equals(u.getScheme()))external(u);return true;}
            @Override public void onPageFinished(WebView w,String url){if(own(Uri.parse(url))){if(!failed&&!offline)hideOverlay();try{w.evaluateJavascript(asset("bridge.js"),null);}catch(Exception ignored){}}}
            @Override public void onReceivedError(WebView w,WebResourceRequest r,WebResourceError e){if(r.isForMainFrame())showFailure();}
            @Override public void onReceivedHttpError(WebView w,WebResourceRequest r,android.webkit.WebResourceResponse response){if(r.isForMainFrame())showFailure();}
            @Override public boolean onRenderProcessGone(WebView w,android.webkit.RenderProcessGoneDetail detail){root.removeView(web);web.destroy();web=null;showFailure();return true;}
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public void onPermissionRequest(PermissionRequest r){r.deny();}
            @Override public void onGeolocationPermissionsShowPrompt(String origin,GeolocationPermissions.Callback cb){if(!"https://mgmdov.github.io".equals(origin)||!own(Uri.parse(web.getUrl()==null?"":web.getUrl()))){cb.invoke(origin,false,false);return;}if(checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)==PackageManager.PERMISSION_GRANTED){cb.invoke(origin,true,false);return;}geoCallback=cb;geoOrigin=origin;requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION,Manifest.permission.ACCESS_FINE_LOCATION},GEO);}
        });
        if(getIntent().getBooleanExtra("offline_test",false))showOffline();else web.loadUrl(HOME);refreshReminders();
    }
    private String asset(String file)throws Exception{try(java.io.InputStream in=getAssets().open(file)){java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream();byte[] buffer=new byte[8192];for(int n;(n=in.read(buffer))!=-1;)out.write(buffer,0,n);return new String(out.toByteArray(),StandardCharsets.UTF_8);}}
    private void external(Uri u){try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception ignored){}}
    private void showGoogle(){new AlertDialog.Builder(this).setTitle("Вход через Google").setMessage("В этой тестовой сборке нативный Google-вход ещё не настроен. Можно открыть обычный сайт в браузере или использовать вход по почте.").setPositiveButton("Открыть сайт",(d,w)->external(Uri.parse(HOME))).setNegativeButton("Закрыть",null).show();}
    private void hideOverlay(){if(overlay!=null){root.removeView(overlay);overlay=null;}if(web!=null)web.setVisibility(View.VISIBLE);}
    private LinearLayout panel(){hideOverlay();if(web!=null)web.setVisibility(View.INVISIBLE);LinearLayout p=new LinearLayout(this);p.setOrientation(LinearLayout.VERTICAL);p.setPadding(dp(20),dp(16),dp(20),dp(16));p.setBackgroundColor(BG);root.addView(p,new FrameLayout.LayoutParams(-1,-1));overlay=p;return p;}
    private TextView label(String t,int size){TextView v=new TextView(this);v.setText(t);v.setTextSize(size);v.setTextColor(WHITE);v.setGravity(Gravity.CENTER);return v;}
    private Button btn(String t,Runnable click){Button b=new Button(this);b.setText(t);b.setTextColor(GOLD);b.setOnClickListener(v->click.run());return b;}
    private void showFailure(){if(offline)return;failed=true;LinearLayout p=panel();p.setGravity(Gravity.CENTER);p.addView(label("Нет подключения",24));p.addView(label("Коран можно читать без интернета.",16));p.addView(btn("Коран офлайн",this::showOffline));p.addView(btn("Повторить",()->{failed=false;if(web==null)recreate();else{hideOverlay();web.loadUrl(HOME);}}));p.addView(btn("Функции Android",this::showTools));}
    private void showOffline(){offline=true;try{if(pages==null)pages=new JSONArray(asset("QuranPages.json"));if(pages.length()!=604)throw new IllegalStateException();page=Math.max(1,Math.min(604,prefs.getInt("page",1)));}catch(Exception e){new AlertDialog.Builder(this).setMessage("Не удалось открыть встроенный Коран").setPositiveButton("Закрыть",null).show();offline=false;return;}renderPage();}
    private void renderPage(){LinearLayout p=panel();LinearLayout bar=new LinearLayout(this);bar.addView(btn("Закрыть",()->{offline=false;if(failed)showFailure();else hideOverlay();}));TextView head=label("Коран офлайн",20);bar.addView(head,new LinearLayout.LayoutParams(0,-2,1));p.addView(bar);ScrollView scroll=new ScrollView(this);LinearLayout text=new LinearLayout(this);text.setOrientation(LinearLayout.VERTICAL);text.setPadding(dp(4),dp(8),dp(4),dp(16));try{JSONArray a=pages.getJSONArray(page-1);for(int i=0;i<a.length();i++){TextView v=label(a.getJSONObject(i).getString("text"),30);v.setTextDirection(View.TEXT_DIRECTION_RTL);v.setGravity(Gravity.RIGHT);v.setTextIsSelectable(true);v.setPadding(0,dp(8),0,dp(8));text.addView(v,new LinearLayout.LayoutParams(-1,-2));}}catch(Exception ignored){}scroll.addView(text);p.addView(scroll,new LinearLayout.LayoutParams(-1,0,1));LinearLayout controls=new LinearLayout(this);Button next=btn("‹ Следующая",()->{page=Math.min(604,page+1);prefs.edit().putInt("page",page).apply();renderPage();});next.setEnabled(page<604);controls.addView(next);controls.addView(label(page+" / 604",17),new LinearLayout.LayoutParams(0,-2,1));Button prev=btn("Назад ›",()->{page=Math.max(1,page-1);prefs.edit().putInt("page",page).apply();renderPage();});prev.setEnabled(page>1);controls.addView(prev);p.addView(controls);TextView attribution=label("Арабский текст · Tanzil Uthmani 1.1 · Без начисления наград",11);attribution.setOnClickListener(v->external(Uri.parse("https://tanzil.net/docs/Text_License")));p.addView(attribution);}
    private void showTools(){PrayerSchedule.Event e=schedule==null?null:schedule.next(System.currentTimeMillis());String info=e==null?"Обновите время намаза в основном разделе.":schedule.location()+"\n"+e.name+" · "+e.time+"\n"+schedule.source;
        new AlertDialog.Builder(this).setTitle("Функции Android\n"+info+"\nНапоминания могут задерживаться").setItems(new String[]{"Коран офлайн · 604 страницы",prefs.getBoolean("reminders",false)?"Выключить напоминания":"Включить напоминания","Время напоминания: "+(prefs.getInt("lead",0)==5?"за 5 минут":"в момент намаза")},(d,n)->{if(n==0)showOffline();else if(n==1)toggleReminders();else new AlertDialog.Builder(this).setTitle("Когда напоминать?").setItems(new String[]{"В момент намаза","За 5 минут"},(x,i)->{prefs.edit().putInt("lead",i==0?0:5).apply();refreshReminders();}).show();}).setNegativeButton("Закрыть",null).show();}
    private void receive(JSONObject o){PrayerSchedule s=PrayerSchedule.parse(o,System.currentTimeMillis());String next=s==null?"":s.raw.toString();if(next.equals(prefs.getString("schedule","")))return;schedule=s;prefs.edit().putString("schedule",next).apply();refreshReminders();}
    private void toggleReminders(){if(prefs.getBoolean("reminders",false)){prefs.edit().putBoolean("reminders",false).apply();refreshReminders();return;}if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},NOTIFY);return;}prefs.edit().putBoolean("reminders",true).apply();refreshReminders();}
    private PendingIntent alarm(int i,Intent intent,int flags){return PendingIntent.getBroadcast(this,100+i,intent,flags|PendingIntent.FLAG_IMMUTABLE);}
    private void refreshReminders(){AlarmManager a=getSystemService(AlarmManager.class);for(int i=0;i<10;i++){PendingIntent p=alarm(i,new Intent(this,PrayerReceiver.class),PendingIntent.FLAG_NO_CREATE);if(p!=null){a.cancel(p);p.cancel();}}if(!prefs.getBoolean("reminders",false)||schedule==null)return;int n=0,lead=prefs.getInt("lead",0)==5?5:0;for(PrayerSchedule.Event e:schedule.upcoming(System.currentTimeMillis(),lead)){Intent i=new Intent(this,PrayerReceiver.class).putExtra("name",lead==5?"До намаза 5 минут":"Время намаза").putExtra("body",e.name+" · "+e.time+" · "+schedule.location()).putExtra("at",e.at);a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,e.at-lead*60000L,alarm(n++,i,PendingIntent.FLAG_UPDATE_CURRENT));}}
    @Override public void onRequestPermissionsResult(int code,String[] p,int[] grants){super.onRequestPermissionsResult(code,p,grants);if(code==GEO&&geoCallback!=null){geoCallback.invoke(geoOrigin,checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)==PackageManager.PERMISSION_GRANTED,false);geoCallback=null;geoOrigin=null;}else if(code==NOTIFY&&grants.length>0&&grants[0]==PackageManager.PERMISSION_GRANTED){prefs.edit().putBoolean("reminders",true).apply();refreshReminders();}}
    @Override public void onBackPressed(){if(offline){offline=false;if(failed)showFailure();else hideOverlay();}else if(web!=null&&web.canGoBack())web.goBack();else super.onBackPressed();}
    @Override protected void onDestroy(){if(web!=null){root.removeView(web);web.destroy();}super.onDestroy();}
}
