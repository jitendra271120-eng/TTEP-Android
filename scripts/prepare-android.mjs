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
const main='android/app/src/main';
const resources=path.join(main,'res');
const overrides='android-overrides';
fs.copyFileSync(path.join(overrides,'MainActivity.java'),path.join(main,'java/com/techtrooper/ttep/MainActivity.java'));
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
if(fs.existsSync('google-services.json')){
  const config=JSON.parse(fs.readFileSync('google-services.json','utf8'));
  if(!config.client?.some(c=>c.client_info?.android_client_info?.package_name==='com.techtrooper.ttep')) throw Error('google-services.json must include Android app com.techtrooper.ttep');
  fs.copyFileSync('google-services.json','android/app/google-services.json');
  console.log('Android Firebase configuration added.');
}else if(!fs.existsSync('android/app/google-services.json')) console.log('No Android Firebase configuration supplied; native push cannot be enabled yet.');
console.log('TTEP Android project prepared. Open Android Studio or run Gradle assembleDebug.');
