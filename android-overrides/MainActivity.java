package com.techtrooper.ttep;

import android.os.Bundle;
import android.os.Build;
import android.view.WindowManager;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AlertDialog;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

/** Fullscreen live TTEP shell. The exam server remains the source of truth. */
public class MainActivity extends BridgeActivity {
    private boolean checkingBack;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Secure the entire app, including the recent-apps preview.
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        registerPlugin(TtepPushSetup.class);
        super.onCreate(savedInstanceState);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), true);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_NEVER;
            getWindow().setAttributes(lp);
        }
        WebView.setWebContentsDebuggingEnabled(false);
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView web = getBridge().getWebView();
            web.getSettings().setAllowFileAccess(false);
            web.getSettings().setAllowFileAccessFromFileURLs(false);
            web.getSettings().setAllowUniversalAccessFromFileURLs(false);
        }
        hideSystemBars();
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() { handlePortalBack(); }
        });
    }

    private void hideSystemBars() {
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        controller.hide(WindowInsetsCompat.Type.systemBars());
    }

    @Override protected void onResume() {
        super.onResume();
        hideSystemBars();
    }

    @Override public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    private void handlePortalBack() {
        if (checkingBack || getBridge() == null) return;
        WebView web = getBridge().getWebView();
        if (web == null) return;
        checkingBack = true;
        // Prevent accidental navigation away from an active exam, not ordinary dashboard navigation.
        // This DOM signal is only a UI safeguard; authorization and grading are on Firebase.
        web.evaluateJavascript("Boolean(document.querySelector('.secure-exam'))", result -> {
            checkingBack = false;
            if (isFinishing() || isDestroyed()) return;
            if ("true".equals(result)) {
                Toast.makeText(this, "Please submit your examination using the exam page.", Toast.LENGTH_SHORT).show();
            } else if (web.canGoBack()) {
                web.goBack();
            } else {
                new AlertDialog.Builder(this).setTitle("Exit TTEP?")
                    .setMessage("Do you want to close the examination portal?")
                    .setNegativeButton("Cancel", (d, w) -> hideSystemBars())
                    .setPositiveButton("Exit", (d, w) -> finish()).show();
            }
        });
    }
}
