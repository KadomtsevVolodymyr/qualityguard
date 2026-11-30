import Link from 'next/link';
import { listPosts } from '@/lib/db';

export default async function HomePage() {
  const posts = await listPosts(20, 0);
  return (
    <section>
      <h1>Latest posts</h1>
      <ul>
        {posts.map((post) => (
          <li key={post.id}>
            <Link href={`/posts/${post.slug}`}>{post.title}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
