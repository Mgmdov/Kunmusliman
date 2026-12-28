package com.kunmusliman.app;

import android.content.Context;
import android.graphics.*;
import android.graphics.drawable.Drawable;
import android.text.TextPaint;
import android.text.TextUtils;
import java.io.InputStream;
import java.util.List;
import java.util.Locale;
import java.util.ArrayList;

/** Widget artwork in dp. Hit areas and the Android Chronometer are added above the same drawing. */
final class TileArt {
    static final Typeface BOLD=Typeface.create("sans-serif",Typeface.BOLD);
    static final Typeface MEDIUM=Typeface.create("sans-serif-medium",Typeface.NORMAL);
    static final Typeface BOOK=Typeface.create("serif",Typeface.BOLD);
    final Context ctx;
    final Bitmap bitmap;
    final Canvas g;
    final TextPaint p=new TextPaint(Paint.ANTI_ALIAS_FLAG|Paint.FILTER_BITMAP_FLAG);
    final int paper,ink,muted,track,soft;
    final boolean dark,locked,preview;
    final float w,h,left,top;
    final long now;
    String label="";
    final PointF[] targets={null,null,null};
    float tx=-1,ty,ts;long until;
    TileArt(Context ctx,int fullW,int fullH,boolean dark,int form,boolean locked,long now,boolean preview,int budget){
        this.ctx=ctx;this.dark=dark;this.locked=locked;this.preview=preview;this.now=now;
        paper=dark?0xff111113:0xffffffff;ink=dark?0xfff8f8fb:0xff171719;
        muted=dark?0xffb1b1ba:0xff66666e;track=dark?0xff36363b:0xffe6e6eb;soft=dark?0xff242427:0xfff1f1f4;
        float scale=Math.min(2.75f,(float)Math.sqrt(budget/(double)(fullW*fullH)));
        bitmap=Bitmap.createBitmap(Math.max(1,Math.round(fullW*scale)),Math.max(1,Math.round(fullH*scale)),Bitmap.Config.ARGB_8888);
        g=new Canvas(bitmap);g.scale(scale,scale);
        float side=Math.min(fullW,fullH);
        w=form==2&&side>=105?side:fullW;
        h=form==2&&side>=105?side:form==1?Math.min(fullH,Math.max(60,Math.min(96,fullW*.235f))):fullH;
        left=(fullW-w)/2f;top=(fullH-h)/2f;g.translate(left,top);
        float r=Math.min(26,h*.32f);
        Path path=new Path();path.addRoundRect(0,0,w,h,r,r,Path.Direction.CW);
        g.clipPath(path);g.drawColor(paper);
    }
    void fill(int c){p.setStyle(Paint.Style.FILL);p.setColor(c);p.setShader(null);}
    void line(float x,float y,float a,float b,float size,int c){
        fill(c);p.setStrokeCap(Paint.Cap.ROUND);p.setStrokeWidth(size);g.drawLine(x,y,a,b,p);
    }
    void circle(float x,float y,float r,int c){fill(c);g.drawCircle(x,y,r,p);}
    void rect(float l,float t,float r,float b,float rad,int c){fill(c);g.drawRoundRect(l,t,r,b,rad,rad,p);}
    float text(String value,float x,float mid,float size,float width,int color,Typeface font,boolean center){
        if(width<4)return 0;
        fill(color);p.setTypeface(font);p.setTextAlign(center?Paint.Align.CENTER:Paint.Align.LEFT);
        p.setTextSize(size);float measured=p.measureText(value);
        if(measured>width)p.setTextSize(Math.max(size*.73f,size*width/measured));
        String title=TextUtils.ellipsize(value,p,width,TextUtils.TruncateAt.END).toString();
        g.drawText(title,x,mid-(p.ascent()+p.descent())*.5f,p);return p.measureText(title);
    }
    void edit(float x,float y){
        if(locked)return;
        for(int i=-1;i<=1;i++)circle(x+i*5,y,1.55f,muted);
        targets[0]=new PointF(left+x,top+y);
    }
    void plus(int n,float x,float y,float r){
        if(locked)return;
        circle(x,y,r,ink);line(x-r*.39f,y,x+r*.39f,y,2.1f,paper);line(x,y-r*.39f,x,y+r*.39f,2.1f,paper);
        targets[1+n]=new PointF(left+x,top+y);
    }
    void timer(float x,float y,float size,long epoch){
        if(epoch<=now)return;
        float width=text("через",x,y,size,35,muted,MEDIUM,false);
        tx=x+width+4+left;ty=top+y;ts=size;until=epoch;
        if(preview){
            long seconds=(epoch-now)/1000;
            String value=seconds>=3600?String.format(Locale.ROOT,"%d:%02d:%02d",seconds/3600,seconds/60%60,seconds%60):
                    String.format(Locale.ROOT,"%02d:%02d",seconds/60%60,seconds%60);
            text(value,tx-left,y,size,Math.min(72,w-(tx-left)-3),muted,MEDIUM,false);
        }
    }
    void icon(int n,float x,float y,float size,int color){
        if(n==1){
            Drawable d=ctx.getDrawable(R.drawable.kw_rose).mutate();
            d.setTint(color);g.save();g.translate(x-size*.6f,y-size*.47f);
            d.setBounds(0,0,Math.round(size*1.27f),Math.round(size*.94f));d.draw(g);g.restore();return;
        }
        for(int i=0;i<14;i++){
            double a=2*Math.PI*i/14;circle(x+(float)Math.cos(a)*size*.32f,y+(float)Math.sin(a)*size*.32f-size*.04f,size*.055f,color);
        }
        line(x+size*.22f,y+size*.2f,x+size*.4f,y+size*.43f,size*.06f,color);
        line(x+size*.3f,y+size*.32f,x+size*.32f,y+size*.48f,size*.05f,color);
    }
    void moon(float x,float y,float r){circle(x,y,r,ink);circle(x+r*.36f,y-r*.34f,r*.89f,paper);}
    void mosque(float right,float floor,float scale){
        g.save();g.translate(right-122*scale,floor-80*scale);g.scale(scale,scale);
        // Domes and minarets are vector shapes, sized for the actual host rectangle.
        int far=dark?0xff242429:0xfff0f0f4,mid=dark?0xff424249:0xffd5d5dc,near=dark?0xff70707a:0xffa0a0aa;
        moon(45,18,8);circle(28,26,1,near);circle(63,12,1,near);circle(77,19,1,near);
        for(int i=0;i<5;i++){float x=24+i*24;circle(x,73-i%2*4,15,far);rect(x-15,74-i%2*4,x+15,86,0,far);}
        for(int i=0;i<2;i++){
            float x=i==0?31:105,base=i==0?37:16;
            rect(x-2.8f,base+12,x+2.8f,81,1,near);
            Path t=new Path();t.moveTo(x,base-2);t.lineTo(x-3.5f,base+13);t.lineTo(x+3.5f,base+13);t.close();g.drawPath(t,p);
            rect(x-5,base+18,x+5,base+20,1,near);rect(x-4,base+25,x+4,base+27,1,near);
        }
        for(int i=0;i<3;i++){
            float x=i==0?45:i==1?91:68,rr=i==2?21:13,y=i==2?58:69;
            int color=i==2?near:mid;
            fill(color);Path dome=new Path();dome.moveTo(x-rr,y);dome.cubicTo(x-rr,y-rr*.82f,x-3,y-rr*.84f,x,y-rr*1.25f);
            dome.cubicTo(x+3,y-rr*.84f,x+rr,y-rr*.82f,x+rr,y);dome.close();g.drawPath(dome,p);
            line(x,y-rr*1.25f,x,y-rr*1.25f-6,1.45f,color);
            rect(x-rr,y+1,x+rr,82,1,color);
            if(i==2){for(int j=-2;j<=2;j++)rect(x+j*8-2.3f,y+6,x+j*8+2.3f,83,3,paper);}
        }
        g.restore();
    }
    void prayer(PrayerSchedule s){
        PrayerSchedule.Event e=s==null?null:s.next(now);
        if(e==null){empty("Время намазов","Выберите город");return;}
        boolean tomorrow=!e.day.equals(s.localDate(now));
        String name=e.name+(tomorrow?" · завтра":"");
        label=s.location()+", "+name+", "+e.time;
        boolean wide=w>=229&&w>h*1.25f;
        boolean table=w>=244&&h>=124;
        boolean slim=h<101;
        if(slim&&wide){
            float f=Math.min(1.13f,Math.min(w/307,h/64));
            float a=16*f;
            if(w>310){moon(25*f,h*.5f,11*f);a=47*f;}
            text(name,a,h*.35f,16*f,w*.5f-a-4,ink,BOLD,false);
            text(s.location(),a,h*.68f,11.8f*f,w*.5f-a-4,muted,MEDIUM,false);
            float at=w*.51f;
            text(e.time,at,h*.34f,23*f,w-at-34,ink,BOLD,false);
            if(w-at>110&&h>=53)timer(at,h*.71f,11.5f*f,e.at);
            edit(w-19,h*.5f);
            return;
        }
        if(slim){
            text(name,11,h*.31f,13,w-42,muted,MEDIUM,false);text(e.time,11,h*.69f,22,w-15,ink,BOLD,false);edit(w-17,17);
            return;
        }
        float pad=Math.min(19,w*.091f);
        float main=table?h-Math.min(63,h*.34f):h;
        float f=Math.min(1.3f,Math.min(main/111f,w/118));
        if(w>=210&&main<215){
            float sc=Math.min((w*.49f)/122,(main-8)/80);
            g.save();g.clipRect(0,0,w,main);mosque(w-11,main-3,sc);g.restore();
        }
        text(s.location(),pad,main*.17f,12*Math.min(1.25f,f),w-(w>=210?Math.max(65,w*.36f):35)-pad,muted,MEDIUM,false);
        text(name,pad,main*.39f,16*f,w*(w>=210?.58f:.91f)-pad,ink,MEDIUM,false);
        text(e.time,pad,main*.64f,31*f,w*(w>=210?.57f:1)-pad*1.4f,ink,BOLD,false);
        timer(pad,main*.875f,Math.min(13,Math.min((w-2*pad)/7.75f,11.8f*f)),e.at);
        if(table){
            float area=h-main,cell=(w-14)/5;
            line(pad,main,w-pad,main,.8f,track);
            List<PrayerSchedule.Event> events=s.onDay(e);
            for(int i=0;i<events.size();i++){
                PrayerSchedule.Event row=events.get(i);float x=7+(i+.5f)*cell;
                boolean active=row.at==e.at;
                if(active)rect(x-cell*.47f,main+4,x+cell*.47f,h-5,12,ink);
                text(row.name,x,main+area*.34f,Math.min(12,area*.218f),cell-4,active?paper:muted,MEDIUM,true);
                text(row.time,x,main+area*.66f,Math.min(15,area*.274f),cell-4,active?paper:ink,BOLD,true);
            }
        }
        edit(w-21,19);
    }
    void empty(String title,String message){
        label=title+". "+message;float pad=Math.min(15,w*.08f);
        text(title,pad,h*.34f,Math.min(17,h*.235f),w-2*pad-22,ink,BOLD,false);
        text(message,pad,h*.66f,Math.min(13,h*.191f),w-2*pad,muted,MEDIUM,false);edit(w-18,Math.min(18,h/2));
    }
    void art(String id,float x,float y,float width,float height,float r){
        g.save();Path shape=new Path();shape.addRoundRect(x,y,x+width,y+height,r,r,Path.Direction.CW);g.clipPath(shape);
        rect(x,y,x+width,y+height,r,track);
        try(InputStream in=ctx.getAssets().open("site/images/collection-illustrations/visible/"+id+".webp")){
            Bitmap img=BitmapFactory.decodeStream(in);float f=Math.max(width/img.getWidth(),height/img.getHeight());
            float a=img.getWidth()*f,b=img.getHeight()*f;
            float dx=x+(width-a)/2,dy=y+(height-b)/2;
            fill(ink);g.drawBitmap(img,null,new RectF(dx,dy,dx+a,dy+b),p);
            img.recycle();
        }catch(Exception ignored){}
        g.restore();
    }
    void collection(WidgetStorage.Profile profile){
        if(profile==null||profile.cards.isEmpty()){empty("Моя коллекция","Выберите карты");return;}
        List<WidgetStorage.Card> cards=profile.cards;
        int n=Math.min(cards.size(),w>=242?3:w>=188?2:1);
        label="Коллекция";for(int i=0;i<n;i++)label+=", "+cards.get(i).name;
        if(h<98){
            float side=Math.min(h-15,Math.min(54,w*.22f)),x=9;
            if(w<130)n=1;
            for(int i=0;i<n;i++){art(cards.get(i).id,x,(h-side)/2,side*.8f,side,8);x+=side*.8f+4;}
            x+=6;
            text("Коллекция",x,h*.33f,11,w-x-32,muted,MEDIUM,false);text(cards.get(0).name,x,h*.64f,15,w-x-30,ink,BOOK,false);
            edit(w-17,h/2);return;
        }
        float pad=Math.min(12,w*.056f),gap=6;
        float start=Math.min(38,h*.25f),width=(w-2*pad-gap*(n-1))/n,height=h-start-pad;
        text(n==1?"Коллекция":"Моя коллекция",pad+3,start*.51f,Math.min(16,start*.46f),w-pad-38,ink,BOLD,false);
        edit(w-20,start*.5f);
        for(int i=0;i<n;i++){
            WidgetStorage.Card c=cards.get(i);
            float x=pad+i*(width+gap);
            float r=Math.min(16,width*.16f);
            art(c.id,x,start,width,height,r);
            fill(0xff000000);p.setShader(new LinearGradient(0,start+height*.39f,0,start+height,0x00000000,0xd2000000,Shader.TileMode.CLAMP));
            g.drawRoundRect(x,start,x+width,start+height,r,r,p);
            text(c.name,x+width/2,start+height-Math.min(18,height*.2f),Math.min(15,width*.138f),width-10,Color.WHITE,BOOK,true);
        }
    }
    void progress(float l,float r,float y,float value){
        if(r<=l)return;
        rect(l,y-2,r,y+2,2,track);
        if(value>0)rect(l,y-2,l+(r-l)*value,y+2,2,ink);
    }
    void counter(int n,WidgetStorage.Profile profile,WidgetStorage store,float x,float y,float width,float height,boolean pair,boolean widePair){
        String name=n==0?"Зикр":"Салават";
        int value=profile.count(n,store),goal=profile.goal(n);
        String score=value+" / "+goal;
        label+=(label.isEmpty()?"":", ")+name+" "+score;
        float done=Math.min(1f,(float)value/goal);
        float f=Math.min(Math.min(width/145,height/141),1.75f);
        boolean cube=!pair&&height>=106&&width<height*1.52;
        if(cube){
            float pad=width*.09f;
            text(name,pad,height*.155f,Math.min(20,16*f),width-pad-36,ink,BOLD,false);
            float cx=width*.5f,cy=height*.454f,r=Math.min(height*.183f,width*.23f);
            fill(track);p.setStrokeWidth(4*f);p.setStyle(Paint.Style.STROKE);p.setStrokeCap(Paint.Cap.ROUND);
            g.drawCircle(cx,cy,r,p);p.setColor(ink);g.drawArc(cx-r,cy-r,cx+r,cy+r,-90,360*done,false,p);
            icon(n,cx,cy,r*1.48f,ink);
            float rad=Math.min(height*.124f,20);
            text(score,pad,height*.818f,Math.min(22,18*f),width-2*pad-(locked?0:rad*2+4),ink,BOLD,false);
            plus(n,width-pad-rad,height*.817f,rad);
            return;
        }
        float pad=Math.min(16,width*.068f);
        float mid=y+height*.5f;
        boolean narrow=width<173;
        boolean motif=width>=210;
        float a=x+pad;
        float rad=Math.max(11,Math.min(20,Math.min(height*.267f,width*.112f)));
        float end=x+width-pad;
        if(motif){
            float s=Math.min(63,Math.min(height*.75f,width*.19f));
            circle(a+s*.5f,mid,s*.49f,soft);icon(n,a+s*.5f,mid,s*.72f,ink);a+=s+10;
        }
        float title=Math.min(16,Math.min(width*.092f,height*.208f));
        float font=Math.min(26,Math.min(width*.13f,height*.31f));
        float offset=pair||locked?0:27;
        float avail=end-a-(locked?0:rad*2+7)-offset;
        if(!pair&&width<114)avail+=offset;
        boolean showTrack=height>=53&&width>=110;
        text(name,a,mid-font*.59f-(showTrack?3:0),title,avail,muted,MEDIUM,false);
        text(score,a,mid+title*.64f-(showTrack?3:0),font,avail,ink,BOLD,false);
        if(showTrack)progress(a,a+avail,mid+Math.min(height*.331f,30),done);
        if(!pair&&width<114)offset=0;
        plus(n,end-rad-offset,mid,rad);
    }
    void counts(int type,WidgetStorage.Profile profile,WidgetStorage store){
        if(profile==null){empty(type==4?"Зикр и салават":type==2?"Зикр":"Салават","Откройте приложение");return;}
        if(type==4&&h<96&&w<245){
            // A one-cell strip cannot host two safe tap targets. Offer counts and a link.
            for(int n=0;n<2;n++){
                int count=profile.count(n,store);String title=n==0?"Зикр":"Салават";
                String v=title+"  "+count+" / "+profile.goal(n);
                label+=(n==0?"":", ")+v;
                text(v,10,h*(n==0?.30f:.70f),Math.min(14,h*.24f),w-41,ink,MEDIUM,false);
            }
            edit(w-16,h*.5f);return;
        }
        if(type==4){
            boolean across=w>=245&&w>h*1.53f;
            if(across){
                float half=(w-(locked?0:24))/2;
                line(half,12,half,h-12,.8f,track);
                for(int n=0;n<2;n++)counter(n,profile,store,n*half,0,half,h,true,true);
                edit(w-16,h/2);
            }else{
                float start=h>=110&&!locked?20:0;float half=(h-start)*.5f;
                line(11,start+half,w-11,start+half,.8f,track);
                for(int n=0;n<2;n++)counter(n,profile,store,0,start+n*half,w,half,true,false);
                if(start>0)edit(w-19,13);
            }
        }else{
            boolean cube=h>=106&&w<h*1.52;
            counter(type-2,profile,store,0,0,w,h,false,false);
            if(cube||w>=114)edit(w-18,cube?19:h/2);
        }
    }
    TileArt draw(int type,PrayerSchedule table,WidgetStorage.Profile profile,WidgetStorage store){
        if(type==0)prayer(table);
        else if(type==1)collection(profile);
        else counts(type,profile,store);
        return this;
    }
}
