import React, { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, Grid } from '@react-three/drei';
import { XR, createXRStore } from '@react-three/xr';
import { Activity, Thermometer, Gauge, Wrench, AlertTriangle, CheckCircle, Glasses } from 'lucide-react';
import { MachineTwin } from './MachineTwin';

const xrStore = createXRStore();

const INITIAL_TELEMETRY = {
  timestamp: '--:--:--',
  sensors: { temperature: 65.0, vibration: 1.2, pressure: 100.0, wear_percent: 15.0 },
  ai_prediction: { status: 'HEALTHY', risk_score: 2.0, estimated_rul_hours: 170.0, at_risk_component: 'None' }
};

export default function App() {
  const [telemetry, setTelemetry] = useState(INITIAL_TELEMETRY);
  const [connected, setConnected] = useState(false);
  const [selectedPart, setSelectedPart] = useState(null);

  useEffect(() => {
    const ws = new WebSocket('ws://localhost:8000/ws/telemetry');
    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onmessage = (event) => {
      setTelemetry(JSON.parse(event.data));
    };
    return () => ws.close();
  }, []);

  const triggerFault = async (type) => {
    await fetch(`http://localhost:8000/api/simulate-fault/${type}`, { method: 'POST' });
  };

  const scheduleMaintenance = async () => {
    await fetch('http://localhost:8000/api/maintenance/reset', { method: 'POST' });
    setSelectedPart(null);
  };

  const { sensors, ai_prediction } = telemetry;
  const isCritical = ai_prediction.status === 'CRITICAL';
  const isWarning = ai_prediction.status === 'WARNING';

  return (
    <div style={{ width: '100vw', height: '100vh', background: '#0f172a', color: 'white', fontFamily: 'system-ui, sans-serif', position: 'relative', overflow: 'hidden' }}>

      {/* Top Header Bar */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10, padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'linear-gradient(to bottom, rgba(15,23,42,0.95), transparent)' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700 }}>Industry 4.0 — Predictive Maintenance Twin</h1>
          <span style={{ fontSize: '12px', color: connected ? '#4ade80' : '#f87171' }}>
            ● {connected ? `Live Telemetry Connected (${telemetry.timestamp})` : 'Backend Disconnected — Start Uvicorn'}
          </span>
        </div>

        <button
          onClick={() => xrStore.enterVR()}
          style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#2563eb', color: 'white', border: 'none', padding: '10px 16px', borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }}
        >
          <Glasses size={18} /> Enter VR Mode
        </button>
      </div>

      {/* Left Telemetry & AI Prediction HUD */}
      <div style={{ position: 'absolute', top: 80, left: 24, zIndex: 10, width: '300px', display: 'flex', flexDirection: 'column', gap: '12px' }}>

        {/* AI Health Status Card */}
        <div style={{ background: 'rgba(30, 41, 59, 0.85)', backdropFilter: 'blur(8px)', padding: '16px', borderRadius: '12px', border: `1px solid ${isCritical ? '#ef4444' : isWarning ? '#f59e0b' : '#334155'}` }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '12px', color: '#94a3b8', textTransform: 'uppercase' }}>AI Health Status</span>
            {isCritical || isWarning ? <AlertTriangle size={18} color={isCritical ? '#ef4444' : '#f59e0b'} /> : <CheckCircle size={18} color="#4ade80" />}
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: isCritical ? '#ef4444' : isWarning ? '#f59e0b' : '#4ade80' }}>
            {ai_prediction.status}
          </div>
          <div style={{ marginTop: '12px', fontSize: '14px' }}>
            <div><strong>Est. Time Before Failure (RUL):</strong> {ai_prediction.estimated_rul_hours} hrs</div>
            <div><strong>Failure Probability:</strong> {ai_prediction.risk_score}%</div>
            <div><strong>At-Risk Part:</strong> {ai_prediction.at_risk_component}</div>
          </div>
        </div>

        {/* Live Sensors Card */}
        <div style={{ background: 'rgba(30, 41, 59, 0.85)', backdropFilter: 'blur(8px)', padding: '16px', borderRadius: '12px', border: '1px solid #334155', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <span style={{ fontSize: '12px', color: '#94a3b8', textTransform: 'uppercase' }}>Real-Time IoT Sensors</span>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Thermometer size={16} color="#f87171" /> Temperature</span>
            <strong>{sensors.temperature} °C</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Activity size={16} color="#fbbf24" /> Vibration</span>
            <strong>{sensors.vibration} mm/s</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Gauge size={16} color="#38bdf8" /> Pressure</span>
            <strong>{sensors.pressure} PSI</strong>
          </div>
        </div>

        {/* Demo Controls */}
        <div style={{ background: 'rgba(30, 41, 59, 0.85)', backdropFilter: 'blur(8px)', padding: '16px', borderRadius: '12px', border: '1px solid #334155', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '12px', color: '#94a3b8', textTransform: 'uppercase' }}>Demo & Maintenance Actions</span>
          <button onClick={() => triggerFault('BEARING_VIBRATION')} style={{ padding: '8px', background: '#7f1d1d', color: '#fecaca', border: '1px solid #ef4444', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}>
            Simulate Bearing Vibration Fault
          </button>
          <button onClick={() => triggerFault('OVERHEAT')} style={{ padding: '8px', background: '#78350f', color: '#fde68a', border: '1px solid #f59e0b', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}>
            Simulate Cooling Overheat
          </button>
          <button onClick={scheduleMaintenance} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '10px', background: '#15803d', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 700, marginTop: '4px' }}>
            <Wrench size={16} /> Schedule & Complete Maintenance
          </button>
        </div>
      </div>

      {/* Selected Part Inspector Toast */}
      {selectedPart && (
        <div style={{ position: 'absolute', bottom: 24, right: 24, zIndex: 10, background: '#1e293b', padding: '14px 18px', borderRadius: '10px', border: '1px solid #475569' }}>
          <strong>Selected Component:</strong> {selectedPart.replace('_', ' ')}
          <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px' }}>Click "Schedule & Complete Maintenance" to service this unit.</div>
        </div>
      )}

      {/* 3D & WebXR Canvas */}
      <Canvas shadows camera={{ position: [3.5, 2.8, 4.2], fov: 50 }}>
        <XR store={xrStore}>
          <color attach="background" args={['#0f172a']} />
          <ambientLight intensity={0.6} />
          <directionalLight position={[5, 8, 5]} intensity={1.5} castShadow />
          <Environment preset="warehouse" />
          <Grid infiniteGrid fadeDistance={20} cellColor="#1e293b" sectionColor="#334155" />
          <MachineTwin telemetry={telemetry} onSelectPart={setSelectedPart} />
          <OrbitControls makeDefault />
        </XR>
      </Canvas>
    </div>
  );
}
