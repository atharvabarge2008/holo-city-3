import { useRef, useState, Suspense, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, Grid, Text, Html } from '@react-three/drei';
import * as THREE from 'three';
import { Building, TerrainCell } from '@/types';
import { riskColor } from '@/lib/utils';

// --- Individual Building ---
interface BuildingMeshProps {
  building: Building;
  floodData?: TerrainCell[];
  selected: boolean;
  onSelect: (b: Building) => void;
  showLabels: boolean;
}

function BuildingMesh({ building, floodData, selected, onSelect, showLabels }: BuildingMeshProps) {
  const meshRef = useRef<THREE.Mesh>(null!);
  const [hovered, setHovered] = useState(false);

  // Convert lat/lng to scene coordinates (city center ~51.505, -0.09)
  const LAT_CENTER = 51.505, LNG_CENTER = -0.09;
  const SCALE = 8000;
  const x = (building.lng - LNG_CENTER) * SCALE;
  const z = -(building.lat - LAT_CENTER) * SCALE;
  const height = building.floors * 3.5;
  const halfH = height / 2;

  // Building width based on type
  const size = {
    government: 10, healthcare: 12, commercial: 8,
    residential: 7, education: 14, infrastructure: 6,
    transport: 9, emergency: 7, recreation: 8,
  }[building.type] || 7;

  // Check flood depth at building location
  const LAT_MIN = 51.498, LAT_MAX = 51.510;
  const LNG_MIN = -0.098, LNG_MAX = -0.086;
  const bx = Math.floor((building.lat - LAT_MIN) / (LAT_MAX - LAT_MIN) * 24);
  const by = Math.floor((building.lng - LNG_MIN) / (LNG_MAX - LNG_MIN) * 24);
  const floodCell = floodData?.find(c => c.x === bx && c.y === by);
  const floodDepth = floodCell?.water_depth_m || 0;

  // Material color
  const baseColor = selected ? '#22d3ee'
    : hovered ? '#60a5fa'
    : {
        government: '#4a6fa5',
        healthcare: '#4a9b7f',
        commercial: '#5a5f7a',
        residential: '#6b7280',
        education: '#7c6d8a',
        infrastructure: '#8b7355',
        transport: '#5b8fa8',
        emergency: '#c0392b',
        recreation: '#4a7c59',
      }[building.type] || '#5a6070';

  const emissiveIntensity = selected ? 0.4 : hovered ? 0.2 : floodDepth > 0.1 ? 0.1 : 0;
  const emissiveColor = floodDepth > 0.1 ? '#3b82f6' : (selected ? '#22d3ee' : '#60a5fa');

  useFrame((_, delta) => {
    if (selected && meshRef.current) {
      meshRef.current.rotation.y += delta * 0.3;
    }
  });

  return (
    <group position={[x, 0, z]}>
      {/* Foundation */}
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[size + 0.5, 0.5, size + 0.5]} />
        <meshStandardMaterial color="#2a2a35" />
      </mesh>

      {/* Main building */}
      <mesh
        ref={meshRef}
        position={[0, halfH + 0.5, 0]}
        onPointerOver={e => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHovered(false); document.body.style.cursor = ''; }}
        onClick={e => { e.stopPropagation(); onSelect(building); }}
        castShadow
      >
        <boxGeometry args={[size, height, size]} />
        <meshStandardMaterial
          color={baseColor}
          emissive={emissiveColor}
          emissiveIntensity={emissiveIntensity}
          roughness={0.6}
          metalness={0.2}
        />
      </mesh>

      {/* Windows (emissive planes on each face) */}
      {height > 20 && [0, 1, 2, 3].map(face => {
        const angle = face * Math.PI / 2;
        const wx = Math.sin(angle) * (size / 2 + 0.01);
        const wz = Math.cos(angle) * (size / 2 + 0.01);
        return (
          <mesh key={face} position={[wx, halfH + 0.5, wz]} rotation={[0, angle, 0]}>
            <planeGeometry args={[size * 0.7, height * 0.6]} />
            <meshStandardMaterial
              color="#0a1628"
              emissive="#22d3ee"
              emissiveIntensity={0.08}
              transparent opacity={0.8}
            />
          </mesh>
        );
      })}

      {/* Flood water overlay */}
      {floodDepth > 0.02 && (
        <mesh position={[0, Math.min(floodDepth * 10, height) + 0.5, 0]}>
          <boxGeometry args={[size + 2, Math.min(floodDepth * 10, height), size + 2]} />
          <meshStandardMaterial
            color="#3b82f6"
            transparent
            opacity={Math.min(0.6, floodDepth * 2)}
          />
        </mesh>
      )}

      {/* Risk indicator on roof */}
      {building.risk_score > 0.3 && (
        <mesh position={[0, height + 1, 0]}>
          <sphereGeometry args={[0.6, 8, 8]} />
          <meshStandardMaterial
            color={riskColor(building.risk_score)}
            emissive={riskColor(building.risk_score)}
            emissiveIntensity={0.5}
          />
        </mesh>
      )}

      {/* Label */}
      {(showLabels || selected) && (
        <Html position={[0, height + 3, 0]} center distanceFactor={80}>
          <div className="bg-graphite-900/90 border border-white/10 rounded px-2 py-1 text-xs text-white whitespace-nowrap pointer-events-none">
            {building.name}
          </div>
        </Html>
      )}
    </group>
  );
}

