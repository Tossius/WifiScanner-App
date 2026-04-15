# RSSI Fingerprint Collector

A React Native / Expo app for collecting WiFi and BLE RSSI fingerprints with CSV export.

---

## Features

- WiFi scanning — scans all visible access points, records SSID, BSSID, and RSSI (dBm)
- BLE scanning — discovers nearby Bluetooth LE devices, records MAC, name, and RSSI
- Manual location labels — name each fingerprint collection point
- Persistent storage — fingerprints saved locally via AsyncStorage
- CSV export — wide-format CSV where each AP/BLE device is a column
- Delete / Clear All — manage your fingerprint database on-device

---

## CSV Format

The exported CSV uses a **wide format** ideal for ML pipelines:

```
id,location,timestamp,wifi_AA:BB:CC:DD:EE:FF_MyNetwork,ble_AA:BB:CC:DD:EE:FF,...
1,Room 101,2024-01-01T10:00:00Z,-65,-72,...
```

- Each WiFi AP column: `wifi_{BSSID}_{SSID}`
- Each BLE device column: `ble_{MAC}`
- Missing values (AP not seen at a location) are left blank.

---

## Setup

### 1. Prerequisites

- Node.js 18+
- Expo CLI: `npm install -g expo-cli`
- Android device or emulator with Location, WiFi, and Bluetooth ON

### 2. Install dependencies

```bash
npm install
```

### 3. Prebuild (required — native modules cannot run in Expo Go)

```bash
npx expo prebuild --platform android
```

### 4. Run on device

```bash
npx expo run:android
```

### 5. Run on laptop (web)

```bash
npm run web
```

Then open the local URL shown by Expo (usually `http://localhost:19006`).

> Note:
> - On laptop/web, WiFi and BLE hardware scanning is disabled.
> - You can still use the UI, view history, and export CSV.

### 6. Run as Windows desktop app (Electron)

Install desktop dependencies:

```bash
cd desktop
npm install
```

Run desktop app in development mode:

```bash
npm run dev
```

Build desktop renderer:

```bash
npm run build
```

Package a Windows installer:

```bash
npm run dist
```

Desktop notes:
- WiFi scan uses Windows network APIs through Node (`node-wifi`).
- BLE scan enumerates Windows Bluetooth devices through PowerShell APIs.
- BLE RSSI values are currently best-effort placeholders (`-100`) because the shell API does not expose live signal strength directly.

Or build an APK with EAS:

```bash
eas build --platform android --profile preview
```

---

## Android Permissions Required

| Permission             | Purpose                          |
|------------------------|----------------------------------|
| ACCESS_FINE_LOCATION   | Required for WiFi & BLE scanning |
| ACCESS_COARSE_LOCATION | Required for WiFi scanning       |
| BLUETOOTH_SCAN         | BLE scanning (Android 12+)       |
| BLUETOOTH_CONNECT      | BLE device info (Android 12+)    |
| ACCESS_WIFI_STATE      | Read WiFi scan results           |
| CHANGE_WIFI_STATE      | Trigger active WiFi scan         |

All permissions are requested at runtime on first scan.

---

## Project Structure

```
rssi-fingerprint-collector/
├── App.js                    # Root app with tab navigation
├── CollectScreen.js          # WiFi + BLE scan & save UI
├── HistoryScreen.js          # View, expand, delete, export
├── SignalBar.js              # Reusable RSSI signal bar widget
├── scanners.js               # useWifiScan + useBleScan hooks
├── storage.js                # AsyncStorage + CSV export helpers
├── desktop/                  # Electron desktop app (Windows)
├── app.json                  # Expo config + Android permissions
└── package.json
```

---

## Tips for Good Fingerprints

1. Collect multiple samples per location and average them — RSSI varies moment to moment
2. Hold the phone consistently (same orientation, same height) at each point
3. Stand still during scanning
4. BLE scan takes ~4 seconds — be patient
5. More access points visible = better downstream positioning accuracy
