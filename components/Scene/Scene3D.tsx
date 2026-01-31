'use client';

import { Canvas } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import { useRef, useState, Suspense, memo, useMemo, useCallback } from 'react';
import * as THREE from 'three';
import { useEquipmentStore, getFloorFromY, Equipment as StoreEquipment } from '@/store/equipmentStore';

// Re-export for compatibility
type EquipmentType = 'hvac' | 'chiller' | 'ahu' | 'pau' | 'exhaust' | 'cooling_tower' | 'elevator' | 'water';

// Equipment data is now managed by the store - removed static data

// Color scheme for equipment types
const getEquipmentColor = (type: EquipmentType): string => {
  switch (type) {
    case 'chiller': return '#3B82F6';      // Blue
    case 'cooling_tower': return '#8B5CF6'; // Purple
    case 'ahu': return '#06B6D4';           // Cyan
    case 'pau': return '#22C55E';           // Green
    case 'exhaust': return '#F97316';       // Orange
    case 'hvac': return '#14B8A6';          // Teal
    case 'elevator': return '#6366F1';      // Indigo
    case 'water': return '#0EA5E9';         // Sky
    default: return '#6B7280';
  }
};

// Size for each equipment type
const getEquipmentSize = (type: EquipmentType): [number, number, number] => {
  switch (type) {
    case 'chiller': return [0.8, 0.6, 0.5];
    case 'cooling_tower': return [0.7, 0.8, 0.7];
    case 'ahu': return [0.5, 0.4, 0.4];
    case 'pau': return [0.4, 0.35, 0.35];
    case 'exhaust': return [0.35, 0.3, 0.35];
    case 'elevator': return [0.5, 0.8, 0.5];
    case 'water': return [0.6, 0.8, 0.6];
    default: return [0.4, 0.3, 0.4];
  }
};

function Building() {
  return (
    <group>
      {[0, 1, 2, 3, 4].map((floor) => {
        const y = floor * 1.2 - 1;
        return (
          <group key={floor} position={[0, y, 0]}>
            {/* Floor plate */}
            <mesh receiveShadow>
              <boxGeometry args={[6, 0.1, 6]} />
              <meshStandardMaterial color="#3B82F6" transparent opacity={0.6} />
            </mesh>
            {/* Walls */}
            <mesh position={[0, 0.5, 3]} receiveShadow>
              <boxGeometry args={[6, 1, 0.1]} />
              <meshStandardMaterial color="#60A5FA" transparent opacity={0.3} />
            </mesh>
            <mesh position={[0, 0.5, -3]} receiveShadow>
              <boxGeometry args={[6, 1, 0.1]} />
              <meshStandardMaterial color="#60A5FA" transparent opacity={0.3} />
            </mesh>
            <mesh position={[3, 0.5, 0]} receiveShadow>
              <boxGeometry args={[0.1, 1, 6]} />
              <meshStandardMaterial color="#60A5FA" transparent opacity={0.3} />
            </mesh>
            <mesh position={[-3, 0.5, 0]} receiveShadow>
              <boxGeometry args={[0.1, 1, 6]} />
              <meshStandardMaterial color="#60A5FA" transparent opacity={0.3} />
            </mesh>
            {/* Floor edge glow */}
            <lineSegments position={[0, 0.05, 0]}>
              <edgesGeometry args={[new THREE.BoxGeometry(6, 0.1, 6)]} />
              <lineBasicMaterial color="#0EA5E9" />
            </lineSegments>
          </group>
        );
      })}
    </group>
  );
}

function EquipmentMarker({ equipment, onClick }: { equipment: StoreEquipment; onClick: () => void }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const baseColor = getEquipmentColor(equipment.type);
  // Show different colors based on status and isOn state
  const statusColor = !equipment.isOn ? '#4B5563' : // Gray when OFF
    equipment.status === 'online' ? baseColor :
      equipment.status === 'warning' ? '#F59E0B' : '#EF4444';
  const size = getEquipmentSize(equipment.type);
  const opacity = equipment.isOn ? 1 : 0.4; // Dim when OFF

  return (
    <group position={equipment.position}>
      <mesh
        ref={meshRef}
        castShadow
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
        onClick={onClick}
      >
        <boxGeometry args={size} />
        <meshStandardMaterial
          color={statusColor}
          emissive={statusColor}
          emissiveIntensity={hovered ? 0.8 : (equipment.isOn ? 0.3 : 0.1)}
          roughness={0.3}
          metalness={0.7}
          transparent
          opacity={opacity}
        />
      </mesh>
      {(equipment.status === 'warning' || equipment.status === 'critical') && (
        <pointLight position={[0, 0, 0]} color={statusColor} intensity={0.5} distance={2} />
      )}
      {hovered && (
        <>
          <mesh position={[0, -size[1] / 2 - 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.3, 0.5, 32]} />
            <meshBasicMaterial color={statusColor} transparent opacity={0.5} />
          </mesh>
          <Text
            position={[0, size[1] / 2 + 0.3, 0]}
            fontSize={0.15}
            color="white"
            anchorX="center"
            anchorY="middle"
          >
            {equipment.name}
          </Text>
        </>
      )}
    </group>
  );
}

