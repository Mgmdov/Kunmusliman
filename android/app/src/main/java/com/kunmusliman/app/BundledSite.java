package com.kunmusliman.app;
import android.content.res.AssetManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.MimeTypeMap;
import java.io.ByteArrayInputStream;
import java.io.FilterInputStream;
import java.io.InputStream;
import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
final class BundledSite {
 private final AssetManager assets;
 BundledSite(AssetManager assets){this.assets=assets;}
 static String mime(String path){
  int dot=path.lastIndexOf('.');String ext=dot<0?"":path.substring(dot+1).toLowerCase(Locale.ROOT);
  switch(ext){case "mjs":case "js":return "text/javascript";case "json":case "geojson":return "application/json";case "wasm":return "application/wasm";case "woff2":return "font/woff2";case "woff":return "font/woff";case "ttf":return "font/ttf";case "svg":return "image/svg+xml";case "webp":return "image/webp";case "m4a":return "audio/mp4";case "glb":return "model/gltf-binary";case "gltf":return "model/gltf+json";case "gz":return "application/gzip";case "riv":return "application/octet-stream";default:String m=MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);return m==null?"application/octet-stream":m;}
 }
 private static Map<String,String> headers(){Map<String,String> h=new LinkedHashMap<>();h.put("Cache-Control","no-store");h.put("X-Content-Type-Options","nosniff");return h;}
 private static WebResourceResponse error(int code,String reason){return new WebResourceResponse("text/plain","utf-8",code,reason,headers(),new ByteArrayInputStream(new byte[0]));}
 private static InputStream limited(InputStream in,long length){return new FilterInputStream(in){long left=length;@Override public int read()throws IOException{if(left<=0)return -1;int n=super.read();if(n>=0)left--;return n;}@Override public int read(byte[] b,int off,int len)throws IOException{if(len==0)return 0;if(left<=0)return -1;int n=super.read(b,off,(int)Math.min(left,len));if(n>0)left-=n;return n;}@Override public long skip(long n)throws IOException{long done=super.skip(Math.min(left,n));left-=done;return done;}};}
 WebResourceResponse intercept(WebResourceRequest request){
  String rel=BundleRoute.localPath(request.getUrl().toString(),request.getMethod());
  if(rel==null)return null;if(rel.isEmpty())return error(404,"Not Found");
  InputStream in=null;
  try{
   in=assets.open("site/"+(rel.endsWith(".gz")?rel+".bin":rel),AssetManager.ACCESS_STREAMING);
   String m=mime(rel),encoding=m.startsWith("text/")||m.equals("application/json")||m.equals("image/svg+xml")?"utf-8":null;
   long total=in.available(); Map<String,String> h=headers();h.put("Accept-Ranges","bytes");
   String range=null;for(Map.Entry<String,String> kv:request.getRequestHeaders().entrySet())if("Range".equalsIgnoreCase(kv.getKey()))range=kv.getValue();
   if(range!=null&&"GET".equals(request.getMethod())){
    Matcher match=Pattern.compile("bytes=(\\d*)-(\\d*)").matcher(range);
    if(!match.matches()||total<=0){in.close();return error(416,"Range Not Satisfiable");}
    long start,end;if(match.group(1).isEmpty()){long suffix=Long.parseLong(match.group(2));start=Math.max(0,total-suffix);end=total-1;}else{start=Long.parseLong(match.group(1));end=match.group(2).isEmpty()?total-1:Math.min(total-1,Long.parseLong(match.group(2)));}
    if(start<0||start>=total||end<start){in.close();return error(416,"Range Not Satisfiable");}
    long remaining=start;while(remaining>0){long n=in.skip(remaining);if(n<=0)throw new IOException("Unable to seek asset");remaining-=n;}
    long len=end-start+1;h.put("Content-Range","bytes "+start+"-"+end+"/"+total);h.put("Content-Length",Long.toString(len));
    return new WebResourceResponse(m,encoding,206,"Partial Content",h,limited(in,len));
   }
   h.put("Content-Length",Long.toString(total));if("HEAD".equals(request.getMethod())){in.close();in=new ByteArrayInputStream(new byte[0]);}
   return new WebResourceResponse(m,encoding,200,"OK",h,in);
  }catch(Exception e){if(in!=null)try{in.close();}catch(IOException ignored){}return error(404,"Not Found");}
 }
}

