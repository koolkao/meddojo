'use client';

import { useRef, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, useAnimations } from '@react-three/drei';
import * as THREE from 'three';
import type { Emotion, Gesture } from '@/types/game';
import { EMOTION_BLEND_SHAPES } from '@/types/game';
import { EMOTION_TRANSITION_DURATION } from '@/lib/utils/constants';

interface PatientAvatarProps {
  emotion: Emotion;
  intensity: number;
  gesture: Gesture;
  isSpeaking: boolean;
  gender?: 'male' | 'female' | 'nonbinary';
}

// Placeholder avatar URL - in production, use Ready Player Me or custom model
const AVATAR_URL = 'https://models.readyplayer.me/64bfa15f0e72c63d7c3934a6.glb';

export function PatientAvatar({
  emotion,
  intensity,
  gesture,
  isSpeaking,
  gender = 'male',
}: PatientAvatarProps) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.SkinnedMesh | null>(null);

  // Target blend shape values for smooth interpolation
  const targetBlendShapes = useRef<Record<string, number>>({});
  const currentBlendShapes = useRef<Record<string, number>>({});

  // Mouth animation state
  const mouthOpenValue = useRef(0);
  const mouthTimer = useRef(0);

  // Load model
  const { scene, animations } = useGLTF(AVATAR_URL);
  const { actions, mixer } = useAnimations(animations, groupRef);

  // Find the skinned mesh with morph targets
  useEffect(() => {
    scene.traverse((child) => {
      if (child instanceof THREE.SkinnedMesh && child.morphTargetDictionary) {
        meshRef.current = child;

        // Initialize blend shape tracking
        const morphDict = child.morphTargetDictionary;
        Object.keys(morphDict).forEach((key) => {
          currentBlendShapes.current[key] = 0;
          targetBlendShapes.current[key] = 0;
        });
      }
    });
  }, [scene]);

  // Update target blend shapes when emotion changes
  useEffect(() => {
    const emotionShapes = EMOTION_BLEND_SHAPES[emotion] || {};
    const mesh = meshRef.current;

    if (!mesh?.morphTargetDictionary) return;

    // Reset all targets to 0
    Object.keys(mesh.morphTargetDictionary).forEach((key) => {
      targetBlendShapes.current[key] = 0;
    });

    // Set emotion blend shapes scaled by intensity
    Object.entries(emotionShapes).forEach(([key, value]) => {
      if (mesh.morphTargetDictionary && key in mesh.morphTargetDictionary) {
        targetBlendShapes.current[key] = value * intensity;
      }
    });
  }, [emotion, intensity]);

  // Animation frame update
  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh?.morphTargetInfluences || !mesh.morphTargetDictionary) return;

    const morphDict = mesh.morphTargetDictionary;
    const morphInfluences = mesh.morphTargetInfluences;

    // Smooth interpolation for emotion blend shapes
    const lerpSpeed = delta / EMOTION_TRANSITION_DURATION;

    Object.keys(currentBlendShapes.current).forEach((key) => {
      const target = targetBlendShapes.current[key] || 0;
      const current = currentBlendShapes.current[key] || 0;
      const newValue = THREE.MathUtils.lerp(current, target, lerpSpeed);
      currentBlendShapes.current[key] = newValue;

      const index = morphDict[key];
      if (index !== undefined) {
        morphInfluences[index] = newValue;
      }
    });

    // Mouth animation for speaking
    if (isSpeaking) {
      mouthTimer.current += delta * 12; // Speed of mouth movement
      const targetMouth = (Math.sin(mouthTimer.current) + 1) / 2 * 0.5;
      mouthOpenValue.current = THREE.MathUtils.lerp(
        mouthOpenValue.current,
        targetMouth,
        0.3
      );
    } else {
      mouthOpenValue.current = THREE.MathUtils.lerp(
        mouthOpenValue.current,
        0,
        0.1
      );
    }

    // Apply mouth open to jawOpen morph target if available
    const jawOpenIndex = morphDict['jawOpen'];
    if (jawOpenIndex !== undefined) {
      morphInfluences[jawOpenIndex] = mouthOpenValue.current;
    }

    // Subtle idle animation - breathing and slight movement
    if (groupRef.current) {
      const time = state.clock.elapsedTime;

      // Subtle breathing
      groupRef.current.position.y = Math.sin(time * 0.5) * 0.005;

      // Subtle head movement when idle
      if (gesture === 'idle') {
        groupRef.current.rotation.y = Math.sin(time * 0.3) * 0.02;
        groupRef.current.rotation.x = Math.sin(time * 0.4) * 0.01;
      }
    }
  });

  // Apply gesture-based transformations
  useEffect(() => {
    if (!groupRef.current) return;

    const group = groupRef.current;

    // Reset to base position
    const baseRotation = { x: 0, y: 0, z: 0 };

    switch (gesture) {
      case 'leaning_forward':
        baseRotation.x = 0.1;
        break;
      case 'leaning_back':
        baseRotation.x = -0.1;
        break;
      case 'head_shake':
        // Will be animated in useFrame
        break;
      case 'arms_crossed':
        // Would need animation clip support
        break;
      default:
        break;
    }

    // Apply with smooth transition
    group.rotation.x = THREE.MathUtils.lerp(
      group.rotation.x,
      baseRotation.x,
      0.1
    );
  }, [gesture]);

  // Clone the scene to avoid sharing issues
  const clonedScene = useMemo(() => scene.clone(), [scene]);

  return (
    <group ref={groupRef} position={[0, -0.5, 0]} scale={1}>
      <primitive object={clonedScene} />
    </group>
  );
}

// Preload the model
useGLTF.preload(AVATAR_URL);
