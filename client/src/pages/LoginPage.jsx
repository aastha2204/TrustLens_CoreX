import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, Lock, Mail } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { AuthLayout } from "../components/auth/AuthLayout.jsx";
import { Button, Input } from "../components/ui/index.js";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setSubmitting(true);

    try {
      await login({ email: email.trim(), password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || "Could not sign in.");
      if (err.fieldErrors) setFieldErrors(err.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="TrustLens Workspace"
      title="Investigate before you"
      accentWord="trust."
      subtitle="Sign in to access your private investigations, evidence trails, and saved Trust Receipts."
      footer={
        <>
          New to TrustLens?{" "}
          <Link
            to="/register"
            className="font-semibold text-brand-strong hover:text-brand underline underline-offset-4"
          >
            Create an account
          </Link>
        </>
      }
    >
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h2 className="text-xl font-semibold tracking-tight text-ink">
            Sign in to your account
          </h2>
          <p className="text-sm text-ink-muted">
            Enter your email and password to continue.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-risk-high-border bg-risk-high-bg px-3.5 py-3 text-xs text-risk-high"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Input
            label="Email address"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email}
            leftIcon={<Mail className="h-4 w-4" />}
            required
          />

          <Input
            label="Password"
            type="password"
            name="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
            leftIcon={<Lock className="h-4 w-4" />}
            required
          />

          <Button
            type="submit"
            variant="ink"
            size="lg"
            loading={submitting}
            rightIcon={<ArrowRight className="h-4 w-4" />}
            className="w-full mt-2"
          >
            Sign in
          </Button>
        </form>

        <p className="text-[11px] text-ink-subtle leading-relaxed border-t border-border pt-4">
          Sessions are stored in an <span className="font-mono">httpOnly</span> cookie
          and never exposed to browser scripts.
        </p>
      </div>
    </AuthLayout>
  );
}
