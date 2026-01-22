'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { nanoid } from 'nanoid';
import { ArrowLeft, Play, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  GameCanvas,
  ChatInterface,
  ActionPanel,
  SessionTimer,
  FeedbackOverlay,
  EndSessionModal,
} from '@/components/game';
import { useGameStore } from '@/lib/store/gameStore';
import { useTTS } from '@/lib/utils/tts';
import { buildInitialGreeting } from '@/lib/engine/promptBuilder';
import { TRUST_PATIENT_LEAVES_THRESHOLD } from '@/lib/utils/constants';
import type { Scenario, TranscriptMessage, AvailableAction, SessionOutcome } from '@/types/database';
import type { GameResults, PatientResponse } from '@/types/game';

// Import scenario data for MVP (later will come from API)
import scenarioData from '@/data/scenarios/drug-seeking-patient.json';

export default function PlayPage() {
  const params = useParams();
  const router = useRouter();
  const scenarioId = params.scenarioId as string;

  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [showEndModal, setShowEndModal] = useState(false);
  const [outcome, setOutcome] = useState<SessionOutcome>('completed');
  const [results, setResults] = useState<GameResults | null>(null);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [isLoading, setIsLoading] = useState(true);

  const { speak, stop: stopTTS, isSpeaking } = useTTS();

  // Game store
  const {
    status,
    transcript,
    trustLevel,
    initSession,
    setStatus,
    addMessage,
    updateEmotion,
    updateTrust,
    setSending,
    setPatientSpeaking,
    markCriteriaMet,
    reset,
  } = useGameStore();

  // Load scenario
  useEffect(() => {
    // For MVP, use local scenario data
    // In production, fetch from API based on scenarioId
    const loadedScenario = scenarioData as unknown as Scenario;
    setScenario(loadedScenario);
    setIsLoading(false);
  }, [scenarioId]);

  // Initialize session when scenario loads
  const startSession = useCallback(async () => {
    if (!scenario) return;

    try {
      // Create session via API
      const response = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenarioId: scenario.id }),
      });

      if (!response.ok) throw new Error('Failed to create session');

      const data = await response.json();
      setSessionId(data.session.id);

      // Initialize game store
      initSession(scenario.id, data.session.id, scenario.timeout_seconds);

      // Add initial patient greeting
      const greeting = buildInitialGreeting(scenario);
      const initialMessage: TranscriptMessage = {
        id: nanoid(),
        role: 'patient',
        content: greeting,
        timestamp: Date.now(),
        emotion: 'anxious',
        gesture: 'fidgeting',
      };

      addMessage(initialMessage);
      updateEmotion({ current: 'anxious', intensity: 0.6, gesture: 'fidgeting' });

      // Speak the greeting
      if (ttsEnabled) {
        setPatientSpeaking(true);
        speak(greeting);
        // Note: speaking state will be updated by TTS callbacks
        setTimeout(() => setPatientSpeaking(false), 3000);
      }

      setStatus('playing');
    } catch (error) {
      console.error('Failed to start session:', error);
      // For demo purposes, continue without API
      initSession(scenario.id, 'demo-session', scenario.timeout_seconds);
      setStatus('playing');
    }
  }, [scenario, ttsEnabled, initSession, setStatus, addMessage, updateEmotion, setPatientSpeaking, speak]);

  // Handle sending a message
  const handleSendMessage = useCallback(
    async (message: string) => {
      if (!scenario || status !== 'playing') return;

      setSending(true);

      // Add clinician message to transcript
      const clinicianMessage: TranscriptMessage = {
        id: nanoid(),
        role: 'clinician',
        content: message,
        timestamp: Date.now(),
      };
      addMessage(clinicianMessage);

      try {
        // Call conversation API
        const response = await fetch('/api/conversation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            scenarioId: scenario.id,
            transcript: [...transcript, clinicianMessage],
            trustLevel,
            userMessage: message,
          }),
        });

        if (!response.ok) throw new Error('Failed to get response');

        const data = await response.json();
        const patientResponse: PatientResponse = data.response;

        // Add patient response to transcript
        const patientMessage: TranscriptMessage = {
          id: nanoid(),
          role: 'patient',
          content: patientResponse.dialogue,
          timestamp: Date.now(),
          emotion: patientResponse.emotion,
          gesture: patientResponse.gesture,
        };
        addMessage(patientMessage);

        // Update emotion state
        updateEmotion({
          current: patientResponse.emotion,
          intensity: patientResponse.intensity,
          gesture: patientResponse.gesture,
        });

        // Update trust level
        updateTrust(patientResponse.trustDelta);

        // Speak the response
        if (ttsEnabled) {
          setPatientSpeaking(true);
          speak(patientResponse.dialogue);
          setTimeout(() => setPatientSpeaking(false), 3000);
        }

        // Check if trust dropped too low
        const newTrust = trustLevel + patientResponse.trustDelta;
        if (newTrust < TRUST_PATIENT_LEAVES_THRESHOLD) {
          handleEndSession('patient_left');
        }
      } catch (error) {
        console.error('Conversation error:', error);
        // Add error message
        addMessage({
          id: nanoid(),
          role: 'system',
          content: 'Error communicating with patient. Please try again.',
          timestamp: Date.now(),
        });
      } finally {
        setSending(false);
      }
    },
    [scenario, status, transcript, trustLevel, ttsEnabled, addMessage, updateEmotion, updateTrust, setSending, setPatientSpeaking, speak]
  );

  // Handle quick action
  const handleAction = useCallback(
    (action: AvailableAction) => {
      handleSendMessage(action.prompt_text);
    },
    [handleSendMessage]
  );

  // Handle timeout
  const handleTimeout = useCallback(() => {
    handleEndSession('timeout');
  }, []);

  // End session and get results
  const handleEndSession = useCallback(
    async (endOutcome: SessionOutcome) => {
      if (status === 'ending' || status === 'ended') return;

      setStatus('ending');
      setOutcome(endOutcome);
      setShowEndModal(true);
      stopTTS();

      try {
        const response = await fetch('/api/score', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId,
            scenarioId: scenario?.id,
            transcript,
            outcome: endOutcome,
          }),
        });

        if (!response.ok) throw new Error('Failed to score session');

        const data = await response.json();
        setResults({
          criteriaMet: data.results.criteriaMet,
          criteriaScore: data.results.criteriaScore,
          styleScores: data.results.styleScores,
          totalScore: data.results.totalScore,
          feedback: data.results.feedback,
          durationSeconds: data.results.durationSeconds,
        });
      } catch (error) {
        console.error('Scoring error:', error);
        // Set fallback results for demo
        setResults({
          criteriaMet: [],
          criteriaScore: 0,
          styleScores: { empathy: 5, professionalism: 5, de_escalation: 5, clarity: 5 },
          totalScore: 20,
          feedback: 'Unable to score session. Please try again.',
          durationSeconds: 0,
        });
      }

      setStatus('ended');
    },
    [status, sessionId, scenario, transcript, setStatus, stopTTS]
  );

  // Handle play again
  const handlePlayAgain = useCallback(() => {
    reset();
    setShowEndModal(false);
    setResults(null);
    startSession();
  }, [reset, startSession]);

  // Loading state
  if (isLoading || !scenario) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  // Intro screen
  if (status === 'loading' || status === 'intro') {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-2xl mx-auto">
          <Button
            variant="ghost"
            onClick={() => router.push('/dashboard')}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>

          <Card>
            <CardHeader>
              <CardTitle>{scenario.title}</CardTitle>
              <CardDescription>{scenario.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="font-medium mb-2">Patient</h3>
                <p className="text-sm text-muted-foreground">
                  {scenario.patient_config.name}, {scenario.patient_config.age} y/o{' '}
                  {scenario.patient_config.gender}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {scenario.patient_config.appearance.description}
                </p>
              </div>

              <div>
                <h3 className="font-medium mb-2">Objectives</h3>
                <ul className="text-sm text-muted-foreground space-y-1">
                  {scenario.scoring_criteria.slice(0, 3).map((c) => (
                    <li key={c.id}>• {c.description}</li>
                  ))}
                  {scenario.scoring_criteria.length > 3 && (
                    <li>• And {scenario.scoring_criteria.length - 3} more...</li>
                  )}
                </ul>
              </div>

              <div>
                <h3 className="font-medium mb-2">Settings</h3>
                <div className="flex items-center gap-4">
                  <Button
                    variant={ttsEnabled ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setTtsEnabled(!ttsEnabled)}
                  >
                    {ttsEnabled ? (
                      <Volume2 className="w-4 h-4 mr-2" />
                    ) : (
                      <VolumeX className="w-4 h-4 mr-2" />
                    )}
                    Voice {ttsEnabled ? 'On' : 'Off'}
                  </Button>
                </div>
              </div>

              <Button onClick={startSession} className="w-full" size="lg">
                <Play className="w-4 h-4 mr-2" />
                Start Session
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Main game UI
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleEndSession('user_ended')}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            End Session
          </Button>
          <span className="text-sm font-medium">{scenario.title}</span>
        </div>

        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setTtsEnabled(!ttsEnabled);
              if (ttsEnabled) stopTTS();
            }}
          >
            {ttsEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </Button>
          <SessionTimer onTimeout={handleTimeout} />
        </div>
      </header>

      {/* Main content */}
      <div className="flex flex-col lg:flex-row h-[calc(100vh-57px)]">
        {/* 3D Scene */}
        <div className="w-full lg:w-1/2 h-[300px] lg:h-full p-4">
          <GameCanvas patientGender={scenario.patient_config.gender} />
        </div>

        {/* Chat and controls */}
        <div className="w-full lg:w-1/2 h-full flex flex-col p-4 gap-4">
          <div className="flex-1 min-h-0">
            <ChatInterface
              onSendMessage={handleSendMessage}
              disabled={status !== 'playing'}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ActionPanel
              actions={scenario.available_actions}
              onAction={handleAction}
              disabled={status !== 'playing'}
            />
            <FeedbackOverlay criteria={scenario.scoring_criteria} />
          </div>
        </div>
      </div>

      {/* End session modal */}
      <EndSessionModal
        open={showEndModal}
        outcome={outcome}
        results={results}
        criteria={scenario.scoring_criteria}
        scenarioId={scenario.id}
        onPlayAgain={handlePlayAgain}
      />
    </div>
  );
}
