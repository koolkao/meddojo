export type Emotion =
  | 'neutral'
  | 'anxious'
  | 'angry'
  | 'pleading'
  | 'resigned'
  | 'suspicious'
  | 'hopeful';

export type Gesture =
  | 'idle'
  | 'talking'
  | 'arms_crossed'
  | 'fidgeting'
  | 'leaning_forward'
  | 'leaning_back'
  | 'head_shake'
  | 'hand_to_face';

export interface EmotionState {
  current: Emotion;
  intensity: number; // 0-1
  gesture: Gesture;
}

export interface PatientResponse {
  dialogue: string;
  emotion: Emotion;
  intensity: number;
  gesture: Gesture;
  trustDelta: number;
  internal_thought?: string;
}

export interface GameState {
  sessionId: string | null;
  scenarioId: string;
  status: 'loading' | 'intro' | 'playing' | 'ending' | 'ended';
  transcript: import('./database').TranscriptMessage[];
  emotionState: EmotionState;
  trustLevel: number; // 0-1
  timeRemaining: number;
  criteriaMet: string[];
  isPatientSpeaking: boolean;
  isSending: boolean;
}

export interface GameResults {
  criteriaMet: string[];
  criteriaScore: number;
  styleScores: import('./database').StyleScores;
  totalScore: number;
  feedback: string;
  durationSeconds?: number;
}

// Emotion blend shape mappings for 3D avatar
export const EMOTION_BLEND_SHAPES: Record<Emotion, Record<string, number>> = {
  neutral: {},
  anxious: {
    browInnerUp: 0.5,
    eyeSquintLeft: 0.2,
    eyeSquintRight: 0.2,
    mouthFrownLeft: 0.3,
    mouthFrownRight: 0.3,
  },
  angry: {
    browDownLeft: 0.7,
    browDownRight: 0.7,
    eyeSquintLeft: 0.4,
    eyeSquintRight: 0.4,
    jawForward: 0.3,
    mouthFrownLeft: 0.5,
    mouthFrownRight: 0.5,
  },
  pleading: {
    browInnerUp: 0.8,
    eyeWideLeft: 0.3,
    eyeWideRight: 0.3,
    mouthFrownLeft: 0.4,
    mouthFrownRight: 0.4,
  },
  resigned: {
    browDownLeft: 0.3,
    browDownRight: 0.3,
    eyeLookDownLeft: 0.5,
    eyeLookDownRight: 0.5,
    mouthFrownLeft: 0.3,
    mouthFrownRight: 0.3,
  },
  suspicious: {
    browDownLeft: 0.4,
    browDownRight: 0.1,
    eyeSquintLeft: 0.5,
    eyeSquintRight: 0.2,
    mouthPressLeft: 0.3,
  },
  hopeful: {
    browInnerUp: 0.4,
    eyeWideLeft: 0.2,
    eyeWideRight: 0.2,
    mouthSmileLeft: 0.3,
    mouthSmileRight: 0.3,
  },
};
