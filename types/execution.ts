export interface TestCaseInput {
  id: string;
  label: string;
  stdin: string;
  expectedOutput: string;
  hidden?: boolean;
}

export interface TestCaseExecutionResult {
  id: string;
  label: string;
  hidden?: boolean;
  passed: boolean;
  expectedOutput: string;
  actualOutput: string;
  statusId: number;
  statusDescription: string;
  time: string | null;
  memory: number | null;
  error?: string;
}

export interface ExecutionRequest {
  sourceCode: string;
  language: string;
  stdin: string;
  testCases?: TestCaseInput[];
}

export interface ExecutionResult {
  ok: boolean;
  language: string;
  statusId: number;
  statusDescription: string;
  stdout: string;
  stderr: string;
  compileOutput: string;
  message: string;
  exitCode: number | null;
  exitSignal: number | null;
  time: string | null;
  memory: number | null;
  ranAt: string;
  ranBy?: string;
  error?: string;
  suiteResults?: TestCaseExecutionResult[];
}
