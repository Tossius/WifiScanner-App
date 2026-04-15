const fs = require('fs/promises');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const wifi = require('node-wifi');
const execFileAsync = promisify(execFile);

const STORAGE_FILE = 'fingerprints.json';

wifi.init({ iface: null });

function storagePath(app) {
  return path.join(app.getPath('userData'), STORAGE_FILE);
}

async function safeReadJson(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

async function safeWriteJson(filePath, value) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(value, null, 2), 'utf-8');
}

async function scanWifi() {
  try {
    const list = await wifi.scan();
    const parsed = (list || []).map((ap) => ({
      SSID: ap.ssid || '',
      BSSID: ap.bssid || '',
      level: typeof ap.signal_level === 'number' ? ap.signal_level : Number(ap.signal_level || -100)
    }));
    return { ok: true, data: parsed, error: null };
  } catch (error) {
    return { ok: false, data: [], error: `WiFi scan failed: ${error.message}` };
  }
}

async function scanBle(durationMs = 4000) {
  try {
    await new Promise((resolve) => setTimeout(resolve, durationMs));
    const command = [
      '$ErrorActionPreference = "Stop"',
      '$items = Get-PnpDevice -Class Bluetooth | Where-Object { $_.FriendlyName -ne $null }',
      '$items | Select-Object InstanceId,FriendlyName | ConvertTo-Json'
    ].join('; ');
    const { stdout } = await execFileAsync(
      'powershell',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', command],
      { maxBuffer: 1024 * 1024 * 5 }
    );

    if (!stdout || !stdout.trim()) {
      return { ok: true, data: [], error: null };
    }

    const parsed = JSON.parse(stdout);
    const rows = (Array.isArray(parsed) ? parsed : [parsed]).map((device) => ({
      id: device.InstanceId || 'unknown',
      name: device.FriendlyName || 'Unknown',
      // Windows shell APIs do not expose live BLE RSSI via Get-PnpDevice.
      rssi: -100
    }));
    return { ok: true, data: rows, error: null };
  } catch (error) {
    return {
      ok: false,
      data: [],
      error: `BLE scan failed: ${error.message}. Ensure Bluetooth is enabled and PowerShell has device access.`
    };
  }
}

function buildCsv(fingerprints) {
  if (!fingerprints.length) return '';

  const allWifiKeys = new Set();
  const allBleKeys = new Set();

  fingerprints.forEach((fp) => {
    (fp.wifi || []).forEach((ap) => allWifiKeys.add(`wifi_${ap.BSSID}_${ap.SSID}`));
    (fp.ble || []).forEach((dev) => allBleKeys.add(`ble_${dev.id}`));
  });

  const wifiHeaders = [...allWifiKeys];
  const bleHeaders = [...allBleKeys];
  const header = ['id', 'location', 'timestamp', ...wifiHeaders, ...bleHeaders].join(',');

  const rows = fingerprints.map((fp) => {
    const wifiMap = {};
    (fp.wifi || []).forEach((ap) => {
      wifiMap[`wifi_${ap.BSSID}_${ap.SSID}`] = ap.level;
    });

    const bleMap = {};
    (fp.ble || []).forEach((dev) => {
      bleMap[`ble_${dev.id}`] = dev.rssi;
    });

    return [
      fp.id,
      `"${(fp.location || '').replaceAll('"', '""')}"`,
      fp.timestamp,
      ...wifiHeaders.map((k) => (wifiMap[k] ?? '')),
      ...bleHeaders.map((k) => (bleMap[k] ?? ''))
    ].join(',');
  });

  return [header, ...rows].join('\n');
}

async function loadFingerprints(app) {
  return safeReadJson(storagePath(app));
}

async function saveFingerprint(app, entry) {
  const current = await loadFingerprints(app);
  const updated = [...current, entry];
  await safeWriteJson(storagePath(app), updated);
  return updated;
}

async function deleteFingerprint(app, id) {
  const current = await loadFingerprints(app);
  const updated = current.filter((item) => item.id !== id);
  await safeWriteJson(storagePath(app), updated);
  return updated;
}

async function clearAllFingerprints(app) {
  await safeWriteJson(storagePath(app), []);
}

async function exportCsv(targetPath, fingerprints) {
  const csv = buildCsv(fingerprints);
  await fs.writeFile(targetPath, csv, 'utf-8');
  return targetPath;
}

module.exports = {
  scanWifi,
  scanBle,
  loadFingerprints,
  saveFingerprint,
  deleteFingerprint,
  clearAllFingerprints,
  exportCsv
};
