import { FormEvent, ReactNode, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AdminAppointment, ApiError, cancelAppointment, listAppointments, login } from './api';

const PAGE_SIZE = 25;

function IconButton(props: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" aria-label={props.label} title={props.label} onClick={props.onClick} disabled={props.disabled}>
      <span aria-hidden="true">{props.children}</span>
    </button>
  );
}

function LoginForm({ onDone }: { onDone: () => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      await login(String(form.get('email')), String(form.get('password')));
      onDone();
    } catch (cause) {
      setError(
        cause instanceof ApiError && (cause.status === 401 || cause.status === 403)
          ? 'These credentials do not grant admin access.'
          : 'Sign-in failed. Check your connection and try again.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <h1>Clinic admin</h1>
      <label>
        Email
        <input name="email" type="email" autoComplete="username" required />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={busy}>
        {busy ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}

function Appointments({ onExpired }: { onExpired: () => void }) {
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<AdminAppointment[] | null>(null);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState<string | null>(null);

  const fail = useCallback(
    (cause: unknown, message: string) => {
      if (cause instanceof ApiError && cause.status === 401) onExpired();
      else setError(message);
    },
    [onExpired],
  );

  const load = useCallback(async () => {
    setError('');
    setRows(null);
    try {
      setRows(await listAppointments(page, PAGE_SIZE));
    } catch (cause) {
      fail(cause, 'Could not load appointments.');
    }
  }, [page, fail]);

  useEffect(() => {
    void load();
  }, [load]);

  async function cancel(row: AdminAppointment) {
    if (!window.confirm(`Cancel the appointment for ${row.patientName}?`)) return;
    setCancelling(row.id);
    try {
      await cancelAppointment(row.id);
      await load();
    } catch (cause) {
      fail(cause, 'Could not cancel the appointment.');
    } finally {
      setCancelling(null);
    }
  }

  return (
    <main>
      <h1>Appointments</h1>
      <IconButton label="Refresh appointments" onClick={() => void load()}>
        ↻
      </IconButton>
      {error && (
        <p role="alert">
          {error} <button type="button" onClick={() => void load()}>Retry</button>
        </p>
      )}
      {!rows && !error && <p role="status">Loading appointments…</p>}
      {rows?.length === 0 && <p>No appointments on this page.</p>}
      {rows && rows.length > 0 && (
        <table>
          <thead>
            <tr>
              <th scope="col">When</th>
              <th scope="col">Patient</th>
              <th scope="col">Practitioner</th>
              <th scope="col">Status</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{new Date(row.startsAt).toLocaleString()}</td>
                <td>{row.patientName}</td>
                <td>{row.practitionerName}</td>
                <td>{row.status.replace('_', ' ')}</td>
                <td>
                  {row.status !== 'cancelled' && (
                    <button type="button" className="row-action" onClick={() => void cancel(row)} disabled={cancelling !== null}>
                      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                        <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2" />
                      </svg>
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <nav aria-label="Pagination">
        <button type="button" onClick={() => setPage(page - 1)} disabled={page === 1}>
          Previous
        </button>
        <span>Page {page}</span>
        <button type="button" onClick={() => setPage(page + 1)} disabled={!rows || rows.length < PAGE_SIZE}>
          Next
        </button>
      </nav>
    </main>
  );
}

function App() {
  const [signedIn, setSignedIn] = useState(false);
  const expire = useCallback(() => setSignedIn(false), []);
  return signedIn ? <Appointments onExpired={expire} /> : <LoginForm onDone={() => setSignedIn(true)} />;
}

createRoot(document.getElementById('root')!).render(<App />);
