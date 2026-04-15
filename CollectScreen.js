import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Animated,
} from 'react-native';
import { useWifiScan, useBleScan } from './scanners';
import { saveFingerprint } from './storage';
import SignalBar from './SignalBar';

export default function CollectScreen({ onSaved }) {
  const [location, setLocation] = useState('');
  const [saving, setSaving] = useState(false);
  const [phase, setPhase] = useState('idle'); // idle | wifi | ble | done

  const wifi = useWifiScan();
  const ble = useBleScan();

  const pulseAnim = useRef(new Animated.Value(1)).current;

  const startPulse = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 700, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    ).start();
  };

  const stopPulse = () => {
    pulseAnim.stopAnimation();
    Animated.timing(pulseAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
  };

  const handleScan = async () => {
    if (!location.trim()) {
      Alert.alert('Location required', 'Please enter a location name before scanning.');
      return;
    }

    startPulse();

    // WiFi scan
    setPhase('wifi');
    const wifiResults = await wifi.scan();

    // BLE scan (4 seconds)
    setPhase('ble');
    await ble.scan(4000);
    const bleResults = ble.getResults();

    stopPulse();
    setPhase('done');
  };

  const handleSave = async () => {
    if (!location.trim()) return;
    setSaving(true);
    try {
      const entry = {
        id: Date.now().toString(),
        location: location.trim(),
        timestamp: new Date().toISOString(),
        wifi: wifi.results,
        ble: ble.results,
      };
      await saveFingerprint(entry);
      Alert.alert('Saved!', `Fingerprint for "${location.trim()}" saved successfully.`);
      setLocation('');
      setPhase('idle');
      onSaved?.();
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setSaving(false);
    }
  };

  const isScanning = wifi.scanning || ble.scanning;
  const hasResults = wifi.results.length > 0 || ble.results.length > 0;
  const canScan = wifi.supported && ble.supported;

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Collect Fingerprint</Text>
        <Text style={styles.subtitle}>Enter a location then scan for signals</Text>
      </View>

      {/* Location input */}
      <View style={styles.inputCard}>
        <Text style={styles.inputLabel}>LOCATION NAME</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Room 101, Corridor A..."
          placeholderTextColor="#4B5563"
          value={location}
          onChangeText={setLocation}
          editable={!isScanning}
          returnKeyType="done"
        />
      </View>

      {/* Scan button */}
      <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
        <TouchableOpacity
          style={[styles.scanBtn, isScanning && styles.scanBtnActive, !canScan && styles.scanBtnDisabled]}
          onPress={handleScan}
          disabled={isScanning || !canScan}
          activeOpacity={0.8}
        >
          {isScanning ? (
            <View style={styles.scanBtnContent}>
              <ActivityIndicator color="#0A0E1A" size="small" />
              <Text style={styles.scanBtnText}>
                {phase === 'wifi' ? 'Scanning WiFi...' : 'Scanning BLE...'}
              </Text>
            </View>
          ) : (
            <Text style={styles.scanBtnText}>{canScan ? ' Scan Now' : 'Scan unavailable on laptop/web'}</Text>
          )}
        </TouchableOpacity>
      </Animated.View>

      {!canScan && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{wifi.unsupportedMessage}</Text>
          <Text style={styles.errorText}>{ble.unsupportedMessage}</Text>
        </View>
      )}

      {/* Errors */}
      {(wifi.error || ble.error) && (
        <View style={styles.errorBox}>
          {wifi.error && <Text style={styles.errorText}>WiFi: {wifi.error}</Text>}
          {ble.error && <Text style={styles.errorText}>BLE: {ble.error}</Text>}
        </View>
      )}

      {/* Results */}
      {hasResults && (
        <>
          {/* WiFi results */}
          {wifi.results.length > 0 && (
            <View style={styles.resultCard}>
              <View style={styles.resultHeader}>
                <Text style={styles.resultTitle}>📶 WiFi Access Points</Text>
                <Text style={styles.resultCount}>{wifi.results.length} found</Text>
              </View>
              {wifi.results
                .sort((a, b) => b.level - a.level)
                .map((ap, i) => (
                  <SignalBar
                    key={`${ap.BSSID}-${i}`}
                    rssi={ap.level}
                    label={ap.SSID || '(Hidden)'}
                    sublabel={ap.BSSID}
                    type="wifi"
                  />
                ))}
            </View>
          )}

          {/* BLE results */}
          {ble.results.length > 0 && (
            <View style={styles.resultCard}>
              <View style={styles.resultHeader}>
                <Text style={styles.resultTitle}>🔵 BLE Devices</Text>
                <Text style={styles.resultCount}>{ble.results.length} found</Text>
              </View>
              {ble.results
                .sort((a, b) => b.rssi - a.rssi)
                .map((dev, i) => (
                  <SignalBar
                    key={`${dev.id}-${i}`}
                    rssi={dev.rssi}
                    label={dev.name}
                    sublabel={dev.id}
                    type="ble"
                  />
                ))}
            </View>
          )}

          {/* Save button */}
          <TouchableOpacity
            style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={saving}
            activeOpacity={0.8}
          >
            {saving ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.saveBtnText}>💾 Save Fingerprint</Text>
            )}
          </TouchableOpacity>
        </>
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0E1A',
    paddingHorizontal: 16,
  },
  header: {
    paddingTop: 24,
    paddingBottom: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#E8EAF0',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 4,
  },
  inputCard: {
    backgroundColor: '#111827',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  inputLabel: {
    fontSize: 10,
    color: '#4B5563',
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  input: {
    color: '#E8EAF0',
    fontSize: 16,
    fontWeight: '600',
    padding: 0,
  },
  scanBtn: {
    backgroundColor: '#00F5A0',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#00F5A0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  scanBtnActive: {
    backgroundColor: '#00C980',
  },
  scanBtnDisabled: {
    backgroundColor: '#6B7280',
  },
  scanBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  scanBtnText: {
    color: '#0A0E1A',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  errorBox: {
    backgroundColor: 'rgba(245,66,66,0.1)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(245,66,66,0.3)',
  },
  errorText: {
    color: '#F54242',
    fontSize: 12,
    lineHeight: 18,
  },
  resultCard: {
    backgroundColor: '#111827',
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  resultTitle: {
    color: '#E8EAF0',
    fontSize: 14,
    fontWeight: '700',
  },
  resultCount: {
    color: '#00F5A0',
    fontSize: 12,
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: '#1E3A5F',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,245,160,0.2)',
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    color: '#00F5A0',
    fontSize: 15,
    fontWeight: '700',
  },
});
