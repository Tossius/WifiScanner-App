# RSSI Fingerprint Collector Desktop

Windows Electron app for collecting WiFi/Bluetooth fingerprints with local JSON storage and CSV export.

## Requirements

- Node.js 18+
- Windows 10/11
- WiFi and Bluetooth enabled

## Install

```bash
npm install
```

## Run (Development)

```bash
npm run dev
```

This starts:
- Vite renderer on `http://localhost:5173`
- Electron shell loading that renderer

## Build Renderer

```bash
npm run build
```

## Package Windows App

```bash
npm run dist
```

Output is written to `desktop/release/`.

## Notes

- WiFi scanning is implemented with `node-wifi`.
- BLE scanning currently enumerates Bluetooth devices through PowerShell and returns placeholder RSSI values (`-100`) due shell API limitations on live RSSI.
- Fingerprints are stored in Electron `userData` as `fingerprints.json`.
