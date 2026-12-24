package ch.fadenlicht.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/**
 * Zeigt das Spiel im Vollbild. Die Dateien liegen in der App (assets) und werden unter einer
 * festen, erfundenen Adresse ausgeliefert, weil Browser Skript-Module nicht direkt aus Dateien laden.
 * Es wird nichts aus dem Internet geholt.
 */
public class MainActivity extends Activity {
    private static final String HOST = "fadenlicht.app.lokal";
    private static final String START = "https://" + HOST + "/index.html";
    private WebView web;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(0x1a, 0x17, 0x47));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);           // Bestleistung (localStorage)
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);                     // Systemschriftgrösse verschiebt sonst die Anzeige
        s.setUserAgentString(s.getUserAgentString() + " FadenlichtApp");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (!HOST.equals(u.getHost())) return leer(404);
                String pfad = u.getPath() == null ? "" : u.getPath().replaceFirst("^/+", "");
                if (pfad.isEmpty()) pfad = "index.html";
                if (pfad.contains("..")) return leer(404);
                try {
                    WebResourceResponse r = new WebResourceResponse(art(pfad), null, getAssets().open(pfad));
                    Map<String, String> kopf = new HashMap<>();
                    kopf.put("Cache-Control", "no-store");
                    r.setResponseHeaders(kopf);
                    return r;
                } catch (IOException e) {
                    return leer(404);
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !HOST.equals(request.getUrl().getHost()); // nichts ausserhalb der App öffnen
            }
        });
        setContentView(web);
        hideSystemBars();
        web.loadUrl(START);
    }

    private static WebResourceResponse leer(int status) {
        WebResourceResponse r = new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
        r.setStatusCodeAndReasonPhrase(status, "Nicht gefunden");
        return r;
    }

    private static String art(String pfad) {
        if (pfad.endsWith(".html")) return "text/html";
        if (pfad.endsWith(".js")) return "text/javascript";
        if (pfad.endsWith(".css")) return "text/css";
        if (pfad.endsWith(".json")) return "application/json";
        if (pfad.endsWith(".svg")) return "image/svg+xml";
        if (pfad.endsWith(".png")) return "image/png";
        if (pfad.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    private void hideSystemBars() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    @Override
    protected void onPause() {
        // Spiel anhalten und Ton stoppen, wenn die App in den Hintergrund geht.
        web.evaluateJavascript("try{window.__fadenlicht.hintergrund();}catch(e){}", null);
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        // Zurück: im laufenden Spiel zuerst pausieren, erst dann die App verlassen.
        web.evaluateJavascript(
            "(function(){try{return window.__fadenlicht.zurueck();}catch(e){return 'exit';}})()",
            v -> { if (v == null || !v.contains("stay")) finish(); });
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
