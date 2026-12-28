package com.kunmusliman.app;

import android.app.Activity;
import android.net.Uri;
import android.os.CancellationSignal;
import android.webkit.WebView;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.webkit.JavaScriptReplyProxy;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import org.json.JSONObject;
import java.util.concurrent.atomic.AtomicBoolean;

/** Credential Manager's native Google sheet; the existing Firebase JS SDK is the sole session authority. */
final class GoogleSignIn {
    private static final String WEB_CLIENT_ID = "527056085452-645b57rf044a6eia5pdc0istc0il7evl.apps.googleusercontent.com";
    private static final AtomicBoolean pending = new AtomicBoolean(false);
    private static boolean entry(WebView web) {
        if (web == null || web.getUrl() == null) return false;
        Uri u = Uri.parse(web.getUrl());
        return MainActivity.own(u) && ("/Kunmusliman/".equals(u.getPath()) || "/Kunmusliman/index.html".equals(u.getPath()));
    }
    private static void reply(WebView web, JavaScriptReplyProxy proxy, String id, String token, String error) {
        try {
            if (!entry(web)) return;
            JSONObject response = new JSONObject().put("kind", "google-result").put("requestId", id);
            if (token != null && !token.isEmpty() && token.length() <= 16000) response.put("idToken", token);
            else response.put("error", error == null ? "auth/network-request-failed" : error);
            proxy.postMessage(response.toString());
        } catch (Exception ignored) { /* Navigation destroyed the original reply channel. */ }
    }
    static void request(Activity activity, WebView web, JavaScriptReplyProxy proxy, String requestId) {
        if (!entry(web) || requestId == null || !requestId.matches("[a-f0-9]{32}")) return;
        if (!pending.compareAndSet(false,true)) { reply(web,proxy,requestId,null,"auth/network-request-failed"); return; }
        CancellationSignal cancel = new CancellationSignal();
        try {
            CredentialManager manager = CredentialManager.create(activity);
            GetSignInWithGoogleOption option = new GetSignInWithGoogleOption.Builder(WEB_CLIENT_ID).build();
            GetCredentialRequest request = new GetCredentialRequest.Builder().addCredentialOption(option).build();
            manager.getCredentialAsync(activity, request, cancel, activity.getMainExecutor(), new CredentialManagerCallback<GetCredentialResponse,GetCredentialException>() {
                @Override public void onResult(GetCredentialResponse result) {
                    pending.set(false);
                    String token = null;
                    try {
                        Credential credential = result.getCredential();
                        if (credential instanceof CustomCredential && GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(credential.getType())) {
                            token = GoogleIdTokenCredential.createFrom(credential.getData()).getIdToken();
                        }
                    } catch (Exception ignored) { /* Do not log identity tokens or account details. */ }
                    reply(web,proxy,requestId,token,null);
                }
                @Override public void onError(GetCredentialException error) {
                    pending.set(false);
                    reply(web,proxy,requestId,null,error instanceof GetCredentialCancellationException ? "auth/popup-closed-by-user" : "auth/network-request-failed");
                }
            });
        } catch (Exception e) {
            pending.set(false);
            reply(web,proxy,requestId,null,"auth/network-request-failed");
        }
    }
}
