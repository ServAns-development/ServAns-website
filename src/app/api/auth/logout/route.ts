import { NextResponse } from "next/server";
import { clearSession, setAccountsCookie } from "@/lib/http";
import { readAccountCookie } from "@/lib/accounts";

export const runtime = "nodejs";

export async function POST() {
  const { sessionToken, tokens } = await readAccountCookie();
  const response = clearSession(NextResponse.json({ ok: true }));
  return setAccountsCookie(
    response,
    sessionToken ? tokens.filter((token) => token !== sessionToken) : tokens,
  );
}
