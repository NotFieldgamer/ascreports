package app.ascreports.mobile;

import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.DocumentsContract;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.CookieManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.RenderProcessGoneDetail;
import android.widget.FrameLayout;
import android.widget.ProgressBar;
import android.widget.Toast;
import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Collections;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Self-contained Android host. Interface, calculation engine and ephemeris are in the APK. */
public final class MainActivity extends ComponentActivity {
    static final String ORIGIN = "https://ascreports.vercel.app";
    static final String START = ORIGIN + "/native/index.html?app=android";
    private final ExecutorService files = Executors.newSingleThreadExecutor();
    private WebView web;
    private FrameLayout root;
    private ProgressBar progress;
    private ValueCallback<Uri[]> filePicker;
    private volatile Transfer transfer;
    private volatile boolean destroyed;
    private boolean keyboardOpen;
    private GoogleSignInController googleSignIn;
    private final ActivityResultLauncher<Intent> savePicker=registerForActivityResult(
            new ActivityResultContracts.StartActivityForResult(),result->saveResult(result.getResultCode(),result.getData()));
    private final ActivityResultLauncher<Intent> importPicker=registerForActivityResult(
            new ActivityResultContracts.StartActivityForResult(),result->{
                if (filePicker!=null) {
                    filePicker.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result.getResultCode(),result.getData()));
                    filePicker=null;
                }
            });

    private static final class Transfer {
        final String id, name, mime;
        final long size;
        final File file;
        final OutputStream stream;
        final JavaScriptReplyProxy reply;
        long written;
        int sequence;
        boolean complete;
        Transfer(String id, String name, String mime, long size, File file, OutputStream stream, JavaScriptReplyProxy reply) {
            this.id=id; this.name=name; this.mime=mime; this.size=size;
            this.file=file; this.stream=stream; this.reply=reply;
        }
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        File[] abandoned=getCacheDir().listFiles((directory,name)->name.startsWith("ascreports-export-")&&name.endsWith(".tmp"));
        if (abandoned!=null) for (File file:abandoned) file.delete();
        root=new FrameLayout(this); root.setBackgroundColor(Color.rgb(247,249,253)); setContentView(root);
        web=new WebView(this); web.setId(View.generateViewId()); web.setBackgroundColor(Color.rgb(247,249,253));
        root.addView(web,new FrameLayout.LayoutParams(-1,-1));
        progress=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);
        root.addView(progress,new FrameLayout.LayoutParams(-1,dp(3)));
        configureInsets();
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            new AlertDialog.Builder(this).setTitle("Update Android System WebView")
                    .setMessage("Update Android System WebView to open Ascreports and save reports securely.")
                    .setPositiveButton("Close",(d,w)->finish()).setCancelable(false).show(); return;
        }
        configureWebView();
        getOnBackPressedDispatcher().addCallback(this,new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() { handleBack(); }
        });
        web.loadUrl(START);
    }

    @SuppressWarnings("deprecation") private void configureInsets() {
        if (Build.VERSION.SDK_INT>=30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((view,insets)->{
                Insets bars=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
                Insets ime=insets.getInsets(WindowInsets.Type.ime());
                view.setPadding(bars.left,bars.top,bars.right,Math.max(bars.bottom,ime.bottom));
                boolean open=insets.isVisible(WindowInsets.Type.ime());
                if (keyboardOpen!=open) { keyboardOpen=open; event("keyboard",open?"open":"closed"); }
                return insets;
            });
        } else {
            root.setFitsSystemWindows(true);
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
    }

    @SuppressWarnings("SetJavaScriptEnabled") private void configureWebView() {
        googleSignIn=new GoogleSignInController(this);
        WebSettings settings=web.getSettings();
        settings.setJavaScriptEnabled(true); settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false); settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW); settings.setSafeBrowsingEnabled(true);
        settings.setSupportMultipleWindows(true); settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setUserAgentString(settings.getUserAgentString()+" AscreportsNative/"+BuildConfig.VERSION_NAME);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,true); // Clerk cross-origin session only in this app's store.
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        WebViewAssetLoader assets=new WebViewAssetLoader.Builder().setDomain("ascreports.vercel.app")
                .addPathHandler("/native/",path->{
                    if (path.isEmpty()) path="index.html";
                    if (path.contains("..")||path.indexOf('\\')>=0) return blocked();
                    try {
                        InputStream stream=getAssets().open("site/"+path);
                        return new WebResourceResponse(mime(path),null,200,"OK",Collections.singletonMap("Cache-Control","no-store"),stream);
                    } catch (Exception ignored) { return blocked(); }
                }).build();
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request) {
                return assets.shouldInterceptRequest(request.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request) {
                Uri uri=request.getUrl();
                if (!request.isForMainFrame()) return false;
                if (trusted(uri)) {
                    if (!String.valueOf(uri.getPath()).startsWith("/native/")) {
                        web.loadUrl(ORIGIN+"/native/index.html"+(uri.getEncodedQuery()==null?"?app=android":"?"+uri.getEncodedQuery())+
                                (uri.getEncodedFragment()==null?"":"#"+uri.getEncodedFragment())); return true;
                    }
                    return false;
                }
                if ("https".equals(uri.getScheme())&&request.hasGesture()) openExternal(uri);
                else Toast.makeText(MainActivity.this,"Use email and password to sign in inside Ascreports.",Toast.LENGTH_LONG).show();
                return true;
            }
            @Override public void onPageFinished(WebView view,String url) { progress.setVisibility(View.GONE); CookieManager.getInstance().flush(); }
            @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail) {
                root.removeView(view); view.destroy(); web=null;
                new AlertDialog.Builder(MainActivity.this).setTitle("Reopen your workspace")
                        .setMessage("Android released this screen's memory. Reopen the workspace to continue with your saved charts.")
                        .setPositiveButton("Reopen",(d,w)->recreate()).setNegativeButton("Close",(d,w)->finish()).show();
                return true;
            }
            // SSL failures retain the platform default: cancel, never bypass verification.
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView view,int value) {
                progress.setProgress(value); progress.setVisibility(value==100?View.GONE:View.VISIBLE);
            }
            @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> callback,FileChooserParams params) {
                if (filePicker!=null) filePicker.onReceiveValue(null); filePicker=callback;
                Intent picker=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
                String[] types=params.getAcceptTypes();
                picker.setType(types.length==1&&types[0].contains("/")?types[0]:"*/*");
                if (types.length>1) picker.putExtra(Intent.EXTRA_MIME_TYPES,types);
                picker.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);
                try { importPicker.launch(picker); }
                catch (ActivityNotFoundException e) { filePicker.onReceiveValue(null); filePicker=null; }
                return true;
            }
            @Override public boolean onCreateWindow(WebView view,boolean dialog,boolean gesture,android.os.Message message) {
                Toast.makeText(MainActivity.this,"Use email and password to sign in inside Ascreports.",Toast.LENGTH_LONG).show(); return false;
            }
        });
        web.setDownloadListener((url,agent,disposition,type,length)->
                Toast.makeText(this,"Use the report's Save or Export button to save this file.",Toast.LENGTH_LONG).show());
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) WebViewCompat.addWebMessageListener(web,"AscreportsNative",Collections.singleton(ORIGIN),(view,message,source,main,reply)->{
            if (!main||!trusted(source)||message.getData()==null) return;
            String data=message.getData(); if (data.length()>190000) return;
            try {
                JSONObject value=new JSONObject(data);
                if ("theme".equals(value.optString("type"))) { nativeTheme(value.optBoolean("dark")); return; }
                if ("ready".equals(value.optString("type"))) { progress.setVisibility(View.GONE); return; }
                String id=value.optString("id");
                if (!id.matches("[a-zA-Z0-9-]{1,80}")) return;
                if ("google-sign-in".equals(value.optString("type"))) { googleSignIn.signIn(id,value.optString("webClientId"),reply); return; }
                if ("google-clear".equals(value.optString("type"))) { googleSignIn.clear(id,reply); return; }
                if ("google-cancel".equals(value.optString("type"))) { googleSignIn.cancel(id); return; }
                files.execute(()->exportMessage(value,reply));
            } catch (Exception ignored) { /* Malformed messages never expose account data. */ }
        });
    }

    private void exportMessage(JSONObject value,JavaScriptReplyProxy reply) {
        if (destroyed) return;
        String id=value.optString("id"),type=value.optString("type");
        try {
            if (!id.matches("[a-zA-Z0-9-]{1,80}")) throw new IllegalArgumentException("Invalid file identifier.");
            if ("begin".equals(type)) {
                if (transfer!=null) throw new IllegalArgumentException("Finish saving the current file first.");
                long size=value.getLong("size"); ExportPolicy.size(size);
                String mime=ExportPolicy.mimeType(value.getString("mime"));
                File file=File.createTempFile("ascreports-export-",".tmp",getCacheDir());
                transfer=new Transfer(id,ExportPolicy.fileName(value.getString("name")),mime,size,file,new FileOutputStream(file),reply);
                reply(reply,id,"ready",null); return;
            }
            Transfer current=transfer;
            if (current==null||!current.id.equals(id)) throw new IllegalArgumentException("The file is no longer being saved.");
            if ("cancel".equals(type)) { disposeTransfer(current); return; }
            if (current.complete) throw new IllegalArgumentException("This file transfer is already complete.");
            if ("chunk".equals(type)) {
                byte[] bytes=Base64.decode(value.getString("data"),Base64.NO_WRAP);
                ExportPolicy.chunk(current.written,current.size,bytes.length,value.getInt("sequence"),current.sequence);
                current.stream.write(bytes); current.written+=bytes.length; current.sequence++;
                reply(reply,id,"chunk",null); return;
            }
            if ("finish".equals(type)) {
                if (current.written!=current.size) throw new IllegalArgumentException("The file was incomplete. Please export again.");
                current.stream.close(); current.complete=true;
                runOnUiThread(()->{
                    if (destroyed) { return; }
                    Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                            .setType(current.mime).putExtra(Intent.EXTRA_TITLE,current.name);
                    try { savePicker.launch(intent); }
                    catch (ActivityNotFoundException e) {
                        reply(current.reply,current.id,"error","Android's file picker is unavailable.");
                        files.execute(()->disposeTransfer(current));
                    }
                }); return;
            }
            throw new IllegalArgumentException("Unknown file action.");
        } catch (Exception e) {
            reply(reply,id,"error",e instanceof IllegalArgumentException?e.getMessage():"The file could not be saved. Please retry.");
            if (transfer!=null&&transfer.id.equals(id)) disposeTransfer(transfer);
        }
    }

    private void saveResult(int result,Intent data) {
        Transfer current=transfer; if (current==null) return;
        Uri destination=result==RESULT_OK&&data!=null?data.getData():null;
        files.execute(()->{
            try {
                if (destination==null) { reply(current.reply,current.id,"cancelled",null); return; }
                try (InputStream source=new java.io.FileInputStream(current.file);
                     OutputStream target=getContentResolver().openOutputStream(destination,"w")) {
                    if (target==null) throw new java.io.IOException("No destination");
                    byte[] buffer=new byte[64*1024]; int count;
                    while ((count=source.read(buffer))!=-1) target.write(buffer,0,count);
                }
                reply(current.reply,current.id,"saved",null);
                runOnUiThread(()->savedFile(destination,current.name,current.mime));
            } catch (Exception e) {
                reply(current.reply,current.id,"error","The file could not be saved. Choose another folder and retry.");
                if (destination!=null) try { DocumentsContract.deleteDocument(getContentResolver(),destination); } catch (Exception ignored) {}
            } finally { disposeTransfer(current); }
        });
    }
    private void savedFile(Uri uri,String name,String mime) {
        if (destroyed) return;
        new AlertDialog.Builder(this).setTitle("File saved").setMessage(name)
                .setPositiveButton("Open",(d,w)->{
                    try { startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(uri,mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)); }
                    catch (ActivityNotFoundException e) { Toast.makeText(this,"No installed app can open this file. It is saved in the selected folder.",Toast.LENGTH_LONG).show(); }
                }).setNeutralButton("Share",(d,w)->startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND)
                        .setType(mime).putExtra(Intent.EXTRA_STREAM,uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION),"Share "+name)))
                .setNegativeButton("Done",null).show();
    }
    private void disposeTransfer(Transfer current) {
        try { current.stream.close(); } catch (Exception ignored) {}
        current.file.delete(); if (transfer==current) transfer=null;
    }
    private void reply(JavaScriptReplyProxy proxy,String id,String status,String error) {
        runOnUiThread(()->{
            if (destroyed) return;
            try {
                JSONObject value=new JSONObject().put("id",id).put("status",status);
                if (error!=null) value.put("error",error);
                if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) proxy.postMessage(value.toString());
            } catch (Exception ignored) {}
        });
    }
    private void nativeTheme(boolean dark) {
        root.setBackgroundColor(dark?Color.rgb(17,19,24):Color.rgb(247,249,253));
        if (Build.VERSION.SDK_INT>=30) {
            WindowInsetsController controller=getWindow().getInsetsController();
            if (controller!=null) controller.setSystemBarsAppearance(dark?0:
                    WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
                    WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
        }
    }
    private void event(String name,String detail) {
        if (web!=null&&!destroyed) web.evaluateJavascript("window.dispatchEvent(new CustomEvent("+JSONObject.quote("ascreports-native-"+name)+
                ",{detail:"+JSONObject.quote(detail)+"}))",null);
    }
    private void handleBack() {
        if (web==null) { moveTaskToBack(true); return; }
        web.evaluateJavascript("(()=>{const e=new Event('ascreports-native-back',{cancelable:true});return !window.dispatchEvent(e)})()",handled->{
            if (!"true".equals(handled)) { if (web.canGoBack()) web.goBack(); else moveTaskToBack(true); }
        });
    }
    @Override protected void onResume() { super.onResume(); if (web!=null) { web.onResume(); event("resume",""); } }
    @Override protected void onPause() { event("pause",""); if (web!=null) web.onPause(); CookieManager.getInstance().flush(); super.onPause(); }
    @Override protected void onDestroy() {
        destroyed=true;
        if (googleSignIn!=null) googleSignIn.close();
        if (filePicker!=null) filePicker.onReceiveValue(null);
        Transfer current=transfer; if (current!=null) files.execute(()->disposeTransfer(current));
        files.shutdown(); if (web!=null) { root.removeView(web); web.destroy(); } super.onDestroy();
    }
    private void openExternal(Uri uri) {
        try { startActivity(new Intent(Intent.ACTION_VIEW,uri)); }
        catch (ActivityNotFoundException e) { Toast.makeText(this,"No app can open this link.",Toast.LENGTH_SHORT).show(); }
    }
    private int dp(int value) { return Math.round(value*getResources().getDisplayMetrics().density); }
    static boolean trusted(Uri uri) { return "https".equals(uri.getScheme())&&"ascreports.vercel.app".equals(uri.getHost())&&(uri.getPort()==-1||uri.getPort()==443); }
    private static WebResourceResponse blocked() { return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.singletonMap("Cache-Control","no-store"),new ByteArrayInputStream(new byte[0])); }
    private static String mime(String path) {
        if (path.endsWith(".js")||path.endsWith(".mjs")) return "application/javascript";
        if (path.endsWith(".wasm")) return "application/wasm";
        if (path.endsWith(".json")||path.endsWith(".webmanifest")) return "application/json";
        if (path.endsWith(".woff2")) return "font/woff2";
        if (path.endsWith(".zip")) return "application/zip";
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".svg")) return "image/svg+xml";
        if (path.endsWith(".png")) return "image/png";
        return "application/octet-stream";
    }
}
