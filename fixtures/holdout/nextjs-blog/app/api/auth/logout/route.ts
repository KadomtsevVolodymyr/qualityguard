import { NextRequest, NextResponse } from 'next/server';
import { destroySession } from '@/lib/db';
import { SESSION_COOKIE } from '@/lib/auth';
import { safeRedirectTarget } from '@/lib/redirect';

export async function POST(req: NextRequest) {
  const sid = req.cookies.get(SESSION_COOKIE)?.value;
  if (sid) await destroySession(sid);

  const origin = new URL(req.url).origin;
  const target = safeRedirectTarget(req.nextUrl.searchParams.get('returnTo'), origin);
  const res = NextResponse.redirect(new URL(target, origin), 303);
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
