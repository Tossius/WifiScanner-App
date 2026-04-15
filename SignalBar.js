import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

// Maps RSSI (-100 to 0) to 0-5 bars
function rssiToBars(rssi) {
  if (rssi >= -50) return 5;
  if (rssi >= -60) return 4;
  if (rssi >= -70) return 3;
  if (rssi >= -80) return 2;
  if (rssi >= -90) return 1;
  return 0;
}

function rssiToColor(rssi) {
  if (rssi >= -60) return '#00F5A0';
  if (rssi >= -75) return '#F5C400';
  return '#F54242';
}

export default function SignalBar({ rssi, label, sublabel, type = 'wifi' }) {
  const bars = rssiToBars(rssi);
  const color = rssiToColor(rssi);
  const totalBars = 5;

  return (
    <View style={styles.row}>
      <View style={styles.info}>
        <Text style={styles.label} numberOfLines={1}>{label}</Text>
        {sublabel ? <Text style={styles.sublabel} numberOfLines={1}>{sublabel}</Text> : null}
      </View>
      <View style={styles.right}>
        <Text style={[styles.rssiValue, { color }]}>{rssi} dBm</Text>
        <View style={styles.bars}>
          {Array.from({ length: totalBars }).map((_, i) => (
            <View
              key={i}
              style={[
                styles.bar,
                {
                  height: 4 + i * 3,
                  backgroundColor: i < bars ? color : 'rgba(255,255,255,0.1)',
                },
              ]}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  info: {
    flex: 1,
    marginRight: 12,
  },
  label: {
    color: '#E8EAF0',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  sublabel: {
    color: '#6B7280',
    fontSize: 11,
    marginTop: 2,
    fontFamily: 'monospace',
  },
  right: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 8,
  },
  rssiValue: {
    fontSize: 12,
    fontFamily: 'monospace',
    fontWeight: '700',
    alignSelf: 'center',
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    height: 18,
  },
  bar: {
    width: 5,
    borderRadius: 1,
  },
});
