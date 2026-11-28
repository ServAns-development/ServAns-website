import { NextResponse } from "next/server";
import { cookieSecure, createSessionToken, sessionCookieOptions } from "./auth";

export function jsonError(message: string, status = 400): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

export function withSession(response: NextResponse, userId: string, passwordChangedAt = 0): NextResponse {
  const options = sessionCookieOptions();
  response.cookies.set({
    name: options.name,
    value: createSessionToken(userId, passwordChangedAt),
    httpOnly: options.httpOnly,
    sameSite: options.sameSite,
    secure: options.secure,
    path: options.path,
    maxAge: options.maxAge,
  });
  return response;
}

export function clearSession(response: NextResponse): NextResponse {
  response.cookies.set({
    name: "servans_session",
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: cookieSecure(),
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