// Memoize EquipmentMarker to prevent re-render when power values change but equipment state stays same
const MemoizedEquipmentMarker = memo(EquipmentMarker, (prev, next) => {
  // Only re-render if these properties change (not power which fluctuates)
  return prev.equipment.id === next.equipment.id &&
    prev.equipment.isOn === next.equipment.isOn &&
    prev.equipment.status === next.equipment.status;
});

// getFloorFromY is now imported from store

function SceneContent({ onEquipmentClick, selectedFloor }: { onEquipmentClick?: (equip: any) => void; selectedFloor: string }) {
  // Get equipment from store
  const { equipmentList } = useEquipmentStore();

  const handleClick = (equipment: StoreEquipment) => {
    if (onEquipmentClick) {
      const floor = getFloorFromY(equipment.position[1]);

      // Use real power from store, add realistic sensor values
      const data: any = {
        id: equipment.id,
        name: equipment.name,
        type: equipment.type,
        floor,
        status: equipment.status,
        isOn: equipment.isOn,
        power: equipment.power,
      };

      // Add sensor data based on equipment type (these still fluctuate)
      switch (equipment.type) {
        case 'chiller':
          data.capacity = 500;
          data.chwst = equipment.isOn ? 6 + Math.random() * 2 : 25;
          data.chwrt = equipment.isOn ? 12 + Math.random() * 2 : 25;
          data.cop = equipment.isOn ? 5.5 + Math.random() * 0.5 : 0;
          data.load = equipment.isOn ? 60 + Math.random() * 30 : 0;
          break;

        case 'cooling_tower':
          data.waterTempIn = equipment.isOn ? 35 + Math.random() * 3 : 30;
          data.waterTempOut = equipment.isOn ? 30 + Math.random() * 2 : 30;
          data.fanSpeed = equipment.isOn ? 70 + Math.random() * 20 : 0;
          break;

        case 'ahu':
          data.sat = equipment.isOn ? 14 + Math.random() * 2 : 25;
          data.rat = equipment.isOn ? 24 + Math.random() * 2 : 25;
          data.fanSpeed = equipment.isOn ? 60 + Math.random() * 30 : 0;
          data.filterStatus = 70 + Math.random() * 25;
          data.airflow = equipment.isOn ? 8000 + Math.random() * 2000 : 0;
          break;

        case 'pau':
          data.freshAirFlow = equipment.isOn ? 2000 + Math.random() * 1000 : 0;
          data.co2Level = 400 + Math.random() * 200;
          data.humidity = 50 + Math.random() * 20;
          break;

        case 'exhaust':
          data.airflow = equipment.isOn ? 3000 + Math.random() * 1000 : 0;
          data.fanSpeed = equipment.isOn ? 50 + Math.random() * 40 : 0;
          break;

        case 'elevator':
          data.currentFloor = Math.floor(Math.random() * 8);
          data.direction = Math.random() > 0.5 ? 'up' : 'down';
          data.occupancy = Math.floor(Math.random() * 8);
          break;

        case 'water':
          data.level = 30 + Math.random() * 50;
          data.pumpStatus = equipment.isOn ? 'running' : 'standby';
          break;

        default:
          data.temp = 24 + Math.random() * 2;
          data.setPoint = 24;
      }

      onEquipmentClick(data);
    }
  };

  // Memoize filtered equipment list to prevent re-filtering on every render
  const filteredEquipment = useMemo(() => {
    return selectedFloor === 'ALL'
      ? equipmentList
      : equipmentList.filter((eq: StoreEquipment) => getFloorFromY(eq.position[1]) === selectedFloor);
  }, [equipmentList, selectedFloor]);

  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight
        position={[10, 10, 5]}
        intensity={1}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      <pointLight position={[-10, 10, -10]} intensity={0.3} />
      <OrbitControls
        enablePan
        enableZoom
        enableRotate
        minDistance={5}
        maxDistance={25}
        maxPolarAngle={Math.PI / 2.2}
      />
      <Building />
      {filteredEquipment.map((equipment) => (
        <MemoizedEquipmentMarker
          key={equipment.id}
          equipment={equipment}
          onClick={() => handleClick(equipment)}
        />
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.5, 0]} receiveShadow>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color="#0F172A" opacity={0.8} transparent />
      </mesh>
      <gridHelper args={[20, 20, '#0D9488', '#1E293B']} position={[0, -1.45, 0]} />
    </>
  );
}

export default function Scene3D({ onEquipmentClick, selectedFloor = 'ALL' }: { onEquipmentClick?: (equip: any) => void; selectedFloor?: string }) {
  return (
    <div style={{ width: '100%', height: '100%', background: '#0F172A' }}>
      <Canvas
        shadows
        camera={{ position: [10, 8, 10], fov: 50 }}
        gl={{ antialias: true, alpha: false }}
        style={{ width: '100%', height: '100%' }}
      >
        <color attach="background" args={['#0F172A']} />
        <fog attach="fog" args={['#0F172A', 18, 35]} />
        <Suspense fallback={null}>
          <SceneContent onEquipmentClick={onEquipmentClick} selectedFloor={selectedFloor} />
        </Suspense>
      </Canvas>
    </div>
  );
}
