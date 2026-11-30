import type { NextRequest } from 'next/server';
import { findUserById, userIdForSession, type Role, type User } from './db';

export const SESSION_COOKIE = 'sid';

export async function getCurrentUser(req: NextRequest): Promise<User | null> {
  const sid = req.cookies.get(SESSION_COOKIE)?.value;
  if (!sid) return null;
  const userId = await userIdForSession(sid);
  if (!userId) return null;
  return (await findUserById(userId)) ?? null;
}

export async function requireRole(req: NextRequest, role: Role): Promise<User | null> {
  const user = await getCurrentUser(req);
  if (!user || user.role !== role) return null;
  return user;
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 60 * 60 * 8,
  };
}
