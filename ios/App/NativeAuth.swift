import Foundation
import UIKit
import WebKit
import AuthenticationServices
import CryptoKit
import Security
import GoogleSignIn

// Public OAuth IDs are configured only after the owner creates approved native
// clients in the existing Firebase/Google project. No token, private key or
// client secret belongs in this file or Info.plist.
@MainActor final class NativeAuth: NSObject, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    enum Failure: Error, Equatable { case notConfigured, unavailable, invalidCredential, browserChanged, firebaseRejected }
    private var appleNonce: String?
    private var appleCompletion: ((Result<(String,String),Error>) -> Void)?
    private var appleController: ASAuthorizationController?
    static var googleConfigured: Bool {
        let p = Bundle.main.infoDictionary ?? [:]
        guard let id = p["GIDClientID"] as? String, id.hasSuffix(".apps.googleusercontent.com"),
              let server = p["GIDServerClientID"] as? String, server.hasSuffix(".apps.googleusercontent.com"),
              let urls = p["CFBundleURLTypes"] as? [[String:Any]] else { return false }
        let scheme = id.split(separator: ".").reversed().joined(separator: ".")
        return urls.contains { ($0["CFBundleURLSchemes"] as? [String])?.contains(scheme) == true }
    }
    static var appleConfigured: Bool { Bundle.main.object(forInfoDictionaryKey:"KunAppleAuthEnabled") as? Bool == true }
    static var top: UIViewController? {
        let window = UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.keyWindow }.first
        var vc = window?.rootViewController
        while let presented = vc?.presentedViewController { vc = presented }
        return vc
    }
    func google(web: WKWebView) async throws {
        guard Self.googleConfigured else { throw Failure.notConfigured }
        guard let presenting = Self.top else { throw Failure.unavailable }
        let result = try await GIDSignIn.sharedInstance.signIn(withPresenting: presenting)
        guard let id = result.user.idToken?.tokenString, !id.isEmpty else { throw Failure.invalidCredential }
        try await exchange(web:web,provider:"google",token:id,nonce:"",access:result.user.accessToken.tokenString)
    }
    func apple(web: WKWebView) async throws {
        guard Self.appleConfigured else { throw Failure.notConfigured }
        let pair: (String,String) = try await withCheckedThrowingContinuation { continuation in
            do {
                var bytes = [UInt8](repeating: 0, count:32)
                guard SecRandomCopyBytes(kSecRandomDefault,bytes.count,&bytes)==errSecSuccess else { throw Failure.unavailable }
                let nonce = bytes.map { String(format:"%02x",$0) }.joined()
                let digest = SHA256.hash(data:Data(nonce.utf8)).map { String(format:"%02x",$0) }.joined()
                let req = ASAuthorizationAppleIDProvider().createRequest();req.requestedScopes=[.email,.fullName];req.nonce=digest
                self.appleNonce=nonce;self.appleCompletion={ continuation.resume(with:$0) }
                let controller=ASAuthorizationController(authorizationRequests:[req]);self.appleController=controller;controller.delegate=self;controller.presentationContextProvider=self;controller.performRequests()
            } catch { continuation.resume(throwing:error) }
        }
        try await exchange(web:web,provider:"apple",token:pair.0,nonce:pair.1,access:"")
    }
    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor { Self.top?.view.window ?? ASPresentationAnchor() }
    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        guard let callback=appleCompletion else {return};let nonce=appleNonce;appleCompletion=nil;appleNonce=nil;appleController=nil
        guard let n=nonce,let credential=authorization.credential as? ASAuthorizationAppleIDCredential,let data=credential.identityToken,let token=String(data:data,encoding:.utf8),!token.isEmpty else {callback(.failure(Failure.invalidCredential));return}
        callback(.success((token,n)))
    }
    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) { let callback=appleCompletion;appleCompletion=nil;appleNonce=nil;appleController=nil;callback?(.failure(error)) }
    private func exchange(web:WKWebView,provider:String,token:String,nonce:String,access:String) async throws {
        guard let url=web.url,url.scheme=="https",url.host=="mgmdov.github.io",url.path.hasPrefix("/Kunmusliman/") else {throw Failure.browserChanged}
        // Arguments are encoded by WebKit, never interpolated into script or logs.
        let body = """
        if(location.origin!=='https://mgmdov.github.io'||!location.pathname.startsWith('/Kunmusliman/')||window!==window.top||typeof auth==='undefined'||typeof firebase==='undefined'||typeof loadUserData!=='function')return false;
        if(typeof googleEntryPending!=='undefined'&&googleEntryPending)return false;
        if(window.kunDeletingAccount)return false;
        try {
          if(typeof googleEntryPending!=='undefined')googleEntryPending=true;
          const credential=provider==='google'?firebase.auth.GoogleAuthProvider.credential(token,access||null):new firebase.auth.OAuthProvider('apple.com').credential({idToken:token,rawNonce:nonce});
          const result=await auth.signInWithCredential(credential);
          if(!result.user||result.user.isAnonymous)return false;
          currentUser=result.user;selectProfile(currentUser);await loadUserData({requireServer:true});
          if(auth.currentUser?.uid!==result.user.uid||currentUser?.uid!==result.user.uid)return false;
          localStorage.setItem(ENTRY_CHOICE_KEY,provider);closeAuthModal();signalEntryReady();return true;
        }catch(e){return false;}finally{if(typeof googleEntryPending!=='undefined')googleEntryPending=false;}
        """
        let ok=try await web.callAsyncJavaScript(body,arguments:["provider":provider,"token":token,"nonce":nonce,"access":access],in:nil,contentWorld:.page)
        guard ok as? Bool == true else {throw Failure.firebaseRejected}
    }
}
