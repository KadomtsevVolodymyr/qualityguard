import { NextRequest, NextResponse } from 'next/server';
import { getComment, removeComment } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getCurrentUser(req);
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const comment = await getComment(params.id);
  if (!comment) return NextResponse.json({ error: 'not_found' }, { status: 404 });

  await removeComment(comment.id);
  return new NextResponse(null, { status: 204 });
}
