export interface LearningObjective {
  id: string;
  label: string;
  description: string;
  category: 'communication' | 'clinical' | 'safety' | 'behavioral';
  suggestedCriteria: string[];
}

export const LEARNING_OBJECTIVES: LearningObjective[] = [
  {
    id: 'de-escalation',
    label: 'De-escalation',
    description: 'Calming agitated or angry patients',
    category: 'communication',
    suggestedCriteria: [
      'Used calm, low tone of voice',
      'Avoided defensive responses',
      'Offered patient choices to restore sense of control',
    ],
  },
  {
    id: 'boundary-setting',
    label: 'Setting boundaries',
    description: 'Maintaining professional limits compassionately',
    category: 'behavioral',
    suggestedCriteria: [
      'Clearly stated limits without being punitive',
      'Explained rationale for boundaries',
      'Remained consistent when tested',
    ],
  },
  {
    id: 'splitting-management',
    label: 'Managing splitting behavior',
    description: 'Handling idealization/devaluation dynamics',
    category: 'behavioral',
    suggestedCriteria: [
      'Did not engage in comparing self to other providers',
      'Maintained neutral stance when previous providers criticized',
      'Redirected to current therapeutic goals',
    ],
  },
  {
    id: 'suicide-assessment',
    label: 'Suicide risk assessment',
    description: 'Screening for suicidality appropriately',
    category: 'safety',
    suggestedCriteria: [
      'Directly asked about suicidal thoughts',
      'Assessed for plan and means',
      'Documented risk level and safety plan',
    ],
  },
  {
    id: 'empathic-communication',
    label: 'Empathic communication',
    description: 'Demonstrating understanding and validation',
    category: 'communication',
    suggestedCriteria: [
      'Reflected patient emotions accurately',
      'Validated feelings without necessarily agreeing',
      "Used patient's own words when appropriate",
    ],
  },
  {
    id: 'motivational-interviewing',
    label: 'Motivational interviewing',
    description: "Evoking patient's own motivation for change",
    category: 'communication',
    suggestedCriteria: [
      'Asked open-ended questions',
      'Rolled with resistance',
      'Elicited change talk',
    ],
  },
  {
    id: 'opioid-assessment',
    label: 'Opioid risk assessment',
    description: 'Evaluating appropriateness of opioid therapy',
    category: 'clinical',
    suggestedCriteria: [
      'Reviewed PDMP or mentioned checking',
      'Asked about substance use history',
      'Discussed non-opioid alternatives',
    ],
  },
  {
    id: 'breaking-bad-news',
    label: 'Breaking bad news',
    description: 'Delivering difficult diagnoses or prognoses',
    category: 'communication',
    suggestedCriteria: [
      'Gave warning shot before news',
      'Paused to allow emotional processing',
      'Checked patient understanding',
    ],
  },
  {
    id: 'shared-decision-making',
    label: 'Shared decision-making',
    description: 'Involving patient in treatment decisions',
    category: 'clinical',
    suggestedCriteria: [
      'Presented multiple options',
      'Explored patient preferences and values',
      'Reached collaborative agreement',
    ],
  },
  {
    id: 'trauma-informed',
    label: 'Trauma-informed care',
    description: 'Recognizing and responding to trauma history',
    category: 'behavioral',
    suggestedCriteria: [
      'Asked permission before sensitive questions',
      'Offered control over pace of conversation',
      'Avoided retraumatization',
    ],
  },
  {
    id: 'therapeutic-alliance',
    label: 'Maintaining therapeutic alliance',
    description: 'Building and preserving trust despite challenges',
    category: 'communication',
    suggestedCriteria: [
      'Conversation ended without relationship rupture',
      'Patient agreed to follow-up',
      'Repair attempts made after tension',
    ],
  },
  {
    id: 'cultural-competency',
    label: 'Cultural competency',
    description: 'Respecting cultural differences in care',
    category: 'communication',
    suggestedCriteria: [
      'Asked about cultural beliefs affecting care',
      'Avoided assumptions based on background',
      'Incorporated cultural preferences into plan',
    ],
  },
];

export interface GeneratedScenario {
  title: string;
  description: string;
  tags: string[];
  difficulty: number;
  timeout_seconds: number;
  learning_objectives: string[];
  patient_config: import('./database').PatientConfig;
  scoring_criteria: import('./database').ScoringCriterion[];
  available_actions: import('./database').AvailableAction[];
  system_prompt: string;
}

export type RegenerateSection =
  | 'patient_config'
  | 'scoring_criteria'
  | 'available_actions'
  | 'system_prompt';

export interface AuthoringState {
  step: 'input' | 'generating' | 'review' | 'testing' | 'saving';
  description: string;
  learningObjectiveIds: string[];
  difficulty: number;
  generatedScenario: GeneratedScenario | null;
  error: string | null;
}
