'use strict';

// Builds the phone-side app (阿楷专注) into an installable APK using the Android
// build-tools directly (aapt2 -> javac -> d8 -> zipalign -> apksigner), no Gradle.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const phoneVersion = require(path.join(root, 'src', 'phone-version'));
const appDir = path.join(root, 'phone-app');
const buildDir = path.join(appDir, 'build');
const sdk = process.env.ANDROID_SDK_ROOT
  || process.env.ANDROID_HOME
  || path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'Android', 'Sdk');
const buildTools = path.join(sdk, 'build-tools', '34.0.0');
const androidJar = path.join(sdk, 'platforms', 'android-34', 'android.jar');
const zxingJar = process.env.ZXING_JAR || path.join(sdk, 'libs', 'zxing-core-3.5.3.jar');
const keystore = path.join(appDir, 'xiaoq-phone.keystore');
const KEY_ALIAS = 'xiaoq';
const KEY_PASS = 'xiaoq-guard-2026';
const outApk = path.join(buildDir, 'xiaoq-phone.apk');

// d8 8.2.2 crashes on anonymous inner classes emitted by javac 25+, so the
// Android build pins a JDK 17: PHONE_JDK, a JAVA_HOME that points at a JDK 17,
// or a jdk-17* folder next to the SDK directory.
function findJdk17() {
  if (process.env.PHONE_JDK) return process.env.PHONE_JDK;
  if (process.env.JAVA_HOME && /jdk-?17/i.test(path.basename(process.env.JAVA_HOME))) return process.env.JAVA_HOME;
  const javaRoot = path.resolve(sdk, '..', 'java');
  try {
    const hit = fs.readdirSync(javaRoot).find((name) => /^jdk-17/.test(name));
    if (hit) return path.join(javaRoot, hit);
  } catch { /* fall back to PATH tools */ }
  return '';
}
const jdk = findJdk17();
const tool = (name) => (jdk ? path.join(jdk, 'bin', name + (process.platform === 'win32' ? '.exe' : '')) : name);

function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, { cwd: root, encoding: 'utf8', ...opts });
  if (res.error) {
    console.error(`[phone] cannot run ${cmd}: ${res.error.message}`);
    process.exit(1);
  }
  if (res.status !== 0) {
    console.error(`[phone] ${cmd} ${args.join(' ')} -> exit ${res.status}`);
    if (res.stdout) console.error(res.stdout.trim());
    if (res.stderr) console.error(res.stderr.trim());
    process.exit(1);
  }
  return res;
}

for (const file of [androidJar, zxingJar, path.join(buildTools, 'lib', 'd8.jar'), path.join(buildTools, 'lib', 'apksigner.jar')]) {
  if (!fs.existsSync(file)) {
    console.error(`[phone] missing toolchain file: ${file}`);
    process.exit(1);
  }
}

fs.rmSync(buildDir, { recursive: true, force: true });
fs.mkdirSync(path.join(buildDir, 'gen'), { recursive: true });
fs.mkdirSync(path.join(buildDir, 'classes'), { recursive: true });
fs.mkdirSync(path.join(buildDir, 'dex'), { recursive: true });

const aapt2 = path.join(buildTools, 'aapt2.exe');
const zipalign = path.join(buildTools, 'zipalign.exe');

run(aapt2, ['compile', '--dir', 'phone-app/res', '-o', 'phone-app/build/res.zip']);
run(aapt2, [
  'link',
  '-o', 'phone-app/build/base.apk',
  '-I', androidJar,
  '--manifest', 'phone-app/AndroidManifest.xml',
  '-R', 'phone-app/build/res.zip',
  '--java', 'phone-app/build/gen',
  '--min-sdk-version', '24',
  '--target-sdk-version', '30',
  '--version-code', String(phoneVersion.versionCode),
  '--version-name', String(phoneVersion.versionName),
  '--auto-add-overlay',
]);

const sources = [path.join(buildDir, 'gen', 'com', 'xiaoq', 'guard', 'R.java')];
const srcDir = path.join(appDir, 'java', 'com', 'xiaoq', 'guard');
for (const name of fs.readdirSync(srcDir)) {
  if (name.endsWith('.java')) sources.push(path.join(srcDir, name));
}

const compiled = spawnSync(tool('javac'), [
  '-encoding', 'UTF-8',
  '-source', '11', '-target', '11',
  '-Xlint:-options',
  '-classpath', androidJar + ';' + zxingJar,
  '-d', 'phone-app/build/classes',
  ...sources.map((file) => path.relative(root, file)),
], { cwd: root, encoding: 'utf8' });
if (compiled.status !== 0) {
  console.error('[phone] javac failed');
  console.error((compiled.stdout || '').trim());
  console.error((compiled.stderr || '').trim());
  process.exit(1);
}

run(tool('jar'), ['cf', path.join('phone-app', 'build', 'classes.jar'), '-C', path.join('phone-app', 'build', 'classes'), '.']);
run(tool('java'), [
  '-cp', path.join(buildTools, 'lib', 'd8.jar'),
  'com.android.tools.r8.D8',
  '--release',
  '--lib', androidJar,
  '--min-api', '24',
  '--output', 'phone-app/build/dex',
  'phone-app/build/classes.jar',
  zxingJar,
]);
run(tool('jar'), ['uf', 'base.apk', '-C', 'dex', 'classes.dex'], { cwd: buildDir });
run(zipalign, ['-f', '-p', '4', path.join(buildDir, 'base.apk'), path.join(buildDir, 'aligned.apk')]);

if (!fs.existsSync(keystore)) {
  run(tool('keytool'), [
    '-genkeypair', '-noprompt',
    '-keystore', keystore,
    '-storepass', KEY_PASS,
    '-keypass', KEY_PASS,
    '-alias', KEY_ALIAS,
    '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000',
    '-dname', 'CN=XiaoQ Guard, OU=XiaoQ, O=XiaoQ, L=Beijing, C=CN',
  ]);
}

const apksignerJar = path.join(buildTools, 'lib', 'apksigner.jar');
run(tool('java'), [
  '-jar', apksignerJar, 'sign',
  '--ks', keystore,
  '--ks-key-alias', KEY_ALIAS,
  '--ks-pass', `pass:${KEY_PASS}`,
  '--key-pass', `pass:${KEY_PASS}`,
  '--out', outApk,
  path.join(buildDir, 'aligned.apk'),
]);
const verified = run(tool('java'), ['-jar', apksignerJar, 'verify', '--print-certs', outApk]);
const badging = run(aapt2, ['dump', 'badging', outApk]);

console.log(`[phone] apk: ${outApk} (${(fs.statSync(outApk).size / 1024).toFixed(0)} KB)`);
const certLine = verified.stdout.split(/\r?\n/).find((line) => line.includes('SHA-256'));
console.log(`[phone] cert: ${certLine || 'ok'}`);
const badgingText = badging.stdout || '';
const pkgLine = badgingText.split(/\r?\n/).find((line) => line.startsWith('package:'));
const sdkLine = badgingText.split(/\r?\n/).find((line) => line.startsWith('sdkVersion') || line.startsWith('targetSdkVersion'));
console.log(`[phone] ${pkgLine || ''}`);
