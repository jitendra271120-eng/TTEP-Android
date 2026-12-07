import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
const root=path.resolve(import.meta.dirname,'..');
process.chdir(root);
function cap(...args) {
  // Run the installed CLI through Node, avoiding shell quoting on Windows.
  const cli=path.join(root,'node_modules','@capacitor','cli','bin','capacitor');
  const r=spawnSync(process.execPath,[cli,...args],{stdio:'inherit'});
  if(r.status!==0) throw Error(`Capacitor ${args.join(' ')} failed`);
}
if(!fs.existsSync('android/app/build.gradle')) cap('add','android');
cap('sync','android');
const appGradle='android/app/build.gradle';
let gradle=fs.readFileSync(appGradle,'utf8');
// The custom readiness plugin uses FirebaseApp directly; declare its compile dependency.
if(!gradle.includes('com.google.firebase:firebase-messaging:')){
  gradle=gradle.replace(/dependencies\s*\{/, '$&\n    implementation "com.google.firebase:firebase-messaging:24.1.0"');
  fs.writeFileSync(appGradle,gradle);
}
const main='android/app/src/main';
const resources=path.join(main,'res');
const overrides='android-overrides';
for(const file of ['MainActivity.java','TtepPushSetup.java']) fs.copyFileSync(path.join(overrides,file),path.join(main,'java/com/techtrooper/ttep',file));
const drawable=path.join(resources,'drawable');fs.mkdirSync(drawable,{recursive:true});
fs.copyFileSync(path.join(overrides,'ic_ttep_notification.xml'),path.join(drawable,'ic_ttep_notification.xml'));
for(const density of ['mdpi','hdpi','xhdpi','xxhdpi','xxxhdpi']){
  const dest=path.join(resources,'mipmap-'+density);
  fs.mkdirSync(dest,{recursive:true});
  for(const icon of ['ic_launcher','ic_launcher_round']){
    for(const ext of ['webp','png','xml']) fs.rmSync(path.join(dest,`${icon}.${ext}`),{force:true});
    fs.copyFileSync(path.join(overrides,`icon-${density}.png`),path.join(dest,`${icon}.png`));
  }
}
const nodpi=path.join(resources,'drawable-nodpi'); fs.mkdirSync(nodpi,{recursive:true});
fs.copyFileSync(path.join(overrides,'adaptive-foreground.png'),path.join(nodpi,'ttep_launcher_foreground.png'));
const anydpi=path.join(resources,'mipmap-anydpi-v26');fs.mkdirSync(anydpi,{recursive:true});
for(const name of ['ic_launcher','ic_launcher_round']) fs.writeFileSync(path.join(anydpi,name+'.xml'),`<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/ttep_launcher_background"/><foreground android:drawable="@drawable/ttep_launcher_foreground"/></adaptive-icon>\n`);
fs.writeFileSync(path.join(resources,'values','ttep_colors.xml'),`<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="ttep_launcher_background">#5147DC</color></resources>\n`);
// On Android 15, opt out of forced edge-to-edge so the portal header is not covered by cutouts.
const manifest=path.join(main,'AndroidManifest.xml');
let xml=fs.readFileSync(manifest,'utf8');
if(!xml.includes('android:usesCleartextTraffic=')) xml=xml.replace('<application','<application android:usesCleartextTraffic="false"');
if(!xml.includes('android:allowBackup=')) xml=xml.replace('<application','<application android:allowBackup="false"');
else xml=xml.replace(/android:allowBackup="true"/g,'android:allowBackup="false"');
if(!xml.includes('android.permission.POST_NOTIFICATIONS')) xml=xml.replace('<application','<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\n    <application');
if(!xml.includes('com.google.firebase.messaging.default_notification_channel_id')) xml=xml.replace('<activity',`<meta-data android:name="com.google.firebase.messaging.default_notification_channel_id" android:value="ttep_announcements" />
        <meta-data android:name="com.google.firebase.messaging.default_notification_icon" android:resource="@drawable/ic_ttep_notification" />\n        <activity`);
fs.writeFileSync(manifest,xml);
const stylesPath=path.join(resources,'values','styles.xml');
let styles=fs.readFileSync(stylesPath,'utf8');
// Preserve generated theme names, including Capacitor's splash theme.
if(!styles.includes('ttep_native_style_marker')){
  styles=styles.replace('</resources>','    <!-- ttep_native_style_marker -->\n</resources>');
  // Add fullscreen and secure-safe launch visuals to the existing non-splash theme.
  styles=styles.replace(/(<style\s+name="AppTheme\.NoActionBar"[^>]*>)/, '$1\n        <item name="android:windowFullscreen">true</item>');
  fs.writeFileSync(stylesPath,styles);
}
const v35=path.join(resources,'values-v35');fs.mkdirSync(v35,{recursive:true});
// Copy base style declarations into v35 and add opt-out to each applicable theme.
const v35styles=styles.replace(/(<style\s+name="AppTheme(?:\.NoActionBar(?:\.Launch)?)?"[^>]*>)/g,'$1\n        <item name="android:windowOptOutEdgeToEdgeEnforcement">true</item>');
fs.writeFileSync(path.join(v35,'ttep_styles.xml'),v35styles);
const firebaseConfig=fs.existsSync('google-services.json')?'google-services.json':'android/app/google-services.json';
if(!fs.existsSync(firebaseConfig)) throw Error('Native push requires google-services.json from Firebase project universal-9b6da. Put it in the repository root or set the GOOGLE_SERVICES_JSON GitHub secret.');
const config=JSON.parse(fs.readFileSync(firebaseConfig,'utf8'));
if(config.project_info?.project_id!=='universal-9b6da'||!config.client?.some(c=>c.client_info?.android_client_info?.package_name==='com.techtrooper.ttep')) throw Error('google-services.json must belong to universal-9b6da and include com.techtrooper.ttep');
if(firebaseConfig==='google-services.json') fs.copyFileSync(firebaseConfig,'android/app/google-services.json');
console.log('Android Firebase configuration verified and added.');
console.log('TTEP Android project prepared. Open Android Studio or run Gradle assembleDebug.');
