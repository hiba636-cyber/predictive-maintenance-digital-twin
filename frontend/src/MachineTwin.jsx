import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';

export function MachineTwin({ telemetry, onSelectPart }) {
  const rotorRef = useRef();
  const { status, at_risk_component, estimated_rul_hours } = telemetry.ai_prediction;
  const { vibration } = telemetry.sensors;

  useFrame((_, delta) => {
    if (rotorRef.current) {
      rotorRef.current.rotation.x += delta * (2 + vibration * 0.8);
    }
  });

  const getPartColor = (partName, defaultColor) => {
    if (at_risk_component === partName) {
      return status === 'CRITICAL' ? '#ef4444' : '#f59e0b';
    }
    return defaultColor;
  };

  const getEmissive = (partName) => {
    if (at_risk_component === partName) {
      return status === 'CRITICAL' ? '#dc2626' : '#d97706';
    }
    return '#000000';
  };

  return (
    <group position={[0, 1.2, 0]}>
      {/* Base Pedestal */}
      <mesh position={[0, -0.75, 0]} receiveShadow>
        <boxGeometry args={[3.4, 0.3, 1.8]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Main Rotor Shaft */}
      <mesh
        ref={rotorRef}
        position={[0, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
        onClick={() => onSelectPart('Main_Rotor')}
      >
        <cylinderGeometry args={[0.35, 0.35, 3.2, 16]} />
        <meshStandardMaterial
          color={getPartColor('Main_Rotor', '#94a3b8')}
          emissive={getEmissive('Main_Rotor')}
          emissiveIntensity={0.6}
          metalness={0.85}
          roughness={0.2}
        />
      </mesh>

      {/* Bearing Assembly */}
      <mesh
        position={[-1.1, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
        onClick={() => onSelectPart('Bearing_Assembly')}
      >
        <cylinderGeometry args={[0.6, 0.6, 0.5, 24]} />
        <meshStandardMaterial
          color={getPartColor('Bearing_Assembly', '#475569')}
          emissive={getEmissive('Bearing_Assembly')}
          emissiveIntensity={0.8}
          metalness={0.6}
          roughness={0.4}
        />
      </mesh>

      {/* Cooling Unit */}
      <mesh
        position={[0.1, 0, 0]}
        onClick={() => onSelectPart('Cooling_Unit')}
      >
        <boxGeometry args={[1.2, 1.1, 1.1]} />
        <meshStandardMaterial
          color={getPartColor('Cooling_Unit', '#334155')}
          emissive={getEmissive('Cooling_Unit')}
          emissiveIntensity={0.8}
          metalness={0.5}
          roughness={0.5}
        />
      </mesh>

      {/* Pressure Valve */}
      <mesh
        position={[0.1, 0.85, 0]}
        onClick={() => onSelectPart('Pressure_Valve')}
      >
        <cylinderGeometry args={[0.2, 0.25, 0.6, 16]} />
        <meshStandardMaterial
          color={getPartColor('Pressure_Valve', '#0284c7')}
          emissive={getEmissive('Pressure_Valve')}
          emissiveIntensity={0.8}
          metalness={0.7}
          roughness={0.2}
        />
      </mesh>

      {/* Floating 3D Alert Tag */}
      {status !== 'HEALTHY' && (
        <Html position={[0, 1.5, 0]} center>
          <div style={{
            background: status === 'CRITICAL' ? 'rgba(220, 38, 38, 0.95)' : 'rgba(217, 119, 6, 0.95)',
            color: 'white',
            padding: '8px 14px',
            borderRadius: '8px',
            fontFamily: 'sans-serif',
            fontSize: '13px',
            fontWeight: 'bold',
            whiteSpace: 'nowrap',
            boxShadow: '0 4px 15px rgba(0,0,0,0.4)'
          }}>
            ⚠️ {status}: {at_risk_component.replace('_', ' ')} (RUL: {estimated_rul_hours}h)
          </div>
        </Html>
      )}
    </group>
  );
}
