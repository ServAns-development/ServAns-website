import type { DiscordConnection } from "./connections";
import { getDb } from "./db";
import { newId } from "./keys";
import type { SessionUser } from "./session";

import {
  DEFAULT_COOLDOWN_HOURS,
  MAX_ANSWER_LENGTH,
  MAX_COOLDOWN_HOURS,
  MAX_QUESTIONS,
  MIN_COOLDOWN_HOURS,
  cooldownRemaining,
  isApplicationQuestionType,
  isSubmissionStatus,
  type ApplicationAnswer,
  type ApplicationDraft,
  type ApplicationQuestion,
  type ApplicationRecord,
  type ApplicationSettings,
  type ApplicationSubmission,
  type ApplicationSubmissionStatus,
} from "./applications-shared";

export * from "./applications-shared";

type ApplicationRow = {
  id?: unknown;
  title?: unknown;
  description?: unknown;
  questions?: unknown;
  cooldown_hours?: unknown;
  open?: unknown;
  created_at?: unknown;
  updated_at?: unknown;
};

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback;
}

function normalizeQuestion(value: unknown, index: number, usedIds: Set<string>): ApplicationQuestion | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const item = value as Record<string, unknown>;
  const label = text(item.label).slice(0, 160);
  if (!label) {
    return null;
  }
  const requested = text(item.id);
  const id =
    /^[a-zA-Z0-9_-]{1,64}$/.test(requested) && !usedIds.has(requested)
      ? requested
      : `q${index + 1}_${newId().slice(0, 8)}`;
  usedIds.add(id);
  return {
    id,
    label,
    required: item.required === true,
    type: isApplicationQuestionType(item.type) ? item.type : "long",
  };
}

/** Validates an admin-submitted application draft. */
export function parseApplicationDraft(
  value: unknown,
): { ok: true; draft: ApplicationDraft } | { ok: false; error: string } {
  if (!value || typeof value !== "object") {
    return { ok: false, error: "Application details are required" };
  }
  const item = value as Record<string, unknown>;
  const title = text(item.title).slice(0, 80);
  if (!title) {
    return { ok: false, error: "Give the application a title" };
  }
  const description = text(item.description).slice(0, 800);
  if (!Array.isArray(item.questions)) {
    return { ok: false, error: "Questions must be a list" };
  }
  if (item.questions.length === 0) {
    return { ok: false, error: "Add at least one question" };
  }
  if (item.questions.length > MAX_QUESTIONS) {
    return { ok: false, error: `An application can have at most ${MAX_QUESTIONS} questions` };
  }

  const usedIds = new Set<string>();
  const questions: ApplicationQuestion[] = [];
  for (let index = 0; index < item.questions.length; index++) {
    const question = normalizeQuestion(item.questions[index], index, usedIds);
    if (!question) {
      return { ok: false, error: `Question ${index + 1} needs a prompt` };
    }
    questions.push(question);
  }

  const cooldownHours = Number(item.cooldownHours);
  if (
    !Number.isInteger(cooldownHours) ||
    cooldownHours < MIN_COOLDOWN_HOURS ||
    cooldownHours > MAX_COOLDOWN_HOURS
  ) {
    return {
      ok: false,
      error: `Cooldown must be between ${MIN_COOLDOWN_HOURS} and ${MAX_COOLDOWN_HOURS} hours`,
    };
  }

  return {
    ok: true,
    draft: {
      title,
      description,
      questions,
      cooldownHours,
      open: item.open !== false,
    },
  };
}

function toApplication(row: ApplicationRow | null): ApplicationRecord | null {
  if (!row || typeof row.id !== "string" || typeof row.title !== "string") {
    return null;
  }
  const rawQuestions = Array.isArray(row.questions) ? row.questions : [];
  const usedIds = new Set<string>();
  const questions = rawQuestions
    .map((question, index) => normalizeQuestion(question, index, usedIds))
    .filter((question): question is ApplicationQuestion => Boolean(question));
  return {
    id: row.id,
    title: row.title,
    description: text(row.description),
    questions,
    cooldownHours:
      Number.isInteger(Number(row.cooldown_hours)) &&
      Number(row.cooldown_hours) >= MIN_COOLDOWN_HOURS &&
      Number(row.cooldown_hours) <= MAX_COOLDOWN_HOURS
        ? Number(row.cooldown_hours)
        : DEFAULT_COOLDOWN_HOURS,
    open: row.open !== false,
    createdAt: Number(row.created_at) || 0,
    updatedAt: Number(row.updated_at) || Number(row.created_at) || 0,
  };
}

type SettingsDoc = {
  _id: string;
  applications_open?: unknown;
};

