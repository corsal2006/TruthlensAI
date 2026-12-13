import { Float } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { Component, type ReactNode, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useAppStore } from '../store/useAppStore';

interface AuthScene3DProps {
  unlocked?: boolean;
}

function canUseWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

class AuthSceneBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function VerificationSculpture({
  pointer,
  unlocked,
}: {
  pointer: { x: number; y: number };
  unlocked: boolean;
}) {
  const groupRef = useRef<THREE.Group | null>(null);
  const ring1Ref = useRef<THREE.Mesh | null>(null);
  const ring2Ref = useRef<THREE.Mesh | null>(null);
  const coreRef = useRef<THREE.Mesh | null>(null);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        pointer.x * 0.35 + t * 0.15,
        Math.min(1, delta * 3.5)
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        -pointer.y * 0.25,
        Math.min(1, delta * 3.5)
      );
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += delta * 0.26;
      ring1Ref.current.rotation.x = Math.PI / 3 + Math.sin(t * 0.45) * 0.12;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y -= delta * 0.32;
      ring2Ref.current.rotation.z = -Math.PI / 4;
    }
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * (unlocked ? 1.0 : 0.25);
      coreRef.current.rotation.x += delta * 0.14;
    }
  });

  return (
    <Float speed={1.5} rotationIntensity={0.14} floatIntensity={0.3}>
      <group ref={groupRef}>
        <mesh ref={coreRef}>
          <icosahedronGeometry args={[1.05, 0]} />
          <meshPhysicalMaterial
            color={unlocked ? '#10b981' : '#38bdf8'}
            emissive={unlocked ? '#059669' : '#0284c7'}
            emissiveIntensity={unlocked ? 0.45 : 0.15}
            roughness={0.08}
            metalness={0.12}
            transmission={0.62}
            thickness={0.9}
            clearcoat={1}
          />
        </mesh>

        <mesh scale={1.12}>
          <icosahedronGeometry args={[1.05, 0]} />
          <meshBasicMaterial
            color={unlocked ? '#059669' : '#0f172a'}
            wireframe
            transparent
            opacity={0.18}
          />
        </mesh>

        <mesh ref={ring1Ref}>
          <torusGeometry args={[1.62, 0.022, 16, 96]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.18} />
        </mesh>
        <mesh ref={ring2Ref}>
          <torusGeometry args={[1.92, 0.018, 16, 96]} />
          <meshStandardMaterial
            color={unlocked ? '#10b981' : '#0284c7'}
            emissive={unlocked ? '#10b981' : '#0ea5e9'}
            emissiveIntensity={0.22}
            metalness={0.8}
            roughness={0.2}
          />
        </mesh>
      </group>
    </Float>
  );
}

function CSSFallbackOrb({ unlocked }: { unlocked: boolean }) {
  return (
    <div className="relative h-56 w-56 mx-auto flex items-center justify-center">
      <div
        className={`h-36 w-36 rounded-3xl rotate-12 border-2 transition-all duration-500 ${
          unlocked
            ? 'border-emerald-400 bg-emerald-100/70 shadow-xl'
            : 'border-sky-300 bg-white/75 shadow-xl'
        }`}
      />
      <div className="absolute h-48 w-48 rounded-full border border-slate-300/70 animate-spin [animation-duration:18s]" />
    </div>
  );
}

export function AuthScene3D({ unlocked = false }: AuthScene3DProps) {
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const effectsIntensity = useAppStore((s) => s.effectsIntensity);
  const [webgl] = useState(() => canUseWebGL());
  const [pointer, setPointer] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (reducedMotion) return;
    const onMove = (e: PointerEvent) => {
      setPointer({
        x: (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1,
        y: (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1,
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reducedMotion]);

  const active3D = webgl && !reducedMotion && effectsIntensity !== 'minimal';

  return (
    <div className="relative h-[260px] lg:h-[310px] w-full">
      {active3D ? (
        <AuthSceneBoundary fallback={<CSSFallbackOrb unlocked={unlocked} />}>
          <Canvas
            dpr={[1, 1.5]}
            camera={{ position: [0, 0, 5.2], fov: 40 }}
            gl={{ antialias: true, alpha: true }}
            className="!h-full !w-full"
          >
            <ambientLight intensity={1.4} />
            <directionalLight position={[4, 6, 5]} intensity={2.2} color="#ffffff" />
            <pointLight position={[-4, -3, 3]} intensity={1.1} color="#38bdf8" />
            <VerificationSculpture pointer={pointer} unlocked={unlocked} />
          </Canvas>
        </AuthSceneBoundary>
      ) : (
        <CSSFallbackOrb unlocked={unlocked} />
      )}
    </div>
  );
}
