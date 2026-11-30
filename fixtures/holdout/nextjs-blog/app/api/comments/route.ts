import { NextRequest, NextResponse } from 'next/server';
import { getPostById, insertComment, listComments } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

const MAX_PAGE_SIZE = 50;

export async function GET(req: NextRequest) {
  const postId = req.nextUrl.searchParams.get('postId');
  if (!postId) return NextResponse.json({ error: 'postId_required' }, { status: 400 });

  const requested = Number(req.nextUrl.searchParams.get('limit') ?? 20);
  const limit = Math.min(Math.max(requested, 1), MAX_PAGE_SIZE);
  return NextResponse.json({ items: await listComments(postId, limit) });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser(req);
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { postId, body } = await req.json();
  const post = await getPostById(postId);
  if (!post) return NextResponse.json({ error: 'not_found' }, { status: 404 });

  const comment = await insertComment({ postId, authorId: user.id, body });
  return NextResponse.json(comment, { status: 201 });
}
