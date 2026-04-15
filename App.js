import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import CollectScreen from './CollectScreen';
import HistoryScreen from './HistoryScreen';

const TABS = [
  { key: 'collect', label: 'Collect', icon: '⚡' },
  { key: 'history', label: 'History', icon: '📋' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('collect');
  const [refreshKey, setRefreshKey] = useState(0);

  const handleSaved = () => {
    setRefreshKey((k) => k + 1);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#0A0E1A" />

      {/* App header */}
      <View style={styles.appHeader}>
        <View style={styles.logoRow}>
          <Text style={styles.appName}>RSSI Fingerprint Collecter</Text>
        </View>
        <Text style={styles.appTagline}>WiFi · BLE Signal Collector</Text>
      </View>

      {/* Screen */}
      <View style={styles.screen}>
        {activeTab === 'collect' && (
          <CollectScreen key={`collect-${refreshKey}`} onSaved={handleSaved} />
        )}
        {activeTab === 'history' && (
          <HistoryScreen key={`history-${refreshKey}`} />
        )}
      </View>

      {/* Tab bar */}
      <View style={styles.tabBar}>
        {TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tab, active && styles.tabActive]}
              onPress={() => setActiveTab(tab.key)}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabIcon, active && styles.tabIconActive]}>
                {tab.icon}
              </Text>
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                {tab.label}
              </Text>
              {active && <View style={styles.tabIndicator} />}
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#0A0E1A',
  },
  appHeader: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#00F5A0',
    shadowColor: '#00F5A0',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 4,
  },
  appName: {
    color: '#E8EAF0',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  appTagline: {
    color: '#4B5563',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1.5,
    marginLeft: 18,
    marginTop: 2,
  },
  screen: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#0D1220',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
    paddingBottom: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 4,
    position: 'relative',
  },
  tabActive: {},
  tabIcon: {
    fontSize: 20,
    marginBottom: 4,
    opacity: 0.4,
  },
  tabIconActive: {
    opacity: 1,
  },
  tabLabel: {
    color: '#4B5563',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  tabLabelActive: {
    color: '#00F5A0',
  },
  tabIndicator: {
    position: 'absolute',
    top: 0,
    left: '25%',
    right: '25%',
    height: 2,
    backgroundColor: '#00F5A0',
    borderRadius: 1,
    shadowColor: '#00F5A0',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 3,
  },
});
