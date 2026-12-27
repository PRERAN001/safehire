export type QuestionDifficulty = "easy" | "medium" | "hard";

export interface QuestionTestCase {
  id: string;
  label: string;
  stdin: string;
  expectedOutput: string;
  hidden?: boolean;
}

export interface CodingQuestion {
  id: string;
  title: string;
  difficulty: QuestionDifficulty;
  prompt: string;
  language: string;
  starterCode: string;
  testCases: QuestionTestCase[];
  isBuiltIn?: boolean;
  createdAt?: number;
}
