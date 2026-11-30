import { cookies } from "next/headers";
import { ACCOUNTS_COOKIE_NAME, SESSION_COOKIE_NAME, verifySessionToken } from "./auth";
import { MAX_SWITCHABLE_ACCOUNTS } from "./account-limits";
import { findUserById, type SessionUser } from "./session";

export { MAX_SWITCHABLE_ACCOUNTS } from "./account-limits";

export type SwitchableAccount = {
  id: string;
  name: string;
  email: string;
  role: string;
  plan: string;
  active: boolean;
};

/** Parse the accounts cookie, ignoring anything malformed. */
export function parseAccountTokens(raw: string | undefined | null): string[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .filter((token): token is string => typeof token === "string" && token.length <= 2048)
      .slice(0, MAX_SWITCHABLE_ACCOUNTS);
  } catch {
    return [];
  }
}

export async function readAccountCookie(): Promise<{
  sessionToken: string | undefined;
  tokens: string[];
}> {
  const store = await cookies();
  return {
    sessionToken: store.get(SESSION_COOKIE_NAME)?.value,
    tokens: parseAccountTokens(store.get(ACCOUNTS_COOKIE_NAME)?.value),
  };
}

/**
 * Put the newly issued token first, keep the current session, then preserve
 * any other valid sessions. Expired tokens and duplicate accounts are dropped.
 */
export function mergeAccountTokens(
  nextToken: string,
  sessionToken: string | undefined,
  tokens: string[],
): string[] {
  const candidates = [nextToken, ...(sessionToken ? [sessionToken] : []), ...tokens];
  const seen = new Set<string>();
  const merged: string[] = [];

  for (const token of candidates) {
    const session = verifySessionToken(token);
    if (!session || seen.has(session.userId)) {
      continue;
    }
    seen.add(session.userId);
    merged.push(token);
    if (merged.length >= MAX_SWITCHABLE_ACCOUNTS) {
      break;
    }
  }

  return merged;
}

/** Resolve the saved sessions that can be offered in the account switcher. */
export async function listSwitchableAccounts(current: SessionUser): Promise<SwitchableAccount[]> {
  const { tokens } = await readAccountCookie();
  const accounts: SwitchableAccount[] = [];
  const seen = new Set<string>();

  for (const token of tokens) {
    const session = verifySessionToken(token);
    if (!session || seen.has(session.userId)) {
      continue;
    }
    const user = await findUserById(session.userId);
    if (!user || user.password_changed_at !== session.passwordChangedAt) {
      continue;
    }
    seen.add(user.id);
    accounts.push({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      plan: user.plan,
      active: user.id === current.id,
    });
  }

  const currentIndex = accounts.findIndex((account) => account.id === current.id);
  if (currentIndex === -1) {
    accounts.unshift({
      id: current.id,
      name: current.name,
      email: current.email,
      role: current.role,
      plan: current.plan,
      active: true,
    });
  } else {
    const [active] = accounts.splice(currentIndex, 1);
    accounts.unshift(active);
  }

  return accounts.map((account) => ({ ...account, active: account.id === current.id }));
}

/** Maps switchable accounts into the shape the menu component renders. */
export function toAccountOptions(accounts: SwitchableAccount[]): Array<{
  id: string;
  name: string;
  email: string;
  active: boolean;
}> {
  return accounts.map(({ id, name, email, active }) => ({ id, name, email, active }));
}

/** Find a still-valid saved token for an account. */
export async function findAccountToken(userId: string, tokens: string[]): Promise<string | null> {
  for (const token of tokens) {
    const session = verifySessionToken(token);
    if (!session || session.userId !== userId) {
      continue;
    }
    const user = await findUserById(userId);
    if (!user || user.password_changed_at !== session.passwordChangedAt) {
      return null;
    }
    return token;
  }
  return null;
}