export async function getApplicationSettings(): Promise<ApplicationSettings> {
  const db = await getDb();
  const doc = await db
    .collection<SettingsDoc>("settings")
    .findOne({ _id: "global" }, { projection: { applications_open: 1 } });
  return { open: doc?.applications_open !== false };
}

export async function setApplicationSettings(open: boolean): Promise<ApplicationSettings> {
  const db = await getDb();
  await db
    .collection<SettingsDoc>("settings")
    .updateOne({ _id: "global" }, { $set: { applications_open: open } }, { upsert: true });
  return { open };
}

export async function listApplications(): Promise<ApplicationRecord[]> {
  const db = await getDb();
  const rows = await db
    .collection("applications")
    .find({}, { projection: { _id: 0 } })
    .sort({ created_at: 1 })
    .toArray();
  return rows
    .map((row) => toApplication(row as ApplicationRow))
    .filter((row): row is ApplicationRecord => Boolean(row));
}

export async function getApplication(id: string): Promise<ApplicationRecord | null> {
  const db = await getDb();
  const row = await db
    .collection("applications")
    .findOne({ id }, { projection: { _id: 0 } });
  return toApplication(row as ApplicationRow | null);
}

export async function createApplication(draft: ApplicationDraft): Promise<ApplicationRecord> {
  const db = await getDb();
  const now = Date.now();
  const id = newId();
  await db.collection("applications").insertOne({
    id,
    title: draft.title,
    description: draft.description,
    questions: draft.questions,
    cooldown_hours: draft.cooldownHours,
    open: draft.open,
    created_at: now,
    updated_at: now,
  });
  const created = await getApplication(id);
  if (!created) {
    throw new Error("Application was created but could not be loaded");
  }
  return created;
}

export async function updateApplication(
  id: string,
  draft: ApplicationDraft,
): Promise<ApplicationRecord | null> {
  const db = await getDb();
  const result = await db.collection("applications").updateOne(
    { id },
    {
      $set: {
        title: draft.title,
        description: draft.description,
        questions: draft.questions,
        cooldown_hours: draft.cooldownHours,
        open: draft.open,
        updated_at: Date.now(),
      },
    },
  );
  if (result.matchedCount === 0) {
    return null;
  }
  return getApplication(id);
}

export async function setApplicationOpen(id: string, open: boolean): Promise<ApplicationRecord | null> {
  const db = await getDb();
  const result = await db
    .collection("applications")
    .updateOne({ id }, { $set: { open, updated_at: Date.now() } });
  if (result.matchedCount === 0) {
    return null;
  }
  return getApplication(id);
}

/** Deletes a form and every submission that belongs to it. */
export async function deleteApplication(id: string): Promise<boolean> {
  const db = await getDb();
  const result = await db.collection("applications").deleteOne({ id });
  if (result.deletedCount === 0) {
    return false;
  }
  await db.collection("application_submissions").deleteMany({ application_id: id });
  return true;
}

type SubmissionRow = {
  id?: unknown;
  application_id?: unknown;
  application_title?: unknown;
  user_id?: unknown;
  user_name?: unknown;
  user_email?: unknown;
  discord_id?: unknown;
  discord_username?: unknown;
  discord_global_name?: unknown;
  discord_avatar?: unknown;
  answers?: unknown;
  status?: unknown;
  created_at?: unknown;
  updated_at?: unknown;
};

function toSubmission(row: SubmissionRow): ApplicationSubmission | null {
  if (!row || typeof row.id !== "string" || typeof row.application_id !== "string") {
    return null;
  }
  const rawAnswers = Array.isArray(row.answers) ? row.answers : [];
  const answers: ApplicationAnswer[] = [];
  for (const value of rawAnswers) {
    if (!value || typeof value !== "object") {
      continue;
    }
    const answer = value as Record<string, unknown>;
    answers.push({
      questionId: text(answer.question_id),
      label: text(answer.label),
      answer: text(answer.answer),
    });
  }
  return {
    id: row.id,
    applicationId: row.application_id,
    applicationTitle: text(row.application_title, "Application"),
    userId: text(row.user_id),
    userName: text(row.user_name, "Unknown account"),
    userEmail: text(row.user_email),
    discordId: text(row.discord_id),
    discordUsername: text(row.discord_username),
    discordGlobalName:
      typeof row.discord_global_name === "string" && row.discord_global_name
        ? row.discord_global_name
        : null,
    discordAvatar:
      typeof row.discord_avatar === "string" && row.discord_avatar ? row.discord_avatar : null,
    answers,
    status: isSubmissionStatus(row.status) ? row.status : "pending",
    createdAt: Number(row.created_at) || 0,
    updatedAt: Number(row.updated_at) || Number(row.created_at) || 0,
  };
}

