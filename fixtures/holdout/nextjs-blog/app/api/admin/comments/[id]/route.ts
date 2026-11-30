import { NextRequest, NextResponse } from 'next/server';
import { approveComment, getComment, removeComment } from '@/lib/db';
import { requireRole } from '@/lib/auth';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = await requireRole(req, 'admin');
  if (!admin) return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  const comment = await getComment(params.id);
  if (!comment) return NextResponse.json({ error: 'not_found' }, { status: 404 });

  const action = req.nextUrl.searchParams.get('action');
  if (action === 'approve') {
    await approveComment(comment.id);
  } else if (action === 'delete') {
    await removeComment(comment.id);
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = await requireRole(req, 'admin');
  if (!admin) return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  await removeComment(params.id);
  return new NextResponse(null, { status: 204 });
}
