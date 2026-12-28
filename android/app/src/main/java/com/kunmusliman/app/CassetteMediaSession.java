package com.kunmusliman.app;

/** QA-only bridge: existing user-started WebView cassette owns the audio. */
import android.content.Context;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import org.json.JSONObject;

final class CassetteMediaSession implements AutoCloseable {
    interface Commands { void invoke(String action); }
    private final Context context;
    private final Commands commands;
    private MediaSession session;
    private boolean playing, previous, next;
    private String title="", artist="";
    private long duration=-1;

    CassetteMediaSession(Context context, Commands commands) {
        this.context=context.getApplicationContext();
        this.commands=commands;
    }
    private static String label(JSONObject o,String key) {
        String s=o.optString(key,"");
        return s.substring(0,Math.min(160,s.length()));
    }
    private void open() {
        session=new MediaSession(context,"KunMuslimanCassette");
        session.setFlags(MediaSession.FLAG_HANDLES_MEDIA_BUTTONS|MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS);
        session.setCallback(new MediaSession.Callback(){
            @Override public void onPlay(){if(session!=null&&!playing)commands.invoke("resume");}
            @Override public void onPause(){if(session!=null&&playing)commands.invoke("pause");}
            @Override public void onSkipToPrevious(){if(session!=null&&previous)commands.invoke("previous");}
            @Override public void onSkipToNext(){if(session!=null&&next)commands.invoke("next");}
            @Override public void onStop(){if(session!=null)commands.invoke("stop");}
        },new Handler(Looper.getMainLooper()));
    }
    void update(JSONObject o) {
        if(!o.optBoolean("active",false)){close();return;}
        String newTitle=label(o,"title"), newArtist=label(o,"artist");
        if(newTitle.isEmpty()||newArtist.isEmpty())return;
        long len=Math.max(0,Math.min(86400000L,o.optLong("duration",0)));
        long pos=Math.max(0,Math.min(len,o.optLong("position",0)));
        playing=o.optBoolean("playing",false);
        previous=o.optBoolean("previous",false);next=o.optBoolean("next",false);
        if(session==null)open();
        if(!newTitle.equals(title)||!newArtist.equals(artist)||duration!=len){
            title=newTitle;artist=newArtist;duration=len;
            session.setMetadata(new MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE,title)
                .putString(MediaMetadata.METADATA_KEY_ARTIST,artist)
                .putString(MediaMetadata.METADATA_KEY_ALBUM,"Священный Коран")
                .putLong(MediaMetadata.METADATA_KEY_DURATION,len).build());
        }
        long actions=PlaybackState.ACTION_PLAY|PlaybackState.ACTION_PAUSE|PlaybackState.ACTION_PLAY_PAUSE|PlaybackState.ACTION_STOP;
        if(previous)actions|=PlaybackState.ACTION_SKIP_TO_PREVIOUS;
        if(next)actions|=PlaybackState.ACTION_SKIP_TO_NEXT;
        session.setPlaybackState(new PlaybackState.Builder().setActions(actions)
            .setState(playing?PlaybackState.STATE_PLAYING:PlaybackState.STATE_PAUSED,pos,playing?1f:0f,SystemClock.elapsedRealtime()).build());
        if(!session.isActive())session.setActive(true);
    }
    @Override public void close() {
        if(session!=null){session.setCallback(null);session.setActive(false);session.release();session=null;}
        playing=false;previous=false;next=false;title="";artist="";duration=-1;
    }
}
