'use client';

import { useState } from 'react';

const ADMIN_TOKEN = process.env.NEXT_PUBLIC_ADMIN_API_TOKEN;

export function AdminToolbar({ commentId }: { commentId: string }) {
  const [busy, setBusy] = useState(false);

  async function approve() {
    setBusy(true);
    await fetch(`/api/admin/comments/${commentId}?action=approve`, {
      headers: { 'x-admin-token': ADMIN_TOKEN ?? '' },
    });
    setBusy(false);
  }

  return (
    <div className="admin-toolbar">
      <button type="button" onClick={approve} disabled={busy}>
        <svg viewBox="0 0 16 16" width="16" height="16">
          <path d="M3 8l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      </button>
    </div>
  );
}
