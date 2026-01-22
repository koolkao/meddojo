import { create } from 'zustand';
import type { TranscriptMessage } from '@/types/database';
import type { GameState, EmotionState, Emotion, Gesture } from '@/types/game';

interface GameStore extends GameState {
  // Actions
  initSession: (scenarioId: string, sessionId: string, timeoutSeconds: number) => void;
  setStatus: (status: GameState['status']) => void;
  addMessage: (message: TranscriptMessage) => void;
  updateLastPatientMessage: (updates: Partial<TranscriptMessage>) => void;
  updateEmotion: (emotion: Partial<EmotionState>) => void;
  updateTrust: (delta: number) => void;
  decrementTime: () => void;
  markCriteriaMet: (criterionId: string) => void;
  setPatientSpeaking: (speaking: boolean) => void;
  setSending: (sending: boolean) => void;
  reset: () => void;
}

const initialEmotionState: EmotionState = {
  current: 'neutral',
  intensity: 0.5,
  gesture: 'idle',
};

const initialState: GameState = {
  sessionId: null,
  scenarioId: '',
  status: 'loading',
  transcript: [],
  emotionState: initialEmotionState,
  trustLevel: 0.5,
  timeRemaining: 600,
  criteriaMet: [],
  isPatientSpeaking: false,
  isSending: false,
};

export const useGameStore = create<GameStore>((set, get) => ({
  ...initialState,

  initSession: (scenarioId, sessionId, timeoutSeconds) => {
    set({
      ...initialState,
      scenarioId,
      sessionId,
      timeRemaining: timeoutSeconds,
      status: 'intro',
    });
  },

  setStatus: (status) => set({ status }),

  addMessage: (message) => {
    set((state) => ({
      transcript: [...state.transcript, message],
    }));
  },

  updateLastPatientMessage: (updates) => {
    set((state) => {
      const newTranscript = [...state.transcript];
      const lastIndex = newTranscript.length - 1;
      if (lastIndex >= 0 && newTranscript[lastIndex].role === 'patient') {
        newTranscript[lastIndex] = { ...newTranscript[lastIndex], ...updates };
      }
      return { transcript: newTranscript };
    });
  },

  updateEmotion: (emotionUpdate) => {
    set((state) => ({
      emotionState: { ...state.emotionState, ...emotionUpdate },
    }));
  },

  updateTrust: (delta) => {
    set((state) => ({
      trustLevel: Math.max(0, Math.min(1, state.trustLevel + delta)),
    }));
  },

  decrementTime: () => {
    const { timeRemaining, status } = get();
    if (status === 'playing' && timeRemaining > 0) {
      set({ timeRemaining: timeRemaining - 1 });
    }
  },

  markCriteriaMet: (criterionId) => {
    set((state) => ({
      criteriaMet: state.criteriaMet.includes(criterionId)
        ? state.criteriaMet
        : [...state.criteriaMet, criterionId],
    }));
  },

  setPatientSpeaking: (speaking) => set({ isPatientSpeaking: speaking }),

  setSending: (sending) => set({ isSending: sending }),

  reset: () => set(initialState),
}));

// Selectors for performance optimization
export const selectTranscript = (state: GameStore) => state.transcript;
export const selectEmotionState = (state: GameStore) => state.emotionState;
export const selectTrustLevel = (state: GameStore) => state.trustLevel;
export const selectTimeRemaining = (state: GameStore) => state.timeRemaining;
export const selectStatus = (state: GameStore) => state.status;
export const selectIsPatientSpeaking = (state: GameStore) => state.isPatientSpeaking;
export const selectIsSending = (state: GameStore) => state.isSending;
