import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";

export default function LoginPage() {
  const { user, token, login, register, sessionMessage, clearSessionMessage } =
    useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const fromLocation = location.state?.from;
  const redirectTo =
    fromLocation && fromLocation.pathname && fromLocation.pathname !== "/login"
      ? `${fromLocation.pathname}${fromLocation.search || ""}${fromLocation.hash || ""}`
      : "/";

  if (token && user) {
    return <Navigate to={redirectTo} replace />;
  }

  function handleModeChange(nextMode) {
    setMode(nextMode);
    setError("");
    if (sessionMessage) {
      clearSessionMessage();
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(email, password);
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-container">
      <div className="panel auth-card">
        <h1>Reading List</h1>
        <p className="muted">
          {mode === "login"
            ? "Sign in to view and manage your books."
            : "Create a new account to start your reading list."}
        </p>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            className={`auth-tab ${mode === "login" ? "active" : ""}`}
            disabled={submitting}
            onClick={() => handleModeChange("login")}
          >
            Login
          </button>
          <button
            type="button"
            className={`auth-tab ${mode === "register" ? "active" : ""}`}
            disabled={submitting}
            onClick={() => handleModeChange("register")}
          >
            Register
          </button>
        </div>

        {sessionMessage && (
          <div className="info-banner" role="status">
            {sessionMessage}
          </div>
        )}

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              placeholder="zeynep@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
              autoComplete="email"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              placeholder={
                mode === "register"
                  ? "At least 8 characters"
                  : "Enter your password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
              autoComplete={
                mode === "register" ? "new-password" : "current-password"
              }
              required
            />
          </label>

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting
              ? mode === "login"
                ? "Signing in..."
                : "Creating account..."
              : mode === "login"
                ? "Sign In"
                : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
}
