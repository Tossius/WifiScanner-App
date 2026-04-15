# RSSI Fingerprint Collector Desktop

Windows Electron app for collecting WiFi/Bluetooth fingerprints with local JSON storage and CSV export.

## Requirements

- Node.js 18+
- Windows 10/11
- WiFi and Bluetooth enabled
- Python 3.10+ (`python` on PATH)
- Python package: `bleak` (for real BLE RSSI)

## Install

```bash
npm install
python -m pip install -r requirements.txt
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
- BLE scanning is implemented with Python `bleak` and returns real RSSI from BLE advertisements.
- Fingerprints are stored in Electron `userData` as `fingerprints.json`.