export async function listSubmissions(options?: {
  applicationId?: string;
  userId?: string;
  limit?: number;
}): Promise<ApplicationSubmission[]> {
  const db = await getDb();
  const filter: Record<string, unknown> = {};
  if (options?.applicationId) {
    filter.application_id = options.applicationId;
  }
  if (options?.userId) {
    filter.user_id = options.userId;
  }
  const rows = await db
    .collection("application_submissions")
    .find(filter, { projection: { _id: 0 } })
    .sort({ created_at: -1 })
    .limit(Math.min(Math.max(1, options?.limit ?? 500), 1000))
    .toArray();
  return rows
    .map((row) => toSubmission(row as SubmissionRow))
    .filter((row): row is ApplicationSubmission => Boolean(row));
}

export async function getLatestSubmission(
  userId: string,
  applicationId: string,
): Promise<ApplicationSubmission | null> {
  const db = await getDb();
  const row = await db.collection("application_submissions").findOne(
    { user_id: userId, application_id: applicationId },
    { projection: { _id: 0 }, sort: { created_at: -1 } },
  );
  return row ? toSubmission(row as SubmissionRow) : null;
}

export type SubmitResult =
  | { ok: true; submission: ApplicationSubmission }
  | { ok: false; status: number; error: string; retryAt?: number };

export async function submitApplication(input: {
  user: SessionUser;
  discord: DiscordConnection;
  applicationId: string;
  answers: unknown;
}): Promise<SubmitResult> {
  const settings = await getApplicationSettings();
  if (!settings.open) {
    return { ok: false, status: 409, error: "Applications are currently closed." };
  }

  const application = await getApplication(input.applicationId);
  if (!application) {
    return { ok: false, status: 404, error: "Application not found." };
  }
  if (!application.open) {
    return { ok: false, status: 409, error: "This application is currently closed." };
  }

  const latest = await getLatestSubmission(input.user.id, application.id);
  const remaining = cooldownRemaining(latest, application.cooldownHours);
  if (remaining > 0 && latest) {
    return {
      ok: false,
      status: 429,
      error: "You are still in the cooldown period for this application.",
      retryAt: latest.createdAt + application.cooldownHours * 60 * 60 * 1000,
    };
  }

  if (!input.answers || typeof input.answers !== "object" || Array.isArray(input.answers)) {
    return { ok: false, status: 400, error: "Answers must be an object." };
  }
  const submitted = input.answers as Record<string, unknown>;

  const answers: ApplicationAnswer[] = [];
  for (const question of application.questions) {
    const raw = submitted[question.id];
    const answer = typeof raw === "string" ? raw.trim() : "";
    if (question.required && !answer) {
      return { ok: false, status: 400, error: `Answer "${question.label}" is required.` };
    }
    if (answer.length > MAX_ANSWER_LENGTH) {
      return {
        ok: false,
        status: 400,
        error: `Answer "${question.label}" must be ${MAX_ANSWER_LENGTH} characters or fewer.`,
      };
    }
    answers.push({ questionId: question.id, label: question.label, answer });
  }

  const now = Date.now();
  const submission: ApplicationSubmission = {
    id: newId(),
    applicationId: application.id,
    applicationTitle: application.title,
    userId: input.user.id,
    userName: input.user.name,
    userEmail: input.user.email,
    discordId: input.discord.id,
    discordUsername: input.discord.username,
    discordGlobalName: input.discord.globalName,
    discordAvatar: input.discord.avatar,
    answers,
    status: "pending",
    createdAt: now,
    updatedAt: now,
  };

  const db = await getDb();
  await db.collection("application_submissions").insertOne({
    id: submission.id,
    application_id: submission.applicationId,
    application_title: submission.applicationTitle,
    user_id: submission.userId,
    user_name: submission.userName,
    user_email: submission.userEmail,
    discord_id: submission.discordId,
    discord_username: submission.discordUsername,
    discord_global_name: submission.discordGlobalName,
    discord_avatar: submission.discordAvatar,
    answers: answers.map((answer) => ({
      question_id: answer.questionId,
      label: answer.label,
      answer: answer.answer,
    })),
    status: submission.status,
    created_at: now,
    updated_at: now,
  });

  return { ok: true, submission };
}

export async function updateSubmissionStatus(
  id: string,
  status: ApplicationSubmissionStatus,
): Promise<ApplicationSubmission | null> {
  const db = await getDb();
  const result = await db
    .collection("application_submissions")
    .updateOne({ id }, { $set: { status, updated_at: Date.now() } });
  if (result.matchedCount === 0) {
    return null;
  }
  const row = await db.collection("application_submissions").findOne(
    { id },
    { projection: { _id: 0 } },
  );
  return row ? toSubmission(row as SubmissionRow) : null;
}
