export type HireRecommendation =
  | "strong_hire"
  | "hire"
  | "leaning_no"
  | "no_hire"
  | "pending";

export interface InterviewEvaluation {
  problemSolving: number | null;
  codeQuality: number | null;
  communication: number | null;
  technicalDepth: number | null;
  recommendation: HireRecommendation;
  notes: string;
  updatedAt: number;
}
