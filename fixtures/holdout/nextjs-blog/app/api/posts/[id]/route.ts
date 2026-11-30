import { NextRequest, NextResponse } from 'next/server';
import { getPostById } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getCurrentUser(req);
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  try {
    const post = await getPostById(params.id);
    if (!post) return NextResponse.json({ error: 'not_found' }, { status: 404 });
    if (post.authorId !== user.id && user.role !== 'admin') {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    }

    const changes = await req.json();
    Object.assign(post, changes);
    return NextResponse.json(post);
  } catch (err) {
    const error = err as Error;
    return NextResponse.json({ error: error.message, stack: error.stack }, { status: 500 });
  }
}
