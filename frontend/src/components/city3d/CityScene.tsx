import { useRef, useState, Suspense, useMemo, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Grid, Html } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Building, TerrainCell } from '@/types';
import { riskColor } from '@/lib/utils';

// ─── Coordinate system ────────────────────────────────────────────────────────
// City spans ~lat 51.498–51.510 (Δ=0.012°) × lng -0.098–-0.084 (Δ=0.014°)
// SCALE 14000 → ~168 units wide × ~168 units deep — a proper dense city block
const LAT_CENTER = 51.504;
const LNG_CENTER = -0.091;
const SCALE = 14000;

function latLngToXZ(lat: number, lng: number): [number, number] {
  return [
    (lng - LNG_CENTER) * SCALE,
    -(lat - LAT_CENTER) * SCALE,
  ];
}

// ─── Procedural city data ─────────────────────────────────────────────────────
// Generate a dense grid of background buildings so the city looks full.
// These are purely visual filler and not wired to any data.
interface ProceduralBuilding {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  color: string;
}

function generateProceduralCity(): ProceduralBuilding[] {
  const buildings: ProceduralBuilding[] = [];
  const rng = mulberry32(42); // deterministic PRNG

  // 8×8 city blocks, each block 28×28 units with 6-unit roads between
  const BLOCK = 28;
  const ROAD = 7;
  const STEP = BLOCK + ROAD;
  const COLS = 8, ROWS = 8;
  const OFFSET_X = -(COLS * STEP) / 2;
  const OFFSET_Z = -(ROWS * STEP) / 2;

  const ZONE_COLORS = [
    // downtown core (center blocks) — tall glass towers
    '#3d4a6b', '#4a5570', '#3a4560', '#445065',
    // mid-ring — commercial
    '#4a5060', '#525868', '#484f5d', '#505662',
    // outer — residential
    '#5a5f70', '#585e6e', '#545a68', '#565c6a',
  ];

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const blockX = OFFSET_X + col * STEP + BLOCK / 2;
      const blockZ = OFFSET_Z + row * STEP + BLOCK / 2;

      // Distance from center → determines density and height
      const dx = col - (COLS - 1) / 2;
      const dz = row - (ROWS - 1) / 2;
      const distFromCenter = Math.sqrt(dx * dx + dz * dz);
      const isCore = distFromCenter < 2.5;
      const isMid = distFromCenter < 4.5;

      // Number of buildings per block
      const count = isCore ? 3 : isMid ? 4 : 5;

      for (let b = 0; b < count; b++) {
        const margin = 1.5;
        const bx = blockX - BLOCK / 2 + margin + rng() * (BLOCK - margin * 2);
        const bz = blockZ - BLOCK / 2 + margin + rng() * (BLOCK - margin * 2);

        let w, d, h: number;
        if (isCore) {
          w = 6 + rng() * 6;
          d = 6 + rng() * 6;
          h = 60 + rng() * 100; // skyscrapers 60-160
        } else if (isMid) {
          w = 7 + rng() * 7;
          d = 7 + rng() * 7;
          h = 20 + rng() * 50;
        } else {
          w = 8 + rng() * 8;
          d = 8 + rng() * 8;
          h = 8 + rng() * 25;
        }

        const colorIdx = Math.floor(rng() * ZONE_COLORS.length);
        buildings.push({
          id: `proc_${row}_${col}_${b}`,
          x: bx, z: bz, w, d, h,
          color: ZONE_COLORS[colorIdx],
        });
      }
    }
  }
  return buildings;
}

