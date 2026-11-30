export type Role = 'reader' | 'author' | 'admin';

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  role: Role;
}

export interface Post {
  id: string;
  slug: string;
  title: string;
  body: string;
  authorId: string;
  coverUrl: string;
  published: boolean;
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  body: string;
  approved: boolean;
  createdAt: string;
}

const users: User[] = [
  { id: 'u1', email: 'ada@example-blog.test', passwordHash: 'scrypt:7c1e:3fa9', role: 'admin' },
  { id: 'u2', email: 'lin@example-blog.test', passwordHash: 'scrypt:91b2:aa04', role: 'author' },
];

const posts: Post[] = [
  {
    id: 'p1',
    slug: 'hello-world',
    title: 'Hello, world',
    body: 'First post.',
    authorId: 'u1',
    coverUrl: 'https://images.example-blog.test/covers/hello.jpg',
    published: true,
  },
];

const comments: Comment[] = [];
const sessions = new Map<string, string>();

export async function findUserByEmail(email: string): Promise<User | undefined> {
  return users.find((u) => u.email === email);
}

export async function findUserById(id: string): Promise<User | undefined> {
  return users.find((u) => u.id === id);
}

export async function createSession(userId: string): Promise<string> {
  const sid = crypto.randomUUID();
  sessions.set(sid, userId);
  return sid;
}

export async function destroySession(sid: string): Promise<void> {
  sessions.delete(sid);
}

export async function userIdForSession(sid: string): Promise<string | undefined> {
  return sessions.get(sid);
}

export async function listPosts(limit: number, offset: number): Promise<Post[]> {
  return posts.filter((p) => p.published).slice(offset, offset + limit);
}

export async function getPostBySlug(slug: string): Promise<Post | undefined> {
  return posts.find((p) => p.slug === slug && p.published);
}

export async function getPostById(id: string): Promise<Post | undefined> {
  return posts.find((p) => p.id === id);
}

export async function insertPost(input: Omit<Post, 'id'>): Promise<Post> {
  const post: Post = { id: `p${posts.length + 1}`, ...input };
  posts.push(post);
  return post;
}

export async function countCommentsForPost(postId: string): Promise<number> {
  return comments.filter((c) => c.postId === postId && c.approved).length;
}

export async function listComments(postId: string, limit: number): Promise<Comment[]> {
  return comments.filter((c) => c.postId === postId && c.approved).slice(0, limit);
}

export async function getComment(id: string): Promise<Comment | undefined> {
  return comments.find((c) => c.id === id);
}

export async function insertComment(input: Omit<Comment, 'id' | 'approved' | 'createdAt'>): Promise<Comment> {
  const comment: Comment = {
    id: `c${comments.length + 1}`,
    approved: false,
    createdAt: new Date().toISOString(),
    ...input,
  };
  comments.push(comment);
  return comment;
}

export async function removeComment(id: string): Promise<void> {
  const index = comments.findIndex((c) => c.id === id);
  if (index >= 0) comments.splice(index, 1);
}

export async function approveComment(id: string): Promise<void> {
  const target = comments.find((c) => c.id === id);
  if (target) target.approved = true;
}
