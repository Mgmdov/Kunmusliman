package com.kunmusliman.app;
import java.net.URI;
import java.util.Locale;
final class BundleRoute {
 static final String HOST="mgmdov.github.io", PREFIX="/Kunmusliman/";
 // null: remote API; empty: blocked same-host request; otherwise packaged relative path.
 static String localPath(String address,String method) {
  final URI u;try{u=URI.create(address);}catch(RuntimeException e){return "";}
  if(!HOST.equalsIgnoreCase(u.getHost())) return null;
  if(!"https".equalsIgnoreCase(u.getScheme())||u.getRawUserInfo()!=null||(u.getPort()!=-1&&u.getPort()!=443)||!("GET".equals(method)||"HEAD".equals(method)))return "";
  String raw=u.getRawPath(), path=u.getPath();
  if(raw==null||path==null)return "";
  String lower=raw.toLowerCase(Locale.ROOT);
  if(lower.contains("%2f")||lower.contains("%5c")||lower.contains("%00")||path.indexOf('\\')>=0||path.indexOf('\0')>=0)return "";
  if(path.equals("/Kunmusliman")||path.equals(PREFIX))return "index.html";
  if(!path.startsWith(PREFIX))return "";
  String rel=path.substring(PREFIX.length());
  for(String part:rel.split("/",-1)) if(part.isEmpty()||part.equals(".")||part.equals("..")||part.startsWith("_")||part.startsWith("."))return "";
  if(rel.startsWith("images/collection-illustrations/")&&!rel.startsWith("images/collection-illustrations/visible/"))return "";
  return rel;
 }
}

