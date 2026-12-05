import fs from 'node:fs';
import path from 'node:path';

const androidRoot = path.resolve(process.cwd(), 'android');
if (!fs.existsSync(androidRoot)) {
  console.error('❌ android/ folder not found. Run `npx cap add android` first.');
  process.exit(1);
}

const appDir = path.join(androidRoot, 'app');
const mainDir = path.join(appDir, 'src', 'main');
const manifestPath = path.join(mainDir, 'AndroidManifest.xml');
const stylesPath = path.join(mainDir, 'res', 'values', 'styles.xml');
const buildGradlePath = path.join(appDir, 'build.gradle');

// 1. Patch AndroidManifest.xml -> Strict sensorLandscape, HardwareAccel, LargeHeap, Full Permissions
if (fs.existsSync(manifestPath)) {
  let xml = fs.readFileSync(manifestPath, 'utf8');

  // Ensure hardwareAccelerated, largeHeap, supportsRtl & usesCleartextTraffic on <application>
  xml = xml.replace(/<application\b([^>]*)>/, (full, attrs) => {
    let a = attrs;
    const ensureAttr = (name, val) => {
      const re = new RegExp(`android:${name}="[^"]*"`);
      if (re.test(a)) a = a.replace(re, `android:${name}="${val}"`);
      else a += `\n        android:${name}="${val}"`;
    };
    ensureAttr('hardwareAccelerated', 'true');
    ensureAttr('largeHeap', 'true');
    ensureAttr('supportsRtl', 'true');
    ensureAttr('usesCleartextTraffic', 'true');
    return `<application${a}>`;
  });

  // Lock MainActivity strictly to sensorLandscape + keep WebGL alive across config changes!
  xml = xml.replace(/<activity\b([^>]*MainActivity[^>]*)>/, (full, attrs) => {
    let a = attrs;
    const ensureAttr = (name, val) => {
      const re = new RegExp(`android:${name}="[^"]*"`);
      if (re.test(a)) a = a.replace(re, `android:${name}="${val}"`);
      else a += `\n            android:${name}="${val}"`;
    };
    ensureAttr('screenOrientation', 'sensorLandscape');
    ensureAttr('resizeableActivity', 'false');
    ensureAttr('configChanges', 'orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode');
    return `<activity${a}>`;
  });

  // Ensure useful mobile gaming permissions (Wake Lock, Vibrate, Audio, Network)
  const perms = [
    'android.permission.INTERNET',
    'android.permission.ACCESS_NETWORK_STATE',
    'android.permission.WAKE_LOCK',
    'android.permission.VIBRATE',
    'android.permission.MODIFY_AUDIO_SETTINGS'
  ];
  for (const perm of perms) {
    if (!xml.includes(perm)) {
      xml = xml.replace(
        '</manifest>',
        `    <uses-permission android:name="${perm}" />\n</manifest>`
      );
    }
  }

  fs.writeFileSync(manifestPath, xml, 'utf8');
  console.log('✅ Patched AndroidManifest.xml (sensorLandscape + hardwareAccelerated + largeHeap)');
}

// 2. Patch res/values/styles.xml -> True Dark Edge-to-Edge Fullscreen Launch Theme (Zero White Flash!)
fs.mkdirSync(path.dirname(stylesPath), { recursive: true });
const proStylesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.Light.DarkActionBar">
        <item name="colorPrimary">#05070e</item>
        <item name="colorPrimaryDark">#05070e</item>
        <item name="colorAccent">#f59e0b</item>
        <item name="android:windowBackground">#05070e</item>
        <item name="android:windowFullscreen">true</item>
    </style>

    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowBackground">#05070e</item>
        <item name="android:windowFullscreen">true</item>
        <item name="android:windowContentOverlay">@null</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:navigationBarColor">@android:color/transparent</item>
        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="AppTheme.NoActionBar">
        <item name="android:background">#05070e</item>
        <item name="android:windowBackground">#05070e</item>
        <item name="android:windowFullscreen">true</item>
        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>
    </style>
