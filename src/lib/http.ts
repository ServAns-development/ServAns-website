import { NextResponse } from "next/server";
import { accountsCookieOptions, createSessionToken, sessionCookieOptions } from "./auth";

export function jsonError(message: string, status = 400): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

export function withSessionToken(response: NextResponse, token: string): NextResponse {
  const options = sessionCookieOptions();
  response.cookies.set({
    name: options.name,
    value: token,
    httpOnly: options.httpOnly,
    sameSite: options.sameSite,
    secure: options.secure,
    path: options.path,
    maxAge: options.maxAge,
  });
  return response;
}

export function withSession(response: NextResponse, userId: string, passwordChangedAt = 0): NextResponse {
  return withSessionToken(response, createSessionToken(userId, passwordChangedAt));
}

export function clearSession(response: NextResponse): NextResponse {
  const options = sessionCookieOptions();
  response.cookies.set({
    name: options.name,
    value: "",
    httpOnly: options.httpOnly,
    sameSite: options.sameSite,
    secure: options.secure,
    path: options.path,
    maxAge: 0,
  });
  return response;
}

export function setAccountsCookie(response: NextResponse, tokens: string[]): NextResponse {
  const options = accountsCookieOptions();
  if (tokens.length === 0) {
    response.cookies.set({
      name: options.name,
      value: "",
      httpOnly: options.httpOnly,
      sameSite: options.sameSite,
      secure: options.secure,
      path: options.path,
      maxAge: 0,
    });
    return response;
  }

  response.cookies.set({
    name: options.name,
    value: JSON.stringify(tokens),
    httpOnly: options.httpOnly,
    sameSite: options.sameSite,
    secure: options.secure,
    path: options.path,
    maxAge: options.maxAge,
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
