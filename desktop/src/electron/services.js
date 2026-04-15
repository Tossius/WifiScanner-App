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
    const safeDurationSec = Math.max(1, Math.floor((Number(durationMs) || 4000) / 1000));
    const pythonScript = `
import asyncio
import json
import sys

from bleak import BleakScanner

timeout = float(sys.argv[1])

async def run():
    discovered = await BleakScanner.discover(timeout=timeout, return_adv=True)
    rows = []
    for address, payload in discovered.items():
        device, adv = payload
        name = (getattr(device, "name", None) or getattr(adv, "local_name", None) or "Unknown")
        rssi = getattr(device, "rssi", None)
        if rssi is None:
            rssi = getattr(adv, "rssi", None)
        if rssi is None:
            continue
        rows.append({
            "id": address,
            "name": name,
            "rssi": int(rssi)
        })
    rows.sort(key=lambda x: x["rssi"], reverse=True)
    print(json.dumps(rows))

asyncio.run(run())
`.trim();

    const { stdout } = await execFileAsync(
      'python',
      ['-c', pythonScript, String(safeDurationSec)],
      { maxBuffer: 1024 * 1024 * 5 }
    );

    if (!stdout || !stdout.trim()) {
      return { ok: true, data: [], error: null };
    }

    const parsed = JSON.parse(stdout);
    const rows = (Array.isArray(parsed) ? parsed : [parsed]).map((device) => ({
      id: device.id || device.InstanceId || 'unknown',
      name: device.name || device.FriendlyName || 'Unknown',
      rssi: typeof device.rssi === 'number' ? device.rssi : Number(device.rssi || -100)
    }));
    return { ok: true, data: rows, error: null };
  } catch (error) {
    return {
      ok: false,
      data: [],
      error: `BLE scan failed: ${error.message}. Install Python package "bleak" and ensure Bluetooth is enabled.`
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
