export type ThreadStatus = "running" | "paused" | "done";

export type ResearchStage = "scope" | "research" | "advise";

export interface AdviceOption {
  id?: string;
  label: string;
  description?: string;
}

export interface ClarificationItem {
  asked_by: "scope" | "advise";
  text: string;
  answer: string;
}

export interface BriefResponse {
  thread_id: string;
  brief?: string;
  status: ThreadStatus | "error";
  question: string | null;
  pending_question?: string | null;
  map_output: string | null;
  stage?: ResearchStage | null;
  paused_at?: "" | "scope" | "advise" | null;
  question_options?: string[] | null;
  advice_explanation?: string | null;
  advice_options?: AdviceOption[] | null;
  advice_plan?: string | null;
  advise_answer?: string | null;
  interpretation?: string | null;
  sub_questions?: string[] | null;
  clarifications?: ClarificationItem[] | null;
  critic_issues?: string | null;
  critic_revised?: boolean;
  critic_skipped?: boolean;
  from_cache?: boolean;
  error?: string | null;
}

export interface ClaimItem {
  id: string;
  text: string;
  sourceUrl: string | null;
  sourceTitle: string | null;
  sourceDomain: string | null;
}

export interface ConsensusMap {
  agreed: ClaimItem[];
  contested: ClaimItem[];
  thinEvidence: ClaimItem[];
}

export interface RecentBriefEntry {
  thread_id: string;
  brief: string;
  status: ThreadStatus;
  updatedAt: number;
  pauseCount: number;
  stage?: ResearchStage | null;
  question?: string | null;
  question_options?: string[] | null;
  map_output?: string | null;
  advice_explanation?: string | null;
  advice_options?: AdviceOption[] | null;
  advice_plan?: string | null;
  advise_answer?: string | null;
  interpretation?: string | null;
  sub_questions?: string[] | null;
  clarifications?: ClarificationItem[] | null;
  critic_issues?: string | null;
  critic_revised?: boolean;
  critic_skipped?: boolean;
  from_cache?: boolean;
}
