import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { loadFingerprints, deleteFingerprint, exportCSV, clearAllFingerprints } from './storage';

function FingerprintCard({ item, onDelete }) {
  const [expanded, setExpanded] = useState(false);

  const wifiCount = item.wifi?.length ?? 0;
  const bleCount = item.ble?.length ?? 0;
  const date = new Date(item.timestamp);

  return (
    <View style={styles.card}>
      <TouchableOpacity onPress={() => setExpanded((e) => !e)} activeOpacity={0.8}>
        <View style={styles.cardHeader}>
          <View style={styles.cardInfo}>
            <Text style={styles.cardLocation}>{item.location}</Text>
            <Text style={styles.cardMeta}>
              {date.toLocaleDateString()} {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
            <View style={styles.badges}>
              <View style={[styles.badge, styles.wifiBadge]}>
                <Text style={styles.badgeText}>📶 {wifiCount} AP{wifiCount !== 1 ? 's' : ''}</Text>
              </View>
              <View style={[styles.badge, styles.bleBadge]}>
                <Text style={styles.badgeText}>🔵 {bleCount} BLE</Text>
              </View>
            </View>
          </View>
          <View style={styles.cardActions}>
            <Text style={styles.expandIcon}>{expanded ? '▲' : '▼'}</Text>
            <TouchableOpacity
              onPress={() =>
                Alert.alert('Delete', `Delete fingerprint for "${item.location}"?`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete', style: 'destructive', onPress: () => onDelete(item.id) },
                ])
              }
              style={styles.deleteBtn}
            >
              <Text style={styles.deleteBtnText}>✕</Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>

      {expanded && (
        <View style={styles.cardBody}>
          {(item.wifi || []).length > 0 && (
            <>
              <Text style={styles.sectionLabel}>WiFi Access Points</Text>
              {item.wifi.sort((a, b) => b.level - a.level).map((ap, i) => (
                <View key={i} style={styles.signalRow}>
                  <Text style={styles.signalName} numberOfLines={1}>{ap.SSID || '(Hidden)'}</Text>
                  <Text style={styles.signalRssi}>{ap.level} dBm</Text>
                </View>
              ))}
            </>
          )}
          {(item.ble || []).length > 0 && (
            <>
              <Text style={[styles.sectionLabel, { marginTop: 10 }]}>BLE Devices</Text>
              {item.ble.sort((a, b) => b.rssi - a.rssi).map((dev, i) => (
                <View key={i} style={styles.signalRow}>
                  <Text style={styles.signalName} numberOfLines={1}>{dev.name}</Text>
                  <Text style={styles.signalRssi}>{dev.rssi} dBm</Text>
                </View>
              ))}
            </>
          )}
        </View>
      )}
    </View>
  );
}

export default function HistoryScreen() {
  const [fingerprints, setFingerprints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await loadFingerprints();
    setFingerprints(data.reverse());
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (id) => {
    const updated = await deleteFingerprint(id);
    setFingerprints(updated.slice().reverse());
  };

  const handleExport = async () => {
    if (!fingerprints.length) {
      Alert.alert('No data', 'No fingerprints to export yet.');
      return;
    }
    setExporting(true);
    try {
      await exportCSV(fingerprints.slice().reverse());
    } catch (e) {
      Alert.alert('Export failed', e.message);
    } finally {
      setExporting(false);
    }
  };

  const handleClearAll = () => {
    Alert.alert('Clear all?', 'This will permanently delete all fingerprints.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete All',
        style: 'destructive',
        onPress: async () => {
          await clearAllFingerprints();
          setFingerprints([]);
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#00F5A0" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.title}>Fingerprints</Text>
          <Text style={styles.subtitle}>{fingerprints.length} record{fingerprints.length !== 1 ? 's' : ''} collected</Text>
        </View>
        <View style={styles.actions}>
          {fingerprints.length > 0 && (
            <>
              <TouchableOpacity style={styles.actionBtn} onPress={handleExport} disabled={exporting}>
                {exporting ? (
                  <ActivityIndicator size="small" color="#00F5A0" />
                ) : (
                  <Text style={styles.actionBtnText}>Export CSV</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, styles.dangerBtn]} onPress={handleClearAll}>
                <Text style={[styles.actionBtnText, styles.dangerText]}>Clear All</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>

      {fingerprints.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>📡</Text>
          <Text style={styles.emptyTitle}>No fingerprints yet</Text>
          <Text style={styles.emptySubtitle}>Go to the Collect tab to start scanning</Text>
        </View>
      ) : (
        <FlatList
          data={fingerprints}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <FingerprintCard item={item} onDelete={handleDelete} />
          )}
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0E1A',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0A0E1A',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    paddingBottom: 10,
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
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    maxWidth: 180,
  },
  actionBtn: {
    borderWidth: 1,
    borderColor: 'rgba(0,245,160,0.3)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: 'rgba(0,245,160,0.05)',
    minWidth: 44,
    alignItems: 'center',
  },
  actionBtnText: {
    color: '#00F5A0',
    fontSize: 12,
    fontWeight: '700',
  },
  dangerBtn: {
    borderColor: 'rgba(245,66,66,0.3)',
    backgroundColor: 'rgba(245,66,66,0.05)',
  },
  dangerText: {
    color: '#F54242',
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 80,
  },
  emptyIcon: {
    fontSize: 52,
    marginBottom: 16,
  },
  emptyTitle: {
    color: '#E8EAF0',
    fontSize: 18,
    fontWeight: '700',
  },
  emptySubtitle: {
    color: '#6B7280',
    fontSize: 13,
    marginTop: 6,
  },
  card: {
    backgroundColor: '#111827',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  cardHeader: {
    flexDirection: 'row',
    padding: 14,
    justifyContent: 'space-between',
  },
  cardInfo: {
    flex: 1,
  },
  cardLocation: {
    color: '#E8EAF0',
    fontSize: 15,
    fontWeight: '700',
  },
  cardMeta: {
    color: '#6B7280',
    fontSize: 11,
    marginTop: 3,
    fontFamily: 'monospace',
  },
  badges: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
  },
  badge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  wifiBadge: {
    backgroundColor: 'rgba(0,245,160,0.1)',
  },
  bleBadge: {
    backgroundColor: 'rgba(100,130,255,0.1)',
  },
  badgeText: {
    fontSize: 11,
    color: '#9CA3AF',
    fontWeight: '600',
  },
  cardActions: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  expandIcon: {
    color: '#4B5563',
    fontSize: 12,
  },
  deleteBtn: {
    padding: 4,
  },
  deleteBtnText: {
    color: '#4B5563',
    fontSize: 16,
    fontWeight: '700',
  },
  cardBody: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
    padding: 14,
  },
  sectionLabel: {
    color: '#4B5563',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  signalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  signalName: {
    color: '#9CA3AF',
    fontSize: 12,
    flex: 1,
  },
  signalRssi: {
    color: '#00F5A0',
    fontSize: 12,
    fontFamily: 'monospace',
    fontWeight: '700',
    marginLeft: 12,
  },
});
