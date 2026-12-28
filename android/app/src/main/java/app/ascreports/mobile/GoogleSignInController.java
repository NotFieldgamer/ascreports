package app.ascreports.mobile;

import android.content.MutableContextWrapper;
import android.os.CancellationSignal;
import android.util.Base64;
import androidx.activity.ComponentActivity;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.ClearCredentialStateRequest;
import androidx.credentials.exceptions.ClearCredentialException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.NoCredentialException;
import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewFeature;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import org.json.JSONObject;
import java.nio.charset.StandardCharsets;

/** Native Google account selection. Clerk remains the sole account/session authority. */
final class GoogleSignInController {
    private final ComponentActivity activity;
    private final CredentialManager credentials;
    private CancellationSignal cancellation;
    private String activeId;
    private boolean closed;
    GoogleSignInController(ComponentActivity activity) {
        this.activity=activity; credentials=CredentialManager.create(activity);
    }
    void signIn(String id,String clientId,JavaScriptReplyProxy reply) {
        if (closed) return;
        if (!GoogleAuthPolicy.validClientId(clientId)) {
            send(reply,id,"error","GOOGLE_SETUP_REQUIRED","Google sign-in is awaiting the app owner's Google OAuth setup.",null); return;
        }
        if (cancellation!=null) {
            send(reply,id,"error","AUTH_BUSY","Finish the current Google sign-in first.",null); return;
        }
        final String nonce=GoogleAuthPolicy.nonce();
        final CancellationSignal attempt=new CancellationSignal(); cancellation=attempt; activeId=id;
        try {
            GetSignInWithGoogleOption option=new GetSignInWithGoogleOption.Builder(clientId).setNonce(nonce).build();
            GetCredentialRequest request=new GetCredentialRequest.Builder().addCredentialOption(option).build();
            credentials.getCredentialAsync(new MutableContextWrapper(activity),request,attempt,activity.getMainExecutor(),
                    new CredentialManagerCallback<GetCredentialResponse,GetCredentialException>() {
                        @Override public void onResult(GetCredentialResponse response) {
                            if (closed||cancellation!=attempt) return; cancellation=null; activeId=null;
                            try {
                                Credential credential=response.getCredential();
                                if (!(credential instanceof CustomCredential) ||
                                        !GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(credential.getType()))
                                    throw new IllegalArgumentException("Unexpected credential");
                                String token=GoogleIdTokenCredential.createFrom(credential.getData()).getIdToken();
                                String[] parts=token.split("\\.");
                                if (parts.length!=3||token.length()>20000) throw new IllegalArgumentException("Invalid credential");
                                JSONObject payload=new JSONObject(new String(Base64.decode(parts[1],Base64.URL_SAFE|Base64.NO_WRAP),StandardCharsets.UTF_8));
                                if (!nonce.equals(payload.optString("nonce"))) throw new IllegalArgumentException("Wrong request");
                                // This is NOT a local identity assertion: Clerk validates the original
                                // signed token and creates/activates its own session before cloud access.
                                send(reply,id,"google-token",null,null,token);
                            } catch (Exception error) {
                                send(reply,id,"error","GOOGLE_CREDENTIAL_INVALID","Google returned an unusable credential. Please try again.",null);
                            }
                        }
                        @Override public void onError(GetCredentialException error) {
                            if (closed||cancellation!=attempt) return; cancellation=null; activeId=null;
                            if (error instanceof GetCredentialCancellationException)
                                send(reply,id,"cancelled","AUTH_CANCELLED","Google sign-in cancelled.",null);
                            else if (error instanceof NoCredentialException)
                                send(reply,id,"error","GOOGLE_NO_CREDENTIAL","No Google account could be selected. Check your device's Google account or use email sign-in.",null);
                            else send(reply,id,"error","GOOGLE_PROVIDER_ERROR","Google sign-in could not start. Check Google Play services, the app's registered certificate and OAuth setup, then retry.",null);
                        }
                    });
        } catch (Exception error) {
            cancellation=null; activeId=null;
            send(reply,id,"error","GOOGLE_PROVIDER_ERROR","Google sign-in could not start. Check Google Play services and the app's OAuth setup.",null);
        }
    }
    void clear(String id,JavaScriptReplyProxy reply) {
        if (cancellation!=null) { cancellation.cancel(); cancellation=null; }
        activeId=null;
        try { credentials.clearCredentialStateAsync(new ClearCredentialStateRequest(),null,activity.getMainExecutor(),
                new CredentialManagerCallback<Void,ClearCredentialException>() {
                    @Override public void onResult(Void result) { send(reply,id,"google-cleared",null,null,null); }
                    @Override public void onError(ClearCredentialException error) {
                        // Clerk has already revoked the account session. Clearing this provider
                        // selection hint is best-effort and never grants a new session.
                        send(reply,id,"google-cleared",null,null,null);
                    }
                }); } catch (Exception ignored) { send(reply,id,"google-cleared",null,null,null); }
    }
    void cancel(String id) { if (id.equals(activeId)&&cancellation!=null) { cancellation.cancel(); cancellation=null; activeId=null; } }
    void close() { closed=true; if (cancellation!=null) cancellation.cancel(); cancellation=null; }
    private void send(JavaScriptReplyProxy reply,String id,String status,String code,String error,String token) {
        if (closed||activity.isFinishing()||activity.isDestroyed()) return;
        try {
            JSONObject result=new JSONObject().put("id",id).put("status",status);
            if (code!=null) result.put("code",code);
            if (error!=null) result.put("error",error);
            if (token!=null) result.put("token",token);
            if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) reply.postMessage(result.toString());
        } catch (Exception ignored) { /* Never log or persist Google credentials. */ }
    }
}
