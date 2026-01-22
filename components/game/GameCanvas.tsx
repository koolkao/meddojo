'use client';

import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows } from '@react-three/drei';
import { PatientAvatar } from './PatientAvatar';
import { useGameStore } from '@/lib/store/gameStore';

interface GameCanvasProps {
  patientGender?: 'male' | 'female' | 'nonbinary';
}

export function GameCanvas({ patientGender = 'male' }: GameCanvasProps) {
  const emotionState = useGameStore((state) => state.emotionState);
  const isPatientSpeaking = useGameStore((state) => state.isPatientSpeaking);

  return (
    <div className="w-full h-full min-h-[400px] bg-gradient-to-b from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 rounded-lg overflow-hidden">
      <Canvas
        camera={{ position: [0, 1.5, 2.5], fov: 35 }}
        shadows
      >
        <Suspense fallback={null}>
          {/* Lighting */}
          <ambientLight intensity={0.5} />
          <directionalLight
            position={[5, 5, 5]}
            intensity={1}
            castShadow
            shadow-mapSize={1024}
          />
          <directionalLight
            position={[-5, 5, -5]}
            intensity={0.3}
          />

          {/* Environment for reflections */}
          <Environment preset="apartment" />

          {/* Patient Avatar */}
          <PatientAvatar
            emotion={emotionState.current}
            intensity={emotionState.intensity}
            gesture={emotionState.gesture}
            isSpeaking={isPatientSpeaking}
            gender={patientGender}
          />

          {/* Ground shadow */}
          <ContactShadows
            position={[0, -0.01, 0]}
            opacity={0.4}
            scale={10}
            blur={2}
            far={4}
          />

          {/* Camera controls - limited to prevent disorienting movement */}
          <OrbitControls
            enablePan={false}
            enableZoom={false}
            minPolarAngle={Math.PI / 3}
            maxPolarAngle={Math.PI / 2}
            minAzimuthAngle={-Math.PI / 6}
            maxAzimuthAngle={Math.PI / 6}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
