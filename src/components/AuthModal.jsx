import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { CloseIcon } from "./Icons";

function deriveNameFromEmail(emailAddress) {
  const prefix = String(emailAddress || "").split("@")[0].replace(/[^a-zA-Z0-9 _.-]/g, "").trim();
  return prefix.length >= 2 ? prefix.slice(0, 40) : "MovieNest User";
}

function AuthModal({ isOpen, onClose }) {
  const { login, register } = useAuth();
  const { showToast } = useToast();
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [canQuickRegister, setCanQuickRegister] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setError("");
      setCanQuickRegister(false);
    }
  }, [isOpen, mode]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setCanQuickRegister(false);
    setSubmitting(true);

    try {
      if (mode === "register") {
        const user = await register({
          name: name.trim() || deriveNameFromEmail(email),
          email: email.trim(),
          password,
        });
        showToast(`Welcome to MovieNest, ${user.name}!`, { type: "success" });
      } else {
        const user = await login({ email: email.trim(), password });
        showToast(`Signed in as ${user.name}`, { type: "success" });
      }
      setPassword("");
      onClose();
    } catch (err) {
      setError(err.message || "Authentication failed");
      if (mode === "login" && (err.code === "USER_NOT_FOUND" || err.status === 404)) {
        setCanQuickRegister(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickCreate = async () => {
    if (password.length < 6) {
      setMode("register");
      setError("Please enter a password of at least 6 characters to create your account.");
      setCanQuickRegister(false);
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      const user = await register({
        name: name.trim() || deriveNameFromEmail(email),
        email: email.trim(),
        password,
      });
      showToast(`Account created! Welcome, ${user.name}!`, { type: "success" });
      setPassword("");
      onClose();
    } catch (err) {
      setError(err.message || "Could not create account");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-modal-backdrop" onClick={onClose}>
      <div
        className="auth-modal-content"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="auth-modal-header">
          <div>
            <h2 id="auth-modal-title" className="auth-modal-title">
              {mode === "login" ? "Sign In to MovieNest" : "Create Account"}
            </h2>
            <p className="auth-modal-subtitle">
              Use any valid email to sync your watchlist & reviews in Neon PostgreSQL.
            </p>
          </div>
          <button
            type="button"
            className="auth-modal-close"
            onClick={onClose}
            aria-label="Close authentication modal"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${mode === "login" ? "active" : ""}`}
            onClick={() => setMode("login")}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`auth-tab ${mode === "register" ? "active" : ""}`}
            onClick={() => setMode("register")}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {mode === "register" && (
            <label className="auth-field">
              <span>Name</span>
              <input
                type="text"
                required
                minLength={2}
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
          )}

          <label className="auth-field">
            <span>Email</span>
            <input
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label className="auth-field">
            <span>Password</span>
            <input
              type="password"
              required
              minLength={6}
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {error && (
            <div className="auth-error">
              <div>{error}</div>
              {canQuickRegister && (
                <button
                  type="button"
                  className="btn-primary"
                  style={{ marginTop: 10, width: "100%", justifyContent: "center" }}
                  onClick={handleQuickCreate}
                  disabled={submitting}
                >
                  Create & Sign In with {email.trim() || "This Email"}
                </button>
              )}
            </div>
          )}

          <button
            type="submit"
            className="btn-primary auth-submit-btn"
            disabled={submitting}
          >
            {submitting
              ? "Please wait..."
              : mode === "login"
              ? "Sign In"
              : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default AuthModal;
