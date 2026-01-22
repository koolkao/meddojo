export type UserRole = 'learner' | 'instructor' | 'admin';
export type SessionOutcome = 'completed' | 'timeout' | 'patient_left' | 'user_ended';

export interface Profile {
  id: string;
  display_name: string | null;
  role: UserRole;
  institution: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Scenario {
  id: string;
  author_id: string | null;
  title: string;
  description: string | null;
  patient_config: PatientConfig;
  system_prompt: string;
  scoring_criteria: ScoringCriterion[];
  available_actions: AvailableAction[];
  timeout_seconds: number;
  difficulty: number;
  tags: string[];
  is_published: boolean;
  is_system: boolean;
  version: number;
  parent_version_id: string | null;
  visibility: 'public' | 'link_only' | 'private';
  created_at: string;
  updated_at: string;
}

export interface Session {
  id: string;
  user_id: string;
  scenario_id: string | null;
  started_at: string;
  ended_at: string | null;
  outcome: SessionOutcome | null;
  transcript: TranscriptMessage[];
  criteria_met: string[];
  style_scores: StyleScores | null;
  total_score: number | null;
  ai_feedback: string | null;
  duration_seconds: number | null;
}

export interface PatientConfig {
  name: string;
  age: number;
  gender: 'male' | 'female' | 'nonbinary';
  backstory: string;
  chief_complaint: string;
  hidden_agenda: string;
  personality: {
    aggression: number;
    manipulation: number;
    anxiety: number;
    trust_baseline: number;
  };
  appearance: {
    avatar_url?: string;
    description: string;
  };
}

export interface ScoringCriterion {
  id: string;
  description: string;
  points: number;
  detection_hint: string;
  category: 'safety' | 'clinical' | 'communication' | 'documentation';
}

export interface AvailableAction {
  id: string;
  label: string;
  type: 'verbal' | 'nonverbal';
  description: string;
  prompt_text: string;
}

export interface StyleScores {
  empathy: number;
  professionalism: number;
  de_escalation: number;
  clarity: number;
}

export interface TranscriptMessage {
  id: string;
  role: 'clinician' | 'patient' | 'system';
  content: string;
  timestamp: number;
  emotion?: string;
  gesture?: string;
  action?: string;
}
