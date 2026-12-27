import type { InterviewEvaluation } from "@/types/evaluation";
import type { ExecutionResult } from "@/types/execution";
import type { CodingQuestion } from "@/types/question";
import type {
  IntegrityEventMetadata,
  IntegrityEventRecord,
  IntegrityEventType,
  RoomIntegritySummary,
} from "@/types/integrity";

export interface RoomRow {
  id: string;
  interviewer_id?: string;
  interviewee_id?: string | null;
  password_hash: string;
  status: "active" | "ended" | "expired";
  created_at: number;
  expires_at: number;
  ended_at: number | null;
  language: string;
  code_snapshot: string;
  yjs_state: string | null;
  last_execution?: ExecutionResult | null;
  pinned_report?: boolean;
  evaluation?: InterviewEvaluation | null;
}

export function getDb(): Promise<import("mongodb").Db>;
export function createRoom(params: {
  interviewerId: string;
  id: string;
  passwordHash: string;
  expiresAt: number;
  language?: string;
}): Promise<RoomRow>;
export function getRoomById(roomId: string): Promise<RoomRow | null>;
export function saveRoomYjsState(
  roomId: string,
  params: {
    yjsStateBase64?: string | null;
    codeSnapshot?: string | null;
    language?: string | null;
    lastExecution?: ExecutionResult | null;
  },
): Promise<void>;
export function saveRoomLastExecution(roomId: string, lastExecution: ExecutionResult | null): Promise<void>;
export function getRoomEvaluation(roomId: string): Promise<InterviewEvaluation | null>;
export function saveRoomEvaluation(roomId: string, evaluation: InterviewEvaluation): Promise<InterviewEvaluation>;
export function setRoomReportPinned(roomId: string, pinned: boolean, retentionExpiryMs: number): Promise<boolean>;
export function listCustomQuestions(interviewerId: string): Promise<CodingQuestion[]>;
export function createCustomQuestion(interviewerId: string, question: CodingQuestion): Promise<CodingQuestion>;
export function deleteCustomQuestion(id: string, interviewerId: string): Promise<boolean>;
export function endRoom(
  roomId: string,
  params?: {
    codeSnapshot?: string | null;
    language?: string | null;
    yjsStateBase64?: string | null;
  },
): Promise<RoomRow | null>;
export function getActiveParticipantCount(roomId: string): Promise<number>;
export function registerActiveParticipant(params: {
  socketId: string;
  roomId: string;
  participantId: string;
  name: string;
}): Promise<void>;
export function unregisterActiveParticipant(socketId: string): Promise<void>;
export function clearAllActiveParticipants(): Promise<void>;
export function logIntegrityEvent(params: {
  roomId: string;
  participantId: string;
  participantName: string;
  eventType: IntegrityEventType;
  metadata?: IntegrityEventMetadata;
  createdAt?: number;
}): Promise<IntegrityEventRecord>;
export function getIntegrityEvents(roomId: string): Promise<IntegrityEventRecord[]>;
export function getIntegritySummary(roomId: string): Promise<RoomIntegritySummary>;
export const REVIEW_FOLLOW_UP_MS: number;
export function hasReportActivityWindow(roomId: string, participantId: string, timestamp: number): Promise<boolean>;
export function saveReportActivity(
  roomId: string,
  participantId: string,
  kind: "edit" | "run",
  timestamp: number,
  lineRanges?: Array<[number, number]>,
): Promise<void>;
export function getReportActivity(roomId: string): Promise<Array<{
  id: number;
  participantId: string;
  kind: "window" | "edit" | "run";
  timestamp: number;
  eventId: number | null;
  lineRanges: string | null;
}>>;
export const VALID_INTEGRITY_EVENT_TYPES: Set<string>;
export function cleanupExpiredRooms(): Promise<string[]>;
