
export enum Step {
  ANCHOR = 'ANCHOR',
  PLAN_A = 'PLAN_A',
  PLAN_B = 'PLAN_B',
  PLAN_C = 'PLAN_C',
  REFLECT = 'REFLECT'
}

export interface TimelineEntry {
  year: number;
  career: string;
  personal: string;
  milestone: string;
}

export interface PastExperience {
  year: string;
  event: string;
}

export interface DashboardMetrics {
  resources: number; // 0-100
  likability: number;
  confidence: number;
  coherence: number;
}

export interface OdysseyPlan {
  id: string;
  type: 'A' | 'B' | 'C';
  title: string;
  timeline: TimelineEntry[];
  questions: string[];
  dashboard: DashboardMetrics;
  considerations: {
    location: string;
    identity: string;
    impact: string;
  };
}

export interface Message {
  role: 'user' | 'model';
  text: string;
  planUpdate?: OdysseyPlan;
  pastExperiencesUpdate?: PastExperience[];
}

export interface AppState {
  currentStep: Step;
  messages: Message[];
  plans: OdysseyPlan[];
  userProfile: {
    profession?: string;
    age?: string;
    location?: string;
    wish?: string;
    pastExperiences: PastExperience[];
  };
}
