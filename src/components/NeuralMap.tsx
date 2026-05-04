import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Html, Line } from "@react-three/drei";
import * as THREE from "three";
import { RoastState } from "@/types/roast";

// Color palette matching the app: gold, white, red
const C = {
  gold: "#E5B73B",
  white: "#FFFFFF",
  red: "#FF3B3B",
  dim: "#3a3a3a",
  green: "#4ade80",
  amber: "#f59e0b",
};

type Vec3 = [number, number, number];

function Particles({ count = 80, dim = false }: { count?: number; dim?: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 14;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 8;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    return arr;
  }, [count]);

  useFrame((_, dt) => {
    if (!ref.current) return;
    ref.current.rotation.y += dt * 0.02;
    const pos = ref.current.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      const y = pos.getY(i);
      pos.setY(i, y + dt * 0.05 * ((i % 3) - 1));
      if (pos.getY(i) > 4) pos.setY(i, -4);
    }
    pos.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.04} color={C.gold} transparent opacity={dim ? 0.15 : 0.45} sizeAttenuation />
    </points>
  );
}

function Node({
  position,
  color,
  active,
  size = 0.35,
  pulse = false,
  label,
  sub,
}: {
  position: Vec3;
  color: string;
  active: boolean;
  size?: number;
  pulse?: boolean;
  label?: string;
  sub?: string;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  useFrame((s) => {
    const t = s.clock.getElapsedTime();
    if (ref.current) {
      const breathe = pulse ? 1 + Math.sin(t * 2) * 0.08 : 1;
      ref.current.scale.setScalar(breathe);
    }
    if (glowRef.current) {
      const m = glowRef.current.material as THREE.MeshBasicMaterial;
      m.opacity = active ? 0.18 + Math.sin(t * 1.5) * 0.06 : 0.04;
    }
  });

  return (
    <group position={position}>
      <mesh ref={glowRef}>
        <sphereGeometry args={[size * 2.4, 16, 16]} />
        <meshBasicMaterial color={color} transparent opacity={0.1} />
      </mesh>
      <mesh ref={ref}>
        {active ? (
          <sphereGeometry args={[size, 24, 24]} />
        ) : (
          <sphereGeometry args={[size, 12, 12]} />
        )}
        <meshStandardMaterial
          color={active ? color : C.dim}
          emissive={active ? color : "#000"}
          emissiveIntensity={active ? 0.55 : 0}
          wireframe={!active}
          transparent
          opacity={active ? 1 : 0.6}
        />
      </mesh>
      {label && (
        <Html center distanceFactor={8} style={{ pointerEvents: "none" }}>
          <div style={{ transform: "translateY(-44px)", textAlign: "center", fontFamily: "'IBM Plex Mono', monospace" }}>
            <div style={{ fontSize: 9, letterSpacing: 2, color: active ? color : "#666" }}>{label}</div>
            {sub && <div style={{ fontSize: 8, color: "#666", marginTop: 2, maxWidth: 120, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{sub.slice(0, 20)}</div>}
          </div>
        </Html>
      )}
    </group>
  );
}

function CurvedLine({ from, to, color, opacity = 0.5, dashed = false, thickness = 1 }: { from: Vec3; to: Vec3; color: string; opacity?: number; dashed?: boolean; thickness?: number }) {
  const points = useMemo(() => {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const mid = start.clone().lerp(end, 0.5);
    mid.y += 0.6;
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    return curve.getPoints(20);
  }, [from, to]);
  return (
    <Line points={points} color={color} lineWidth={thickness} transparent opacity={opacity} dashed={dashed} dashSize={0.15} gapSize={0.1} />
  );
}

function WeakDots({ around, count, color = C.red }: { around: Vec3; count: number; color?: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (ref.current) ref.current.rotation.y = s.clock.getElapsedTime() * 0.6;
  });
  return (
    <group ref={ref} position={around}>
      {Array.from({ length: count }).map((_, i) => {
        const a = (i / count) * Math.PI * 2;
        const r = 0.7;
        return (
          <mesh key={i} position={[Math.cos(a) * r, Math.sin(a) * r * 0.4, Math.sin(a) * r]}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshBasicMaterial color={color} />
          </mesh>
        );
      })}
    </group>
  );
}

const POS = {
  core: [0, 0, 0] as Vec3,
  win: [-2.6, 1.5, 0] as Vec3,
  real: [0, -0.4, 1.2] as Vec3,
  hit: [2.6, -1.5, 0] as Vec3,
};

function Scene({ state, mobile }: { state: RoastState; mobile: boolean }) {
  const winActive = state.win_active || !!state.win_label || !!state.win;
  const realActive = state.real_active || !!state.real_label || !!state.real;
  const hitActive = state.hit_active || !!state.hit_label || !!state.hit;

  const winLabel = state.win_label || state.win?.label;
  const realLabel = state.real_label || state.real?.label;
  const hitLabel = state.hit_label || state.hit?.label;

  const isGo = state.verdict?.verdict === "GO";
  const isNoGo = state.verdict?.verdict === "NO-GO";

  const gapColor = state.gap_size === "small" ? C.white : state.gap_size === "medium" ? C.amber : state.gap_size === "large" ? C.red : C.dim;
  const gapThick = state.gap_size === "large" ? 3 : state.gap_size === "medium" ? 2 : 1.2;

  const survGreen = state.survivability === "green";
  const survRed = state.survivability === "red";
  const realHitColor = survGreen ? C.green : survRed ? C.red : C.dim;
  const realHitDashed = !survGreen;

  // weak points by node
  const wpCounts = state.weak_point_targets.reduce<Record<string, number>>((acc, t) => {
    acc[t] = (acc[t] ?? 0) + 1; return acc;
  }, {});

  const coreSize = isNoGo ? 0.42 : isGo ? 0.5 : 0.42;
  const winSize = isNoGo ? 0.22 : 0.32;
  const hitSize = isNoGo ? 0.42 : 0.32;

  return (
    <>
      <ambientLight intensity={0.4} />
      <pointLight position={[3, 4, 3]} intensity={0.6} color={C.gold} />
      <pointLight position={[-3, -2, 3]} intensity={0.3} color={C.white} />

      <Particles count={mobile ? 30 : 90} dim={isNoGo} />

      {/* Orbit ring around core */}
      <mesh rotation={[Math.PI / 2.2, 0, 0]} position={POS.core}>
        <torusGeometry args={[1.4, 0.005, 8, 64]} />
        <meshBasicMaterial color={C.gold} transparent opacity={0.15} />
      </mesh>

      {/* CORE */}
      <Node
        position={POS.core}
        color={C.gold}
        active
        size={coreSize}
        pulse={!state.verdict}
        label={state.decision_label ? "CORE" : "AWAITING INPUT"}
        sub={state.decision_label}
      />

      {/* Context nodes around core */}
      {state.context_nodes.slice(0, 5).map((c, i) => {
        const a = (i / Math.max(state.context_nodes.length, 1)) * Math.PI * 2;
        const r = 1.4;
        const p: Vec3 = [Math.cos(a) * r, Math.sin(a * 0.7) * 0.4, Math.sin(a) * r * 0.6];
        return (
          <group key={i}>
            <Node position={p} color={C.gold} active={false} size={0.1} sub={c} />
            <CurvedLine from={POS.core} to={p} color={C.gold} opacity={0.25} />
          </group>
        );
      })}

      {/* WIN */}
      <Node position={POS.win} color={C.gold} active={winActive} size={winSize} label="WIN" sub={winLabel} />
      {winActive && wpCounts.win && <WeakDots around={POS.win} count={Math.min(wpCounts.win, 5)} />}
      {winActive && state.win_sub_nodes.slice(0, 4).map((s, i) => {
        const a = (i / Math.max(state.win_sub_nodes.length, 1)) * Math.PI * 2;
        const p: Vec3 = [POS.win[0] + Math.cos(a) * 0.7, POS.win[1] + Math.sin(a) * 0.5, POS.win[2] + Math.sin(a) * 0.4];
        return (
          <group key={i}>
            <Node position={p} color={C.gold} active size={0.07} sub={s} />
            <CurvedLine from={POS.win} to={p} color={C.gold} opacity={0.4} />
          </group>
        );
      })}

      {/* REAL */}
      <Node position={POS.real} color={C.white} active={realActive} size={0.32} label="REAL" sub={realLabel} />
      {realActive && wpCounts.real && <WeakDots around={POS.real} count={Math.min(wpCounts.real, 5)} />}

      {/* HIT */}
      <Node position={POS.hit} color={C.red} active={hitActive} size={hitSize} pulse={hitActive && survRed} label="HIT" sub={hitLabel} />
      {hitActive && wpCounts.hit && <WeakDots around={POS.hit} count={Math.min(wpCounts.hit, 5)} />}

      {/* Connections */}
      <CurvedLine from={POS.core} to={POS.win} color={winActive ? C.gold : C.dim} opacity={winActive ? 0.6 : 0.2} thickness={winActive ? 1.5 : 1} />
      <CurvedLine from={POS.core} to={POS.real} color={realActive ? C.white : C.dim} opacity={realActive ? 0.6 : 0.2} thickness={realActive ? 1.5 : 1} />
      <CurvedLine from={POS.core} to={POS.hit} color={hitActive ? C.red : C.dim} opacity={hitActive ? 0.6 : 0.2} thickness={hitActive ? 1.5 : 1} />

      {/* Tension arc WIN ↔ REAL */}
      {winActive && realActive && (
        <CurvedLine from={POS.win} to={POS.real} color={isNoGo ? C.red : gapColor} opacity={0.8} thickness={isNoGo ? 3 : gapThick} />
      )}
      {/* REAL ↔ HIT survivability */}
      {realActive && hitActive && (
        <CurvedLine from={POS.real} to={POS.hit} color={realHitColor} opacity={0.7} thickness={1.6} dashed={realHitDashed} />
      )}

      {wpCounts.core && <WeakDots around={POS.core} count={Math.min(wpCounts.core, 5)} />}
    </>
  );
}

export default function NeuralMap({ state, mobile = false }: { state: RoastState; mobile?: boolean }) {
  return (
    <div className="w-full h-full" style={{ background: "#000" }}>
      <Canvas camera={{ position: [0, 1.5, 6], fov: 50 }} dpr={[1, 1.5]}>
        <Suspense fallback={null}>
          <Scene state={state} mobile={mobile} />
          {!mobile && <OrbitControls enableZoom={false} enablePan={false} rotateSpeed={0.4} autoRotate autoRotateSpeed={0.3} />}
        </Suspense>
      </Canvas>
    </div>
  );
}