</resources>
`;
fs.writeFileSync(stylesPath, proStylesXml, 'utf8');
console.log('✅ Wrote Pro Edge-to-Edge Dark Fullscreen styles.xml');

// 3. Locate and upgrade MainActivity.java -> Sticky Immersive Fullscreen + Cutout + Media Autoplay + Back Button JS Bridge!
function findMainActivity(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const hit = findMainActivity(full);
      if (hit) return hit;
    } else if (entry.name === 'MainActivity.java') {
      return full;
    }
  }
  return null;
}

const mainActPath = findMainActivity(path.join(mainDir, 'java'));
if (mainActPath) {
  const existing = fs.readFileSync(mainActPath, 'utf8');
  const pkgMatch = existing.match(/^package\s+([^;]+);/m);
  const pkgName = pkgMatch ? pkgMatch[1].trim() : 'com.sudan.echoes.khartoum0000';

  const proMainActivity = `package ${pkgName};

import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private class AndroidNativeBridge {
        @JavascriptInterface
        public void exitApp() {
            runOnUiThread(() -> finishAffinity());
        }

        @JavascriptInterface
        public void keepImmersive() {
            runOnUiThread(() -> applyImmersiveFullscreen());
        }

        @JavascriptInterface
        public boolean isNativeApk() {
            return true;
        }
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // 1. Lock strictly to Landscape BEFORE inflating WebView
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
        super.onCreate(savedInstanceState);

        // 2. Keep screen awake & fill notch / punch-hole edge-to-edge
        Window window = getWindow();
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        window.addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = window.getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            window.setAttributes(lp);
        }
        applyImmersiveFullscreen();

        // 3. Configure WebView for 60 FPS WebGL, instant Adhan/Voices playback & dark startup
        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView wv = this.bridge.getWebView();
            wv.setBackgroundColor(Color.parseColor("#05070e"));
            wv.setOverScrollMode(View.OVER_SCROLL_NEVER);
            wv.setHapticFeedbackEnabled(true);
            WebSettings settings = wv.getSettings();
            settings.setMediaPlaybackRequiresUserGesture(false);
            settings.setDomStorageEnabled(true);
            settings.setDatabaseEnabled(true);
            settings.setAllowFileAccess(true);
            settings.setCacheMode(WebSettings.LOAD_DEFAULT);
            wv.addJavascriptInterface(new AndroidNativeBridge(), "AndroidNative");
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
        applyImmersiveFullscreen();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyImmersiveFullscreen();
        }
    }

    @Override
    public void onBackPressed() {
        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().evaluateJavascript(
                "window.dispatchEvent(new CustomEvent('android-back-button'));",
                null
            );
        } else {
            super.onBackPressed();
        }
    }

    private void applyImmersiveFullscreen() {
        Window window = getWindow();
        if (window == null) return;
        WindowCompat.setDecorFitsSystemWindows(window, false);
        View decor = window.getDecorView();
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, decor);
        if (controller != null) {
            controller.hide(WindowInsetsCompat.Type.systemBars());
            controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        }
        decor.setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_FULLSCREEN
        );
    }
}
`;
  fs.writeFileSync(mainActPath, proMainActivity, 'utf8');
  console.log(`✅ Upgraded MainActivity.java (${pkgName}) with Sticky Immersive Fullscreen, Autoplay & Back Bridge`);
}

// 4. Patch android/app/build.gradle -> Version 1.0.79 (code 79) + Uncompressed GLB/Audio streaming
if (fs.existsSync(buildGradlePath)) {
  let gradle = fs.readFileSync(buildGradlePath, 'utf8');
  gradle = gradle.replace(/versionCode\s+\d+/, 'versionCode 80');
  gradle = gradle.replace(new RegExp('versionName\\s+"[^"]+"'), 'versionName "1.0.80"');
  if (!gradle.includes('noCompress')) {
    gradle = gradle.replace(
      new RegExp('android\\s*\\{'),
      `android {\n    aaptOptions {\n        noCompress 'glb', 'mp3', 'm4a', 'wav', 'hdr'\n    }`
    );
  }
  fs.writeFileSync(buildGradlePath, gradle, 'utf8');
  console.log('✅ Patched android/app/build.gradle (versionCode 79, versionName 1.0.79, fast uncompressed assets)');
}

console.log('🚀 Android Native Landscape Fullscreen APK configuration complete!');
