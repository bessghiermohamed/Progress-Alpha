import fs from 'node:fs';
import path from 'node:path';

const resDir = path.resolve('android/app/src/main/res');
const srcIconsDir = path.resolve('assets/android-icons');
if (!fs.existsSync(resDir)) process.exit(1);

for (const d of ['mipmap-mdpi', 'mipmap-hdpi', 'mipmap-xhdpi', 'mipmap-xxhdpi', 'mipmap-xxxhdpi']) {
  const srcD = path.join(srcIconsDir, d);
  const dstD = path.join(resDir, d);
  if (!fs.existsSync(srcD)) continue;
  fs.mkdirSync(dstD, { recursive: true });
  for (const file of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) {
    const s = path.join(srcD, file);
    if (fs.existsSync(s)) fs.copyFileSync(s, path.join(dstD, file));
  }
}

const valuesDir = path.join(resDir, 'values');
fs.mkdirSync(valuesDir, { recursive: true });
fs.writeFileSync(
  path.join(valuesDir, 'ic_launcher_background.xml'),
  '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0B16E1</color>\n</resources>\n',
  'utf8'
);

// Enforce installed Android app label to "Progress group 1"
const stringsPath = path.join(valuesDir, 'strings.xml');
const appLabel = 'Progress group 1';
if (fs.existsSync(stringsPath)) {
  let stringsXml = fs.readFileSync(stringsPath, 'utf8');
  if (/<string name="app_name">.*?<\/string>/.test(stringsXml)) {
    stringsXml = stringsXml.replace(/<string name="app_name">.*?<\/string>/, `<string name="app_name">${appLabel}</string>`);
  } else {
    stringsXml = stringsXml.replace('</resources>', `    <string name="app_name">${appLabel}</string>\n</resources>`);
  }
  if (/<string name="title_activity_main">.*?<\/string>/.test(stringsXml)) {
    stringsXml = stringsXml.replace(/<string name="title_activity_main">.*?<\/string>/, `<string name="title_activity_main">${appLabel}</string>`);
  } else {
    stringsXml = stringsXml.replace('</resources>', `    <string name="title_activity_main">${appLabel}</string>\n</resources>`);
  }
  fs.writeFileSync(stringsPath, stringsXml, 'utf8');
} else {
  fs.writeFileSync(
    stringsPath,
    `<?xml version='1.0' encoding='utf-8'?>\n<resources>\n    <string name="app_name">${appLabel}</string>\n    <string name="title_activity_main">${appLabel}</string>\n</resources>\n`,
    'utf8'
  );
}

// Create valid monochrome white vector drawable in res/drawable for Android status bar notifications
const drawableDir = path.join(resDir, 'drawable');
fs.mkdirSync(drawableDir, { recursive: true });
fs.writeFileSync(
  path.join(drawableDir, 'ic_stat_webetu.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M12,3L1,9l11,6 9,-4.91V17h2V9L12,3zM5,13.18v4L12,21l7,-3.82v-4L12,17l-7,-3.82z"/>
</vector>
`,
  'utf8'
);

// Harden AndroidManifest.xml & inject required Android 13/14 notification permissions
const manifestPath = path.resolve('android/app/src/main/AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');

  const requiredPerms = [
    'android.permission.POST_NOTIFICATIONS',
    'android.permission.VIBRATE',
    'android.permission.RECEIVE_BOOT_COMPLETED',
    'android.permission.WAKE_LOCK',
    'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
    'android.permission.SCHEDULE_EXACT_ALARM',
    'android.permission.USE_EXACT_ALARM'
  ];

  const missingTags = requiredPerms
    .filter(p => !manifest.includes(p))
    .map(p => `    <uses-permission android:name="${p}" />`);

  if (missingTags.length) {
    manifest = manifest.replace('<application', `${missingTags.join('\n')}\n\n    <application`);
  }

  if (/android:allowBackup="[^"]*"/.test(manifest)) {
    manifest = manifest.replace(/android:allowBackup="[^"]*"/, 'android:allowBackup="false"');
  } else {
    manifest = manifest.replace('<application', '<application android:allowBackup="false"');
  }
  if (/android:usesCleartextTraffic="[^"]*"/.test(manifest)) {
    manifest = manifest.replace(/android:usesCleartextTraffic="[^"]*"/, 'android:usesCleartextTraffic="false"');
  } else {
    manifest = manifest.replace('<application', '<application android:usesCleartextTraffic="false"');
  }

  // Register native exact-alarm reminder receivers (immune to Capacitor Parcelable drops & reboot wipes)
  if (!manifest.includes('dz.webetu.plus.ReminderAlarmReceiver')) {
    const receiversXml = `
        <receiver
            android:name="dz.webetu.plus.ReminderAlarmReceiver"
            android:enabled="true"
            android:exported="false" />

        <receiver
            android:name="dz.webetu.plus.ReminderBootReceiver"
            android:enabled="true"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.LOCKED_BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
                <action android:name="android.intent.action.TIME_SET" />
                <action android:name="android.intent.action.TIMEZONE_CHANGED" />
            </intent-filter>
        </receiver>
    </application>`;
    manifest = manifest.replace('</application>', receiversXml);
  }

  fs.writeFileSync(manifestPath, manifest, 'utf8');
}
