'use client';

import { useState } from 'react';

export function CommentForm({ postId }: { postId: string }) {
  const [body, setBody] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setStatus('sending');
    const res = await fetch('/api/comments', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ postId, body }),
    });
    setStatus(res.ok ? 'sent' : 'error');
    if (res.ok) setBody('');
  }

  return (
    <form onSubmit={submit} className="comment-form">
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Write a comment"
        rows={4}
      />
      <button type="submit" disabled={status === 'sending'}>
        Post comment
      </button>
      {status === 'sent' && <p role="status">Thanks, your comment is awaiting moderation.</p>}
      {status === 'error' && <p role="alert">Could not post your comment. Try again.</p>}
    </form>
  );
}
