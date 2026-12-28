import fs from 'node:fs';
import path from 'node:path';

const GOOGLE_SERVICES_PLUGIN_VERSION = '4.6.0';
const rootDir = process.cwd();
const androidDir = path.join(rootDir, 'android');
const androidAppDir = path.join(androidDir, 'app');

if (!fs.existsSync(androidAppDir)) {
  console.log('setup-android-firebase: android/app directory not found; skipping.');
  process.exit(0);
}

// Copy google-services.json into android/app/google-services.json if present at repo root or app/
const targetPath = path.join(androidAppDir, 'google-services.json');
const candidateSources = [
  path.join(rootDir, 'google-services.json'),
  path.join(rootDir, 'app', 'google-services.json')
];

if (!fs.existsSync(targetPath)) {
  for (const src of candidateSources) {
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, targetPath);
      console.log(`setup-android-firebase: copied ${path.relative(rootDir, src)} -> android/app/google-services.json`);
      break;
    }
  }
}

if (!fs.existsSync(targetPath)) {
  console.log('setup-android-firebase: google-services.json not present yet; skipping Gradle plugin patch.');
  process.exit(0);
}

// 1. Project-level android/build.gradle (Groovy DSL used by Capacitor 6)
const rootGradlePath = path.join(androidDir, 'build.gradle');
if (fs.existsSync(rootGradlePath)) {
  let rootGradle = fs.readFileSync(rootGradlePath, 'utf8');
  if (!rootGradle.includes('com.google.gms:google-services')) {
    const depLine = `        classpath 'com.google.gms:google-services:${GOOGLE_SERVICES_PLUGIN_VERSION}'`;
    if (/dependencies\s*\{/.test(rootGradle)) {
      rootGradle = rootGradle.replace(
        /(dependencies\s*\{)/,
        `$1\n${depLine}`
      );
      fs.writeFileSync(rootGradlePath, rootGradle, 'utf8');
      console.log(`setup-android-firebase: added google-services:${GOOGLE_SERVICES_PLUGIN_VERSION} classpath to android/build.gradle`);
    }
  }
}

// 1b. FCM default notification look (icon drawn by setup-android-icons.mjs, channel created at app start)
const manifestPath = path.join(androidAppDir, 'src/main/AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');
  const metaTags = [
    '<meta-data android:name="com.google.firebase.messaging.default_notification_channel_id" android:value="progress_alerts_v2" />',
    '<meta-data android:name="com.google.firebase.messaging.default_notification_icon" android:resource="@drawable/ic_stat_webetu" />'
  ];
  const missing = metaTags.filter((tag) => !manifest.includes(tag.split('"')[1]));
  if (missing.length) {
    manifest = manifest.replace(/<application\b[^>]*>/, (m) => `${m}\n        ${missing.join('\n        ')}`);
    fs.writeFileSync(manifestPath, manifest, 'utf8');
    console.log('setup-android-firebase: added FCM default notification channel/icon meta-data');
  }
}

// 2. Module (app-level) android/app/build.gradle
const appGradlePath = path.join(androidAppDir, 'build.gradle');
if (fs.existsSync(appGradlePath)) {
  let appGradle = fs.readFileSync(appGradlePath, 'utf8');
  if (!appGradle.includes('com.google.gms.google-services')) {
    const pluginBlock = `\ntry {\n    def servicesJSON = file('google-services.json')\n    if (servicesJSON.text) {\n        apply plugin: 'com.google.gms.google-services'\n    }\n} catch(Exception e) {\n    logger.info("google-services.json not found, google-services plugin not applied.")\n}\n`;
    appGradle = `${appGradle.trimEnd()}\n${pluginBlock}`;
    fs.writeFileSync(appGradlePath, appGradle, 'utf8');
    console.log('setup-android-firebase: applied com.google.gms.google-services in android/app/build.gradle');
  }
}
