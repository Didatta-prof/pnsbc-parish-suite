import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const APK_PATH = path.resolve('android/app/build/outputs/apk/debug/app-debug.apk');
const DEFAULT_WIFI_TARGET = process.env.ADB_TARGET || '192.168.1.218:39975';
const APP_ID = 'br.pb.princesaisabel.pnsbc';

function runAdb(args, opts = {}) {
  return execFileSync('adb', args, {
    encoding: 'utf8',
    stdio: opts.stdio || 'pipe',
  });
}

function getConnectedDevices() {
  const out = runAdb(['devices']);
  return out
    .split(/\r?\n/)
    .slice(1)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [serial, state] = line.split(/\s+/);
      return { serial, state };
    })
    .filter((d) => d.serial && d.state === 'device');
}

function pickTargetDevice(devices) {
  if (devices.length === 0) return null;
  // Prefer USB serial (no ':' and not mDNS) > explicit Wi-Fi IP:port > first available
  const usb = devices.find((d) => !d.serial.includes(':') && !d.serial.includes('_adb-tls'));
  if (usb) return usb.serial;
  const exactWifi = devices.find((d) => d.serial === DEFAULT_WIFI_TARGET);
  if (exactWifi) return exactWifi.serial;
  const ipTarget = devices.find((d) => /^\d+\.\d+\.\d+\.\d+:\d+$/.test(d.serial));
  if (ipTarget) return ipTarget.serial;
  return devices[0].serial;
}

if (!fs.existsSync(APK_PATH)) {
  console.log('APK não encontrado. Compilando pela primeira vez...');
  const buildRes = spawnSync('npm', ['run', 'android:apk'], {
    stdio: 'inherit',
    shell: true,
  });
  if (buildRes.status !== 0) {
    process.exit(buildRes.status || 1);
  }
}

let devices = getConnectedDevices();
if (devices.length === 0 && DEFAULT_WIFI_TARGET) {
  console.log(`Nenhum dispositivo ativo. Tentando conectar via Wi-Fi (${DEFAULT_WIFI_TARGET})...`);
  try {
    runAdb(['connect', DEFAULT_WIFI_TARGET], { stdio: 'inherit' });
  } catch {
    // ignore connect errors; we'll check devices next
  }
  devices = getConnectedDevices();
}

const serial = pickTargetDevice(devices);
if (!serial) {
  console.error(
    `Erro: nenhum dispositivo Android conectado. Conecte via USB ou execute "adb connect ${DEFAULT_WIFI_TARGET}".`
  );
  process.exit(1);
}

console.log(`Instalando APK pré-compilado em ${serial}...`);
runAdb(['-s', serial, 'install', '-r', APK_PATH], { stdio: 'inherit' });

console.log(`Abrindo ${APP_ID} no dispositivo ${serial}...`);
try {
  runAdb(
    ['-s', serial, 'shell', 'monkey', '-p', APP_ID, '-c', 'android.intent.category.LAUNCHER', '1'],
    { stdio: 'pipe' }
  );
} catch {
  // Non-fatal if device screen is locked
}
