import { useState, useEffect, useRef, useCallback } from 'react';
import { Platform, PermissionsAndroid, NativeModules, NativeEventEmitter } from 'react-native';

//WiFi scanning:Uses react-native-wifi-reborn (WiFiManager)
let WifiManager;
try {
  WifiManager = require('react-native-wifi-reborn').default;
} catch {
  WifiManager = null;
}

export function useWifiScan() {
  const [results, setResults] = useState([]);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState(null);

  const requestPermissions = async () => {
    if (Platform.OS === 'android') {
      const grants = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
      ]);
      return Object.values(grants).every((g) => g === PermissionsAndroid.RESULTS.GRANTED);
    }
    return true;
  };

  const scan = useCallback(async () => {
    setError(null);
    setScanning(true);
    try {
      const granted = await requestPermissions();
      if (!granted) throw new Error('Location permission denied — required for WiFi scanning.');

      if (!WifiManager) throw new Error('react-native-wifi-reborn not linked. Run: npx expo prebuild');

      //loadWifiList triggers an active scan and returns results
      const list = await WifiManager.loadWifiList();
      const parsed = (Array.isArray(list) ? list : JSON.parse(list)).map((ap) => ({
        SSID: ap.SSID || '',
        BSSID: ap.BSSID || '',
        level: ap.level ?? ap.RSSI ?? -100,
        frequency: ap.frequency || 0,
        capabilities: ap.capabilities || '',
      }));
      setResults(parsed);
      return parsed;
    } catch (e) {
      setError(e.message);
      return [];
    } finally {
      setScanning(false);
    }
  }, []);

  const supported = Platform.OS === 'android' && !!WifiManager;
  const unsupportedMessage =
    Platform.OS !== 'android'
      ? 'WiFi scanning is only available on Android devices.'
      : 'WiFi scanner module is unavailable in this build.';

  return { results, scanning, error, scan, supported, unsupportedMessage };
}

//BLE scanning: Uses react-native-ble-manager

let BleManager;
let bleEmitter;
try {
  BleManager = require('react-native-ble-manager').default;
  bleEmitter = new NativeEventEmitter(NativeModules.BleManager);
} catch {
  BleManager = null;
}

export function useBleScan() {
  const [results, setResults] = useState([]);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState(null);
  const discovered = useRef({});
  const listenerRef = useRef(null);

  const requestPermissions = async () => {
    if (Platform.OS === 'android') {
      const perms =
        Platform.Version >= 31
          ? [
              PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
              PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
              PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
            ]
          : [
              PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
            ];
      const grants = await PermissionsAndroid.requestMultiple(perms);
      return Object.values(grants).every((g) => g === PermissionsAndroid.RESULTS.GRANTED);
    }
    return true;
  };

  const scan = useCallback(async (durationMs = 4000) => {
    setError(null);
    discovered.current = {};
    setResults([]);

    try {
      const granted = await requestPermissions();
      if (!granted) throw new Error('Bluetooth permission denied.');
      if (!BleManager) throw new Error('react-native-ble-manager not linked. Run: npx expo prebuild');

      await BleManager.start({ showAlert: false });

      // Listen for discovered peripherals
      listenerRef.current = bleEmitter.addListener('BleManagerDiscoverPeripheral', (peripheral) => {
        discovered.current[peripheral.id] = {
          id: peripheral.id,
          name: peripheral.name || 'Unknown',
          rssi: peripheral.rssi,
        };
      });

      setScanning(true);
      await BleManager.scan([], durationMs / 1000, true);

      // Wait for scan to finish
      await new Promise((res) => setTimeout(res, durationMs + 200));

      await BleManager.stopScan();
    } catch (e) {
      setError(e.message);
    } finally {
      listenerRef.current?.remove();
      setScanning(false);
      const list = Object.values(discovered.current);
      setResults(list);
      return list;
    }
  }, []);

  // Capture results once scanning stops
  const getResults = () => Object.values(discovered.current);

  useEffect(() => {
    return () => {
      listenerRef.current?.remove();
      BleManager?.stopScan().catch(() => {});
    };
  }, []);

  const supported = Platform.OS === 'android' && !!BleManager;
  const unsupportedMessage =
    Platform.OS !== 'android'
      ? 'BLE scanning is only available on Android devices.'
      : 'BLE scanner module is unavailable in this build.';

  return { results, scanning, error, scan, getResults, supported, unsupportedMessage };
}
