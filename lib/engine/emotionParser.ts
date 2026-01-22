import type { Emotion, Gesture, PatientResponse } from '@/types/game';

const VALID_EMOTIONS: Emotion[] = [
  'neutral',
  'anxious',
  'angry',
  'pleading',
  'resigned',
  'suspicious',
  'hopeful',
];

const VALID_GESTURES: Gesture[] = [
  'idle',
  'talking',
  'arms_crossed',
  'fidgeting',
  'leaning_forward',
  'leaning_back',
  'head_shake',
  'hand_to_face',
];

export function parsePatientResponse(rawResponse: string): PatientResponse {
  // Extract JSON block from response
  const jsonMatch = rawResponse.match(/```json\s*([\s\S]*?)\s*```/);

  let dialogue = rawResponse;
  let emotion: Emotion = 'neutral';
  let intensity = 0.5;
  let gesture: Gesture = 'talking';
  let trustDelta = 0;
  let internal_thought: string | undefined;

  if (jsonMatch) {
    // Remove JSON block from dialogue
    dialogue = rawResponse.replace(/```json[\s\S]*?```/, '').trim();

    try {
      const parsed = JSON.parse(jsonMatch[1]);

      if (VALID_EMOTIONS.includes(parsed.emotion)) {
        emotion = parsed.emotion;
      }

      if (typeof parsed.intensity === 'number') {
        intensity = Math.max(0, Math.min(1, parsed.intensity));
      }

      if (VALID_GESTURES.includes(parsed.gesture)) {
        gesture = parsed.gesture;
      }

      if (typeof parsed.trust_delta === 'number') {
        trustDelta = Math.max(-0.2, Math.min(0.2, parsed.trust_delta));
      }

      if (parsed.internal_thought) {
        internal_thought = parsed.internal_thought;
      }
    } catch (e) {
      console.error('Failed to parse emotion JSON:', e);
    }
  } else {
    // Try to infer emotion from dialogue if no JSON block
    const lowerDialogue = dialogue.toLowerCase();
    if (lowerDialogue.includes('angry') || lowerDialogue.includes('frustrated')) {
      emotion = 'angry';
    } else if (lowerDialogue.includes('please') || lowerDialogue.includes('beg')) {
      emotion = 'pleading';
    } else if (lowerDialogue.includes('nervous') || lowerDialogue.includes('worried')) {
      emotion = 'anxious';
    }
  }

  return {
    dialogue,
    emotion,
    intensity,
    gesture,
    trustDelta,
    internal_thought,
  };
}

export function isValidEmotion(emotion: string): emotion is Emotion {
  return VALID_EMOTIONS.includes(emotion as Emotion);
}

export function isValidGesture(gesture: string): gesture is Gesture {
  return VALID_GESTURES.includes(gesture as Gesture);
}
