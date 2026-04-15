import React, { useEffect, useMemo, useState } from 'react';

function SignalRow({ label, sublabel, rssi }) {
  const width = `${Math.max(10, Math.min(100, rssi + 100))}%`;
  return (
    <div className="signal-row">
      <div>
        <div className="signal-label">{label || '(Unknown)'}</div>
        <div className="signal-sub">{sublabel}</div>
      </div>
      <div className="signal-right">
        <div className="signal-rssi">{rssi} dBm</div>
        <div className="signal-bar-bg">
          <div className="signal-bar-fill" style={{ width }} />
        </div>
      </div>
    </div>
  );
}

function CollectTab({ onSaved }) {
  const [location, setLocation] = useState('');
  const [wifi, setWifi] = useState([]);
  const [ble, setBle] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleScan = async () => {
    if (!location.trim()) {
      setError('Please enter a location before scanning.');
      return;
    }
    setLoading(true);
    setError('');

    const [wifiRes, bleRes] = await Promise.all([
      window.desktopApi.scanWifi(),
      window.desktopApi.scanBle(4000)
    ]);

    if (!wifiRes.ok || !bleRes.ok) {
      setError([wifiRes.error, bleRes.error].filter(Boolean).join(' | '));
    }

    setWifi(wifiRes.data || []);
    setBle(bleRes.data || []);
    setLoading(false);
  };

  const handleSave = async () => {
    if (!location.trim()) return;
    const entry = {
      id: Date.now().toString(),
      location: location.trim(),
      timestamp: new Date().toISOString(),
      wifi,
      ble
    };
    await window.desktopApi.saveFingerprint(entry);
    setLocation('');
    setWifi([]);
    setBle([]);
    onSaved();
  };

  const canSave = wifi.length > 0 || ble.length > 0;

  return (
    <div className="panel">
      <h2>Collect Fingerprint</h2>
      <p className="muted">Capture Windows WiFi and BLE RSSI values for a location.</p>

      <label className="label">LOCATION</label>
      <input
        className="input"
        value={location}
        onChange={(e) => setLocation(e.target.value)}
        placeholder="e.g. Room 101"
      />

      <div className="actions">
        <button onClick={handleScan} disabled={loading} className="btn btn-primary">
          {loading ? 'Scanning...' : 'Scan WiFi + BLE'}
        </button>
        <button onClick={handleSave} disabled={!canSave} className="btn">
          Save Fingerprint
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="results-grid">
        <div className="card">
          <div className="card-title">WiFi ({wifi.length})</div>
          <div className="card-list">
            {wifi
              .slice()
              .sort((a, b) => b.level - a.level)
              .map((ap, idx) => (
                <SignalRow key={`${ap.BSSID}-${idx}`} label={ap.SSID} sublabel={ap.BSSID} rssi={ap.level} />
              ))}
          </div>
        </div>
        <div className="card">
          <div className="card-title">BLE ({ble.length})</div>
          <div className="card-list">
            {ble
              .slice()
              .sort((a, b) => b.rssi - a.rssi)
              .map((dev, idx) => (
                <SignalRow key={`${dev.id}-${idx}`} label={dev.name} sublabel={dev.id} rssi={dev.rssi} />
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function HistoryTab({ refreshSignal }) {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const data = await window.desktopApi.loadFingerprints();
      setItems((data || []).slice().reverse());
      setError('');
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    load();
  }, [refreshSignal]);

  const handleDelete = async (id) => {
    const updated = await window.desktopApi.deleteFingerprint(id);
    setItems(updated.slice().reverse());
  };

  const handleClear = async () => {
    await window.desktopApi.clearAllFingerprints();
    setItems([]);
  };

  const handleExport = async () => {
    const response = await window.desktopApi.exportCsv(items.slice().reverse());
    if (!response.cancelled) alert(`CSV exported: ${response.path}`);
  };

  return (
    <div className="panel">
      <h2>History</h2>
      <p className="muted">{items.length} fingerprint record(s)</p>

      <div className="actions">
        <button className="btn btn-primary" onClick={handleExport} disabled={!items.length}>
          Export CSV
        </button>
        <button className="btn btn-danger" onClick={handleClear} disabled={!items.length}>
          Clear All
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="history-list">
        {items.map((item) => (
          <div className="history-item" key={item.id}>
            <div>
              <div className="signal-label">{item.location}</div>
              <div className="signal-sub">
                {new Date(item.timestamp).toLocaleString()} | WiFi {item.wifi?.length || 0} | BLE {item.ble?.length || 0}
              </div>
            </div>
            <button className="btn btn-small" onClick={() => handleDelete(item.id)}>
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState('collect');
  const [savedAt, setSavedAt] = useState(0);
  const title = useMemo(() => (tab === 'collect' ? 'Collect' : 'History'), [tab]);

  return (
    <div className="layout">
      <header className="header">
        <h1>RSSI Fingerprint Collector Desktop</h1>
        <div className="muted">Windows native WiFi/BLE scan workflow</div>
      </header>

      <nav className="tabs">
        <button className={`tab ${tab === 'collect' ? 'active' : ''}`} onClick={() => setTab('collect')}>
          Collect
        </button>
        <button className={`tab ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>
          History
        </button>
      </nav>

      <main>
        {tab === 'collect' ? (
          <CollectTab onSaved={() => setSavedAt(Date.now())} />
        ) : (
          <HistoryTab refreshSignal={savedAt} />
        )}
      </main>

      <footer className="footer">{title} view</footer>
    </div>
  );
}