// --- Roads ---
function Roads({ nodes, edges }: { nodes: any[]; edges: any[] }) {
  const lines = useMemo(() => {
    const LAT_CENTER = 51.505, LNG_CENTER = -0.09;
    const SCALE = 8000;
    const nodeMap: Record<number, [number, number, number]> = {};
    for (const n of nodes) {
      nodeMap[n.id] = [
        (n.lng - LNG_CENTER) * SCALE,
        0.1,
        -(n.lat - LAT_CENTER) * SCALE,
      ];
    }
    return edges.map(e => ({
      id: e.id,
      from: nodeMap[e.from_node],
      to: nodeMap[e.to_node],
      blocked: e.blocked,
      flood_risk: e.flood_risk,
    })).filter(l => l.from && l.to);
  }, [nodes, edges]);

  return (
    <>
      {lines.map(line => {
        if (!line.from || !line.to) return null;
        const points = [
          new THREE.Vector3(...line.from),
          new THREE.Vector3(...line.to),
        ];
        const geo = new THREE.BufferGeometry().setFromPoints(points);
        const color = line.blocked ? '#dc2626' : line.flood_risk > 0 ? '#3b82f6' : '#1e2535';
        const lineMat = new THREE.LineBasicMaterial({ color });
        const lineObj = new THREE.Line(geo, lineMat);
        return <primitive key={line.id} object={lineObj} />;
      })}
    </>
  );
}

// --- Terrain Flood Overlay ---
function FloodOverlay({ cells }: { cells: TerrainCell[] }) {
  return (
    <>
      {cells.filter(c => c.water_depth_m > 0.01).map(c => {
        const GRID = 25;
        const EXTENT = 100;
        const x = (c.x / (GRID - 1) - 0.5) * EXTENT * 2;
        const z = (c.y / (GRID - 1) - 0.5) * EXTENT * 2;
        const depth = Math.min(c.water_depth_m * 15, 8);
        const opacity = Math.min(0.65, 0.1 + c.water_depth_m * 1.5);
        return (
          <mesh key={`${c.x}-${c.y}`} position={[x, depth / 2 + 0.1, z]}>
            <boxGeometry args={[EXTENT * 2 / GRID, depth, EXTENT * 2 / GRID]} />
            <meshStandardMaterial color="#3b82f6" transparent opacity={opacity} />
          </mesh>
        );
      })}
    </>
  );
}

// --- Route Path ---
function RoutePath({ coords }: { coords: Array<{ lat: number; lng: number }> }) {
  const LAT_CENTER = 51.505, LNG_CENTER = -0.09, SCALE = 8000;
  const points = coords.map(c => new THREE.Vector3(
    (c.lng - LNG_CENTER) * SCALE, 1.5, -(c.lat - LAT_CENTER) * SCALE
  ));
  if (points.length < 2) return null;
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({ color: '#22d3ee' });
  const obj = new THREE.Line(geo, mat);
  return <primitive object={obj} />;
}

// --- Main Scene ---
interface CitySceneProps {
  buildings: Building[];
  roadNodes?: any[];
  roadEdges?: any[];
  floodData?: TerrainCell[];
  routeCoords?: Array<{ lat: number; lng: number }>;
  selectedBuilding: Building | null;
  onSelectBuilding: (b: Building | null) => void;
  showLabels: boolean;
  showFlood: boolean;
  showRoads: boolean;
}

export default function CityScene({
  buildings, roadNodes = [], roadEdges = [], floodData = [],
  routeCoords = [], selectedBuilding, onSelectBuilding, showLabels, showFlood, showRoads,
}: CitySceneProps) {
  return (
    <Canvas
      shadows
      camera={{ position: [80, 100, 120], fov: 45 }}
      gl={{ antialias: true, powerPreference: 'default' }}
      style={{ background: '#050a1a' }}
      onClick={() => onSelectBuilding(null)}
    >
      <Suspense fallback={null}>
        {/* Lighting */}
        <ambientLight intensity={0.4} />
        <directionalLight
          position={[100, 200, 100]}
          intensity={1.2}
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        <pointLight position={[0, 50, 0]} intensity={0.3} color="#22d3ee" />

        {/* Ground plane */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[260, 260]} />
          <meshStandardMaterial color="#0d1520" roughness={0.9} />
        </mesh>

        {/* Grid overlay */}
        <Grid
          position={[0, 0.05, 0]}
          args={[260, 260]}
          cellSize={8}
          cellThickness={0.3}
          cellColor="#1a2535"
          sectionSize={40}
          sectionThickness={0.5}
          sectionColor="#22d3ee"
          fadeDistance={300}
          fadeStrength={1}
        />

        {/* Roads */}
        {showRoads && roadNodes.length > 0 && (
          <Roads nodes={roadNodes} edges={roadEdges} />
        )}

        {/* Flood overlay */}
        {showFlood && <FloodOverlay cells={floodData} />}

        {/* Route path */}
        {routeCoords.length > 1 && <RoutePath coords={routeCoords} />}

        {/* Buildings */}
        {buildings.map(b => (
          <BuildingMesh
            key={b.id}
            building={b}
            floodData={floodData}
            selected={selectedBuilding?.id === b.id}
            onSelect={onSelectBuilding}
            showLabels={showLabels}
          />
        ))}

        {/* Parks (green areas in the center) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]} receiveShadow>
          <circleGeometry args={[20, 32]} />
          <meshStandardMaterial color="#0f2a1a" roughness={1} />
        </mesh>

        <OrbitControls
          enablePan enableZoom enableRotate
          minDistance={20}
          maxDistance={350}
          maxPolarAngle={Math.PI / 2.1}
        />
      </Suspense>
    </Canvas>
  );
}
