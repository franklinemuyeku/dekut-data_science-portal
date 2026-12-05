import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../supabase";

export default function ResetPassword({ session }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setStatus(null);
    if (password.length < 8) {
      return setStatus({ type: "error", text: "Password must be at least 8 characters." });
    }
    if (password !== confirmPassword) {
      return setStatus({ type: "error", text: "Passwords do not match." });
    }

    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);

    if (error) {
      setStatus({ type: "error", text: error.message });
    } else {
      setStatus({ type: "success", text: "Password updated. Redirecting to dashboard…" });
      setTimeout(() => navigate("/dashboard", { replace: true }), 1200);
    }
  }

  return (
    <main className="auth-wrap">
      <section className="auth-card">
        <div className="logo-mark">DS</div>
        <p className="eyebrow">DATA SCIENCE STUDENT PORTAL</p>
        <h1>Set a new password</h1>
        {!session ? (
          <>
            <p className="muted">
              Open the password reset link sent to your <code>@students.dkut.ac.ke</code> email to continue.
            </p>
            <p className="muted center">
              <Link to="/login">Back to sign in</Link>
            </p>
          </>
        ) : (
          <form onSubmit={submit}>
            <label>New password (at least 8 characters)</label>
            <input
              type="password"
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter new password"
            />
            <label>Confirm new password</label>
            <input
              type="password"
              minLength={8}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
            />
            <button className="button full" disabled={busy}>
              {busy ? "Updating…" : "Update password"}
            </button>
            {status && <p className={status.type}>{status.text}</p>}
          </form>
        )}
      </section>
    </main>
  );
}
