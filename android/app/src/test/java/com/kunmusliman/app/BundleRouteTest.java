package com.kunmusliman.app;
import org.junit.Test;
import static org.junit.Assert.*;
public class BundleRouteTest {
 @Test public void exactOriginAndQuery() {
  assertEquals("index.html", BundleRoute.localPath("https://mgmdov.github.io/Kunmusliman/","GET"));
  assertEquals("index.html", BundleRoute.localPath("https://mgmdov.github.io/Kunmusliman","GET"));
  assertEquals("js/app.js", BundleRoute.localPath("https://mgmdov.github.io/Kunmusliman/js/app.js?rev=128","GET"));
  assertEquals("images/icon space.png", BundleRoute.localPath("https://mgmdov.github.io/Kunmusliman/images/icon%20space.png","GET"));
  assertEquals("sw.js", BundleRoute.localPath("https://mgmdov.github.io/Kunmusliman/sw.js","HEAD"));
 }
 @Test public void externalApisPassThrough() {
  assertNull(BundleRoute.localPath("https://firestore.googleapis.com/v1/projects/fake","GET"));
  assertNull(BundleRoute.localPath("https://mgmdov.github.io.evil.example/Kunmusliman/","GET"));
 }
 @Test public void neverEscapeOrFetchHost() {
  for(String p:new String[]{"../private.txt","%2e%2e/private.txt","foo/%2Fprivate","foo/%5cprivate","foo/%00private","foo//private","foo/./private","foo/../private","_wallet-v3/secret.json","images/collection-illustrations/private/card.png"}) assertEquals(p,"",BundleRoute.localPath("https://mgmdov.github.io/Kunmusliman/"+p,"GET"));
  assertEquals("",BundleRoute.localPath("https://mgmdov.github.io/other/","GET"));
  assertEquals("",BundleRoute.localPath("http://mgmdov.github.io/Kunmusliman/","GET"));
  assertEquals("",BundleRoute.localPath("https://mgmdov.github.io:444/Kunmusliman/","GET"));
  assertEquals("",BundleRoute.localPath("https://mgmdov.github.io/Kunmusliman/","POST"));
 }
}
