import { signIn, signUp, resetPassword } from "./actions";

const messages: Record<string, string> = {
  invalid: "Check the form fields and try again.",
  credentials: "Sign-in details were not accepted.",
  signup: "Account creation could not be completed.",
  configuration: "Authentication is not configured in this environment.",
  callback: "The sign-in link is invalid or has expired.",
};

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; status?: string }>;
}) {
  const params = await searchParams;
  const status = params.status === "verify"
    ? "Check your email to verify your account."
    : params.status === "reset"
      ? "If an account exists for that email, a reset link has been sent."
      : null;

  return (
    <section className="panel auth-panel">
      <h1>Sign in</h1>
      {params.error && <p role="alert">{messages[params.error] ?? "Authentication failed."}</p>}
      {status && <p role="status">{status}</p>}
      <form action={signIn} className="auth-form">
        <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required minLength={8} maxLength={128} /></label>
        <button className="button dark" type="submit">Sign in</button>
      </form>

      <h2>Create account</h2>
      <form action={signUp} className="auth-form">
        <label>Display name<input name="displayName" autoComplete="name" required minLength={2} maxLength={60} /></label>
        <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
        <label>Password<input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} /></label>
        <button className="button" type="submit">Create account</button>
      </form>

      <h2>Reset password</h2>
      <form action={resetPassword} className="auth-form">
        <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
        <button className="button" type="submit">Send reset link</button>
      </form>
    </section>
  );
}
