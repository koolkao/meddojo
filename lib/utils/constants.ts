// App configuration
export const APP_NAME = 'Med Dojo';
export const APP_DESCRIPTION = 'Practice difficult patient conversations with AI-powered simulations';

// Game configuration
export const DEFAULT_TIMEOUT_SECONDS = 600; // 10 minutes
export const WARNING_TIME_SECONDS = 120; // 2 minutes warning
export const CRITICAL_TIME_SECONDS = 60; // 1 minute critical warning

// Trust levels
export const TRUST_INITIAL = 0.5;
export const TRUST_MIN = 0;
export const TRUST_MAX = 1;
export const TRUST_PATIENT_LEAVES_THRESHOLD = 0.15; // Patient leaves if trust drops below this

// Scoring
export const MAX_STYLE_SCORE = 10;
export const STYLE_SCORE_WEIGHT = 2; // Multiplier for style scores in total

// Animation timing (in seconds)
export const EMOTION_TRANSITION_DURATION = 0.5;
export const GESTURE_BLEND_DURATION = 0.3;

// API configuration
export const OPENAI_MODEL = 'gpt-4o';
export const OPENAI_MAX_TOKENS = 500;
export const OPENAI_TEMPERATURE = 0.8;

// Scoring API configuration
export const SCORING_MODEL = 'gpt-4o';
export const SCORING_TEMPERATURE = 0.3;

// UI configuration
export const TRANSCRIPT_MAX_HEIGHT = 400;
export const ACTION_BUTTON_DEBOUNCE_MS = 500;

// Categories for display
export const SCORING_CATEGORIES = {
  safety: { label: 'Safety', color: 'text-red-500', bgColor: 'bg-red-500/10' },
  clinical: { label: 'Clinical', color: 'text-blue-500', bgColor: 'bg-blue-500/10' },
  communication: { label: 'Communication', color: 'text-green-500', bgColor: 'bg-green-500/10' },
  documentation: { label: 'Documentation', color: 'text-purple-500', bgColor: 'bg-purple-500/10' },
} as const;

// Difficulty labels
export const DIFFICULTY_LABELS = {
  1: 'Beginner',
  2: 'Easy',
  3: 'Moderate',
  4: 'Challenging',
  5: 'Expert',
} as const;

// Session outcome labels
export const OUTCOME_LABELS = {
  completed: 'Completed',
  timeout: 'Timed Out',
  patient_left: 'Patient Left',
  user_ended: 'Ended Early',
} as const;

export const OUTCOME_COLORS = {
  completed: 'text-green-500',
  timeout: 'text-yellow-500',
  patient_left: 'text-red-500',
  user_ended: 'text-gray-500',
} as const;
