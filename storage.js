import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const STORAGE_KEY = 'rssi_fingerprints';
const CSV_FILENAME = 'rssi_fingerprints.csv';

// ── Storage helpers ──────────────────────────────────────────────────────────

export async function loadFingerprints() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function saveFingerprint(entry) {
  const existing = await loadFingerprints();
  const updated = [...existing, entry];
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export async function deleteFingerprint(id) {
  const existing = await loadFingerprints();
  const updated = existing.filter((f) => f.id !== id);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export async function clearAllFingerprints() {
  await AsyncStorage.removeItem(STORAGE_KEY);
}

// ── CSV export ───────────────────────────────────────────────────────────────

function buildCSV(fingerprints) {
  if (!fingerprints.length) return '';

  // Collect all unique WiFi BSSIDs and BLE MACs across all records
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

    const wifiCols = wifiHeaders.map((k) => (wifiMap[k] !== undefined ? wifiMap[k] : ''));
    const bleCols = bleHeaders.map((k) => (bleMap[k] !== undefined ? bleMap[k] : ''));

    return [
      fp.id,
      `"${fp.location}"`,
      fp.timestamp,
      ...wifiCols,
      ...bleCols,
    ].join(',');
  });

  return [header, ...rows].join('\n');
}

export async function exportCSV(fingerprints) {
  const csv = buildCSV(fingerprints);

  if (Platform.OS === 'web') {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = CSV_FILENAME;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return CSV_FILENAME;
  }

  const path = FileSystem.documentDirectory + CSV_FILENAME;
  await FileSystem.writeAsStringAsync(path, csv, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(path, {
      mimeType: 'text/csv',
      dialogTitle: 'Export RSSI Fingerprints',
      UTI: 'public.comma-separated-values-text',
    });
  }
  return path;
}
