export default function LoginPage({ searchParams }: { searchParams: { next?: string } }) {
  return (
    <form method="post" action="/api/auth/login" className="login-form">
      <h1>Sign in</h1>
      <input type="hidden" name="next" value={searchParams.next ?? '/'} />
      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" autoComplete="username" required />
      <label htmlFor="password">Password</label>
      <input id="password" name="password" type="password" autoComplete="current-password" required />
      <button type="submit">Sign in</button>
    </form>
  );
}
