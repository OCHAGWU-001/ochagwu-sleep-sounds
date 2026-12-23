package com.isaac.ochagwusleepsounds;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
/** OCHAGWU Sleep Sounds — offline WebView wrapper. Author: Isaac Ochagwu Ijachi */
public class MainActivity extends Activity {
    private WebView web;
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        web.setContentDescription("OCHAGWU Sleep Sounds");
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        // Needed so the page can XHR-load its own bundled sound files
        // (file:///android_asset/sounds/*.mp3). No network access is used.
        s.setAllowFileAccessFromFileURLs(true);
        s.setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient());
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }
    @Override public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
}
