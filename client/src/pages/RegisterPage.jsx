import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, Building2, Lock, Mail, User } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { AuthLayout } from "../components/auth/AuthLayout.jsx";
import { Button, Input } from "../components/ui/index.js";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    organization: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const updateField = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    if (form.password !== form.confirmPassword) {
      setFieldErrors({ confirmPassword: "Passwords do not match." });
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        organization: form.organization.trim(),
      });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Could not create account.");
      if (err.fieldErrors) setFieldErrors(err.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Create Account"
      title="Build a clearer record of"
      accentWord="digital trust."
      subtitle="Create a free TrustLens account to track suspicious links, messages, claims, and save verifiable Trust Receipts."
      footer={
        <>
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-brand-strong hover:text-brand underline underline-offset-4"
          >
            Sign in
          </Link>
        </>
      }
    >
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h2 className="text-xl font-semibold tracking-tight text-ink">
            Create your account
          </h2>
          <p className="text-sm text-ink-muted">
            Your data stays scoped to your private workspace.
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
            label="Full name"
            name="name"
            autoComplete="name"
            placeholder="Alex Rivera"
            value={form.name}
            onChange={updateField("name")}
            error={fieldErrors.name}
            leftIcon={<User className="h-4 w-4" />}
            required
          />

          <Input
            label="Email address"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={updateField("email")}
            error={fieldErrors.email}
            leftIcon={<Mail className="h-4 w-4" />}
            required
          />

          <Input
            label="Team or organization"
            name="organization"
            placeholder="Independent / Campus / Team"
            value={form.organization}
            onChange={updateField("organization")}
            error={fieldErrors.organization}
            leftIcon={<Building2 className="h-4 w-4" />}
            optional
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="Password"
              type="password"
              name="password"
              autoComplete="new-password"
              placeholder="Min. 8 characters"
              value={form.password}
              onChange={updateField("password")}
              error={fieldErrors.password}
              leftIcon={<Lock className="h-4 w-4" />}
              required
            />

            <Input
              label="Confirm password"
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Repeat password"
              value={form.confirmPassword}
              onChange={updateField("confirmPassword")}
              error={fieldErrors.confirmPassword}
              leftIcon={<Lock className="h-4 w-4" />}
              required
            />
          </div>

          <Button
            type="submit"
            variant="ink"
            size="lg"
            loading={submitting}
            rightIcon={<ArrowRight className="h-4 w-4" />}
            className="w-full mt-2"
          >
            Create account
          </Button>
        </form>

        <p className="text-[11px] text-ink-subtle leading-relaxed border-t border-border pt-4">
          Passwords are hashed with <span className="font-mono">bcrypt</span> before
          storage. No third-party tracking or ads.
        </p>
      </div>
    </AuthLayout>
  );
}
