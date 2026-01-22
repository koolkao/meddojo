'use client';

export class TTSController {
  private synth: SpeechSynthesis;
  private voice: SpeechSynthesisVoice | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;

  constructor() {
    if (typeof window === 'undefined') {
      throw new Error('TTSController can only be used in browser');
    }
    this.synth = window.speechSynthesis;
    this.initVoice();
  }

  private initVoice() {
    const setVoice = () => {
      const voices = this.synth.getVoices();
      // Prefer natural-sounding voices
      this.voice =
        voices.find(
          (v) =>
            v.name.includes('Daniel') ||
            v.name.includes('Google US English Male') ||
            (v.name.includes('Male') && v.lang.startsWith('en'))
        ) ||
        voices.find((v) => v.lang.startsWith('en-US')) ||
        voices.find((v) => v.lang.startsWith('en')) ||
        voices[0];
    };

    if (this.synth.getVoices().length) {
      setVoice();
    } else {
      this.synth.onvoiceschanged = setVoice;
    }
  }

  speak(text: string, onStart?: () => void, onEnd?: () => void): void {
    this.stop(); // Stop any current speech

    // Clean up text - remove asterisks and stage directions
    const cleanText = text
      .replace(/\*[^*]+\*/g, '') // Remove *actions*
      .replace(/\[[^\]]+\]/g, '') // Remove [actions]
      .trim();

    if (!cleanText) {
      onEnd?.();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.voice = this.voice;
    utterance.rate = 0.95;
    utterance.pitch = 1;
    utterance.volume = 1;

    utterance.onstart = () => onStart?.();
    utterance.onend = () => {
      this.currentUtterance = null;
      onEnd?.();
    };
    utterance.onerror = (event) => {
      console.error('TTS error:', event.error);
      this.currentUtterance = null;
      onEnd?.();
    };

    this.currentUtterance = utterance;
    this.synth.speak(utterance);
  }

  stop(): void {
    this.synth.cancel();
    this.currentUtterance = null;
  }

  isSpeaking(): boolean {
    return this.synth.speaking;
  }

  setVoiceByGender(gender: 'male' | 'female'): void {
    const voices = this.synth.getVoices();
    const genderKeyword = gender === 'male' ? 'Male' : 'Female';

    this.voice =
      voices.find(
        (v) => v.name.includes(genderKeyword) && v.lang.startsWith('en')
      ) ||
      voices.find((v) => v.lang.startsWith('en')) ||
      voices[0];
  }
}

// Singleton instance
let ttsInstance: TTSController | null = null;

export function getTTS(): TTSController {
  if (typeof window === 'undefined') {
    throw new Error('TTS only available in browser');
  }
  if (!ttsInstance) {
    ttsInstance = new TTSController();
  }
  return ttsInstance;
}

// Hook for React components
import { useEffect, useState } from 'react';

export function useTTS() {
  const [tts, setTTS] = useState<TTSController | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    const controller = getTTS();
    setTTS(controller);

    return () => {
      controller.stop();
    };
  }, []);

  const speak = (text: string) => {
    if (!tts) return;

    tts.speak(
      text,
      () => setIsSpeaking(true),
      () => setIsSpeaking(false)
    );
  };

  const stop = () => {
    tts?.stop();
    setIsSpeaking(false);
  };

  return { speak, stop, isSpeaking, isReady: !!tts };
}
