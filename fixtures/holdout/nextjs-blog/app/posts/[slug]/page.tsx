import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CommentForm } from '@/components/CommentForm';
import { SafeHtml } from '@/components/SafeHtml';
import { getPostBySlug, listComments } from '@/lib/db';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const post = await getPostBySlug(params.slug);
  return post ? { title: post.title, description: post.body.slice(0, 140) } : {};
}

export default async function PostPage({ params }: { params: { slug: string } }) {
  const post = await getPostBySlug(params.slug);
  if (!post) notFound();
  const comments = await listComments(post.id, 50);

  return (
    <article>
      <img src={post.coverUrl} alt="" className="cover" />
      <h1>{post.title}</h1>
      <SafeHtml html={post.body} />
      <section aria-labelledby="comments-heading">
        <h2 id="comments-heading">Comments</h2>
        {comments.map((comment) => (
          <div key={comment.id} className="comment">
            <div dangerouslySetInnerHTML={{ __html: comment.body }} />
          </div>
        ))}
        <CommentForm postId={post.id} />
      </section>
    </article>
  );
}
