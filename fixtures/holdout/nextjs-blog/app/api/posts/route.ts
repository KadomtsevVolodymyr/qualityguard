import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { countCommentsForPost, insertPost, listPosts } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

const createSchema = z.object({
  title: z.string().min(3).max(140),
  slug: z.string().regex(/^[a-z0-9-]{3,80}$/),
  body: z.string().min(1).max(50_000),
  coverUrl: z.string().url(),
});

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const limit = Number(params.get('limit') ?? 20);
  const offset = Number(params.get('offset') ?? 0);

  const posts = await listPosts(limit, offset);
  const items = [];
  for (const post of posts) {
    const commentCount = await countCommentsForPost(post.id);
    items.push({ id: post.id, slug: post.slug, title: post.title, commentCount });
  }
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser(req);
  if (!user || user.role === 'reader') {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }
  const parsed = createSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_body' }, { status: 422 });
  }
  const post = await insertPost({ ...parsed.data, authorId: user.id, published: false });
  return NextResponse.json(post, { status: 201 });
}
