/**
 * Client-safe application types and constants.
 *
 * Keep this module free of database imports: client components import the
 * constants and types below, and pulling `mongodb` into a client bundle fails.
 */
export const MIN_COOLDOWN_HOURS = 6;
export const MAX_COOLDOWN_HOURS = 72;
export const DEFAULT_COOLDOWN_HOURS = 24;
export const MAX_QUESTIONS = 25;
export const MAX_ANSWER_LENGTH = 5000;

export type ApplicationQuestionType = "short" | "long";

export type ApplicationQuestion = {
  id: string;
  label: string;
  required: boolean;
  type: ApplicationQuestionType;
};

export type ApplicationRecord = {
  id: string;
  title: string;
  description: string;
  questions: ApplicationQuestion[];
  cooldownHours: number;
  open: boolean;
  createdAt: number;
  updatedAt: number;
};

export type ApplicationSettings = {
  open: boolean;
};

export type ApplicationSubmissionStatus = "pending" | "rejected";

export type ApplicationAnswer = {
  questionId: string;
  label: string;
  answer: string;
};

export type ApplicationSubmission = {
  id: string;
  applicationId: string;
  applicationTitle: string;
  userId: string;
  userName: string;
  userEmail: string;
  discordId: string;
  discordUsername: string;
  discordGlobalName: string | null;
  discordAvatar: string | null;
  answers: ApplicationAnswer[];
  status: ApplicationSubmissionStatus;
  createdAt: number;
  updatedAt: number;
};

export type ApplicationDraft = {
  title: string;
  description: string;
  questions: ApplicationQuestion[];
  cooldownHours: number;
  open: boolean;
};

export function isApplicationQuestionType(value: unknown): value is ApplicationQuestionType {
  return value === "short" || value === "long";
}

export function isSubmissionStatus(value: unknown): value is ApplicationSubmissionStatus {
  return value === "pending" || value === "rejected";
}

/** Milliseconds until the same account may apply again. 0 means ready now. */
export function cooldownRemaining(
  submission: Pick<ApplicationSubmission, "createdAt"> | null,
  cooldownHours: number,
  now = Date.now(),
): number {
  if (!submission) {
    return 0;
  }
  const readyAt = submission.createdAt + cooldownHours * 60 * 60 * 1000;
  return Math.max(0, readyAt - now);
}