function mulberry32(seed: number) {
  let s = seed;
  return () => {
    s |= 0; s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = t + Math.imul(t ^ (t >>> 7), 61 | t) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ─── Procedural City Mesh ─────────────────────────────────────────────────────
// Use instanced mesh for performance on iGPU
function ProceduralCityBlocks() {
  const procBuildings = useMemo(() => generateProceduralCity(), []);

  // Group by color bucket for instancing efficiency
  const meshRef = useRef<THREE.InstancedMesh>(null!);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useMemo(() => {
    if (!meshRef.current) return;
    procBuildings.forEach((b, i) => {
      dummy.position.set(b.x, b.h / 2, b.z);
      dummy.scale.set(b.w, b.h, b.d);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
      meshRef.current.setColorAt(i, new THREE.Color(b.color));
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [procBuildings, dummy]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, procBuildings.length]} castShadow receiveShadow>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial roughness={0.65} metalness={0.15} />
    </instancedMesh>
  );
}

// ─── Road surface mesh ────────────────────────────────────────────────────────
function RoadNetwork() {
  const BLOCK = 28, ROAD = 7, STEP = BLOCK + ROAD;
  const COLS = 8, ROWS = 8;
  const OFFSET_X = -(COLS * STEP) / 2;
  const OFFSET_Z = -(ROWS * STEP) / 2;
  const TOTAL = COLS * STEP + ROAD;

  const roads = useMemo(() => {
    const meshes: { x: number; z: number; w: number; d: number }[] = [];
    // Horizontal roads
    for (let row = 0; row <= ROWS; row++) {
      const z = OFFSET_Z + row * STEP - ROAD / 2;
      meshes.push({ x: 0, z, w: TOTAL, d: ROAD });
    }
    // Vertical roads
    for (let col = 0; col <= COLS; col++) {
      const x = OFFSET_X + col * STEP - ROAD / 2;
      meshes.push({ x, z: 0, w: ROAD, d: TOTAL });
    }
    return meshes;
  }, []);

  return (
    <group>
      {roads.map((r, i) => (
        <mesh key={i} position={[r.x, 0.02, r.z]} receiveShadow>
          <boxGeometry args={[r.w, 0.04, r.d]} />
          <meshStandardMaterial color="#111820" roughness={0.95} />
        </mesh>
      ))}
      {/* Sidewalk strips (slightly lighter) */}
      {roads.map((r, i) => (
        <mesh key={`sw_${i}`} position={[r.x, 0.03, r.z]}>
          <boxGeometry args={[r.w - 1.2, 0.02, r.d - 1.2]} />
          <meshStandardMaterial color="#161e28" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

// ─── Park / green areas ───────────────────────────────────────────────────────
function Parks() {
  const parks = [
    { x: 0, z: 0, r: 22 },        // central park
    { x: -80, z: -80, r: 14 },
    { x: 85, z: 72, r: 10 },
  ];

  return (
    <group>
      {parks.map((p, i) => (
        <group key={i}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[p.x, 0.05, p.z]}>
            <circleGeometry args={[p.r, 32]} />
            <meshStandardMaterial color="#0d2318" roughness={1} />
          </mesh>
          {/* Trees (simple cones) */}
          {Array.from({ length: Math.floor(p.r * 1.4) }).map((_, ti) => {
            const angle = (ti / Math.floor(p.r * 1.4)) * Math.PI * 2;
            const r = p.r * 0.65;
            const tx = p.x + Math.cos(angle) * r;
            const tz = p.z + Math.sin(angle) * r;
            return (
              <group key={ti} position={[tx, 0, tz]}>
                <mesh position={[0, 1.5, 0]}>
                  <cylinderGeometry args={[0, 2.2, 5, 6]} />
                  <meshStandardMaterial color="#0a2214" roughness={1} />
                </mesh>
                <mesh position={[0, 0.75, 0]}>
                  <cylinderGeometry args={[0.3, 0.3, 1.5, 6]} />
                  <meshStandardMaterial color="#2a1a0a" roughness={1} />
                </mesh>
              </group>
            );
          })}
        </group>
      ))}
    </group>
  );
}

// ─── Water body ───────────────────────────────────────────────────────────────
function WaterBody() {
  const meshRef = useRef<THREE.Mesh>(null!);
  useFrame(({ clock }) => {
    if (meshRef.current) {
      // Subtle shimmer
      (meshRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity =
        0.08 + Math.sin(clock.getElapsedTime() * 0.8) * 0.03;
    }
  });

  return (
    <group>
      {/* River / waterway along one edge */}
      <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[115, 0.08, 0]}>
        <planeGeometry args={[30, 280]} />
        <meshStandardMaterial
          color="#071525"
          emissive="#0a2a4a"
          emissiveIntensity={0.08}
          roughness={0.1}
          metalness={0.6}
        />
      </mesh>
      {/* Quay / embankment */}
      <mesh position={[100, 0.1, 0]}>
        <boxGeometry args={[3, 0.2, 280]} />
        <meshStandardMaterial color="#1a2535" roughness={0.9} />
      </mesh>
    </group>
  );
}

// ─── Data Buildings (from API) ────────────────────────────────────────────────
interface DataBuildingProps {
  building: Building;
  floodData: TerrainCell[];
  selected: boolean;
  onSelect: (b: Building) => void;
  showLabels: boolean;
}

function DataBuilding({ building, floodData, selected, onSelect, showLabels }: DataBuildingProps) {
  const meshRef = useRef<THREE.Mesh>(null!);
  const [hovered, setHovered] = useState(false);

  const [x, z] = latLngToXZ(building.lat, building.lng);
  const height = Math.max(8, building.floors * 4.5);
  const size = {
    government: 16, healthcare: 18, commercial: 12,
    residential: 11, education: 20, infrastructure: 10,
    transport: 14, emergency: 12, recreation: 13,
  }[building.type] ?? 12;

  // Flood lookup
  const LAT_MIN = 51.498, LAT_MAX = 51.510;
  const LNG_MIN = -0.098, LNG_MAX = -0.086;
  const bx = Math.floor((building.lat - LAT_MIN) / (LAT_MAX - LAT_MIN) * 24);
  const by = Math.floor((building.lng - LNG_MIN) / (LNG_MAX - LNG_MIN) * 24);
  const floodCell = floodData.find(c => c.x === bx && c.y === by);
  const floodDepth = floodCell?.water_depth_m ?? 0;

  const baseColor = selected ? '#22d3ee' : hovered ? '#7dd3fc' : {
    government: '#2d4a7a', healthcare: '#1f6b55', commercial: '#3a4060',
    residential: '#3d4455', education: '#4a3d60', infrastructure: '#5c4a30',
    transport: '#2a5570', emergency: '#8b1a1a', recreation: '#1a4a2e',
  }[building.type] ?? '#3a4050';

  const emissiveInt = selected ? 0.5 : hovered ? 0.25 : 0;

  // Slow spin on selection
  useFrame((_, dt) => {
    if (selected && meshRef.current) meshRef.current.rotation.y += dt * 0.5;
    else if (meshRef.current) meshRef.current.rotation.y = 0;
  });

  return (
    <group position={[x, 0, z]}>
      {/* Foundation slab */}
      <mesh position={[0, 0.3, 0]} receiveShadow>
        <boxGeometry args={[size + 2, 0.6, size + 2]} />
        <meshStandardMaterial color="#1a2030" roughness={0.9} />
      </mesh>

      {/* Main tower */}
      <mesh
        ref={meshRef}
        position={[0, height / 2 + 0.6, 0]}
        onPointerOver={e => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHovered(false); document.body.style.cursor = 'default'; }}
        onClick={e => { e.stopPropagation(); onSelect(building); }}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[size, height, size]} />
        <meshStandardMaterial
          color={baseColor}
          emissive={selected ? '#22d3ee' : hovered ? '#60a5fa' : '#000000'}
          emissiveIntensity={emissiveInt}
          roughness={0.5}
          metalness={0.3}
        />
      </mesh>

      {/* Selection ring */}
      {selected && (
        <mesh position={[0, 0.7, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[size / 2 + 1.5, size / 2 + 3, 32]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Window grid for tall buildings */}
      {height > 30 && (
        <mesh position={[0, height / 2 + 0.6, size / 2 + 0.05]} castShadow>
          <planeGeometry args={[size * 0.85, height * 0.8]} />
          <meshStandardMaterial
            color="#050e1a"
            emissive="#22d3ee"
            emissiveIntensity={0.06}
            transparent opacity={0.9}
          />
        </mesh>
      )}

      {/* Flood water */}
      {floodDepth > 0.03 && (
        <mesh position={[0, Math.min(floodDepth * 12, height * 0.6) / 2 + 0.1, 0]}>
          <boxGeometry args={[size + 3, Math.min(floodDepth * 12, height * 0.6), size + 3]} />
          <meshStandardMaterial color="#1a5fbd" transparent opacity={Math.min(0.6, floodDepth * 1.8)} />
        </mesh>
      )}

      {/* Risk beacon */}
      {building.risk_score > 0.3 && (
        <RiskBeacon height={height} score={building.risk_score} />
      )}

      {/* Label */}
      {(showLabels || selected) && (
        <Html position={[0, height + 8, 0]} center distanceFactor={120}>
          <div
            style={{
              background: 'rgba(5,10,24,0.92)',
              border: '1px solid rgba(34,211,238,0.3)',
              borderRadius: 6,
              padding: '3px 8px',
              fontSize: 11,
              color: '#e2e8f0',
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
            }}
          >
            {building.name}
          </div>
        </Html>
      )}
    </group>
  );
}

// Animated risk beacon on rooftop
function RiskBeacon({ height, score }: { height: number; score: number }) {
  const ref = useRef<THREE.Mesh>(null!);
  const color = riskColor(score);
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.scale.setScalar(0.7 + Math.sin(clock.getElapsedTime() * 2.5) * 0.3);
    }
  });
  return (
    <mesh ref={ref} position={[0, height + 2.5, 0]}>
      <octahedronGeometry args={[1.2, 0]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.8} />
    </mesh>
  );
}

// ─── Road data lines ──────────────────────────────────────────────────────────
function DataRoads({ nodes, edges }: { nodes: any[]; edges: any[] }) {
  const objects = useMemo(() => {
    const nodeMap: Record<number, THREE.Vector3> = {};
    for (const n of nodes) {
      const [x, z] = latLngToXZ(n.lat, n.lng);
      nodeMap[n.id] = new THREE.Vector3(x, 1.5, z);
    }
    return edges.map(e => {
      const from = nodeMap[e.from_node];
      const to = nodeMap[e.to_node];
      if (!from || !to) return null;
      const geo = new THREE.BufferGeometry().setFromPoints([from, to]);
      const color = e.blocked ? '#dc2626' : e.flood_risk > 0 ? '#3b82f6' : '#22d3ee';
      const mat = new THREE.LineBasicMaterial({ color, opacity: e.blocked ? 1 : 0.6, transparent: true });
      return new THREE.Line(geo, mat);
    }).filter(Boolean) as THREE.Line[];
  }, [nodes, edges]);

  return <>{objects.map((obj, i) => <primitive key={i} object={obj} />)}</>;
}

// ─── Flood overlay ────────────────────────────────────────────────────────────
function FloodOverlay({ cells }: { cells: TerrainCell[] }) {
  const GRID = 25, EXTENT = 140;
  const CELL = (EXTENT * 2) / GRID;

  const wet = cells.filter(c => c.water_depth_m > 0.01);
  if (wet.length === 0) return null;

  return (
    <group>
      {wet.map(c => {
        const x = (c.x / (GRID - 1) - 0.5) * EXTENT * 2;
        const z = (c.y / (GRID - 1) - 0.5) * EXTENT * 2;
        const depth = Math.min(c.water_depth_m * 18, 10);
        const opacity = Math.min(0.7, 0.15 + c.water_depth_m * 1.8);
        return (
          <mesh key={`${c.x}_${c.y}`} position={[x, depth / 2 + 0.1, z]}>
            <boxGeometry args={[CELL * 0.95, depth, CELL * 0.95]} />
            <meshStandardMaterial color="#1a5fbd" transparent opacity={opacity} />
          </mesh>
        );
      })}
    </group>
  );
}

// ─── Route path ───────────────────────────────────────────────────────────────
function RoutePath({ coords }: { coords: Array<{ lat: number; lng: number }> }) {
  const obj = useMemo(() => {
    if (coords.length < 2) return null;
    const pts = coords.map(c => {
      const [x, z] = latLngToXZ(c.lat, c.lng);
      return new THREE.Vector3(x, 3, z);
    });
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: '#22d3ee', linewidth: 2 });
    return new THREE.Line(geo, mat);
  }, [coords]);

  return obj ? <primitive object={obj} /> : null;
}

// ─── Camera reset button ──────────────────────────────────────────────────────
function CameraController({ controlsRef }: { controlsRef: React.RefObject<OrbitControlsImpl> }) {
  // No-op component — reset is handled externally
  return null;
}

// ─── Atmospheric effects ──────────────────────────────────────────────────────
function Atmosphere() {
  // Distant haze plane
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow>
      <planeGeometry args={[800, 800]} />
      <meshStandardMaterial color="#060d18" roughness={1} />
    </mesh>
  );
}

// ─── Main Scene internals ─────────────────────────────────────────────────────
interface SceneProps {
  buildings: Building[];
  roadNodes: any[];
  roadEdges: any[];
  floodData: TerrainCell[];
  routeCoords: Array<{ lat: number; lng: number }>;
  selectedBuilding: Building | null;
  onSelectBuilding: (b: Building | null) => void;
  showLabels: boolean;
  showFlood: boolean;
  showRoads: boolean;
  showBuildings: boolean;
  controlsRef: React.RefObject<OrbitControlsImpl>;
}

function Scene({
  buildings, roadNodes, roadEdges, floodData, routeCoords,
  selectedBuilding, onSelectBuilding, showLabels, showFlood, showRoads, showBuildings, controlsRef,
}: SceneProps) {
  return (
    <>
      {/* ── Lighting ── */}
      <ambientLight intensity={0.35} color="#8aaabb" />
      <directionalLight
        position={[150, 300, 150]}
        intensity={1.4}
        color="#ffe8cc"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={800}
        shadow-camera-left={-250}
        shadow-camera-right={250}
        shadow-camera-top={250}
        shadow-camera-bottom={-250}
      />
      {/* Fill light from opposite side */}
      <directionalLight position={[-100, 100, -100]} intensity={0.3} color="#4a6a8a" />
      {/* City glow — cyan tinted point lights */}
      <pointLight position={[0, 80, 0]} intensity={1.5} color="#0d3a5a" distance={350} decay={1.5} />
      <pointLight position={[-70, 40, -70]} intensity={0.8} color="#0a2a4a" distance={200} decay={1.5} />
      <pointLight position={[70, 40, 70]} intensity={0.8} color="#0a2a4a" distance={200} decay={1.5} />

      {/* ── Ground ── */}
      <Atmosphere />

      {/* City block ground (lighter than outer) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <planeGeometry args={[310, 310]} />
        <meshStandardMaterial color="#0d1620" roughness={0.95} />
      </mesh>

      {/* ── Road network surface ── */}
      <RoadNetwork />

      {/* ── Procedural background city ── */}
      <ProceduralCityBlocks />

      {/* ── Parks and greenery ── */}
      <Parks />

      {/* ── Water body ── */}
      <WaterBody />

      {/* ── Grid overlay (subtle) ── */}
      <Grid
        position={[0, 0.06, 0]}
        args={[310, 310]}
        cellSize={7}
        cellThickness={0.2}
        cellColor="#0e1922"
        sectionSize={BLOCK + ROAD}
        sectionThickness={0.4}
        sectionColor="#1a2535"
        fadeDistance={350}
        fadeStrength={1.5}
        infiniteGrid={false}
      />

      {/* ── Data Buildings from API ── */}
      {showBuildings && buildings.map(b => (
        <DataBuilding
          key={b.id}
          building={b}
          floodData={floodData}
          selected={selectedBuilding?.id === b.id}
          onSelect={onSelectBuilding}
          showLabels={showLabels}
        />
      ))}

      {/* ── Road data overlay ── */}
      {showRoads && <DataRoads nodes={roadNodes} edges={roadEdges} />}

      {/* ── Flood overlay ── */}
      {showFlood && <FloodOverlay cells={floodData} />}

      {/* ── Route path ── */}
      {routeCoords.length > 1 && <RoutePath coords={routeCoords} />}

      {/* ── Camera controls ── */}
      <OrbitControls
        ref={controlsRef}
        enablePan
        enableZoom
        enableRotate
        panSpeed={0.8}
        rotateSpeed={0.6}
        zoomSpeed={0.8}
        minDistance={30}
        maxDistance={600}
        maxPolarAngle={Math.PI / 2.05}
        target={[0, 0, 0]}
      />
    </>
  );
}

// ─── BLOCK / ROAD constants (must match generateProceduralCity) ───────────────
const BLOCK = 28;
const ROAD = 7;

// ─── Exported component ───────────────────────────────────────────────────────
export interface CitySceneProps {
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
  showBuildings?: boolean;
  onResetCamera?: () => void;
}

export default function CityScene({
  buildings,
  roadNodes = [],
  roadEdges = [],
  floodData = [],
  routeCoords = [],
  selectedBuilding,
  onSelectBuilding,
  showLabels,
  showFlood,
  showRoads,
  showBuildings = true,
}: CitySceneProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null!);

  const resetCamera = useCallback(() => {
    if (!controlsRef.current) return;
    controlsRef.current.target.set(0, 0, 0);
    controlsRef.current.object.position.set(0, 220, 280);
    controlsRef.current.update();
  }, []);

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Canvas
        shadows
        // Initial camera: elevated angle, looking straight at city center
        camera={{
          position: [0, 220, 280],
          fov: 42,
          near: 1,
          far: 1200,
        }}
        gl={{
          antialias: true,
          powerPreference: 'default',
          // Cap pixel ratio for iGPU performance
          precision: 'mediump',
        }}
        dpr={[1, 1.5]}
        style={{ background: '#050a16' }}
        onPointerMissed={() => onSelectBuilding(null)}
      >
        <Suspense fallback={null}>
          <Scene
            buildings={buildings}
            roadNodes={roadNodes}
            roadEdges={roadEdges}
            floodData={floodData}
            routeCoords={routeCoords}
            selectedBuilding={selectedBuilding}
            onSelectBuilding={onSelectBuilding}
            showLabels={showLabels}
            showFlood={showFlood}
            showRoads={showRoads}
            showBuildings={showBuildings}
            controlsRef={controlsRef}
          />
        </Suspense>
      </Canvas>

      {/* Reset camera button — rendered outside Canvas for reliability */}
      <button
        onClick={resetCamera}
        title="Reset camera view"
        style={{
          position: 'absolute',
          bottom: 16,
          right: 16,
          background: 'rgba(10,20,40,0.85)',
          border: '1px solid rgba(34,211,238,0.3)',
          borderRadius: 8,
          color: '#22d3ee',
          fontSize: 11,
          fontWeight: 600,
          padding: '6px 12px',
          cursor: 'pointer',
          letterSpacing: '0.05em',
          backdropFilter: 'blur(4px)',
          zIndex: 10,
        }}
      >
        ⌖ Reset View
      </button>
    </div>
  );
}
