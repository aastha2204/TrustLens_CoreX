import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  KeyRound,
  LogOut,
  Mail,
  User,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { AppShell } from "../components/layout/index.js";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  Textarea,
} from "../components/ui/index.js";

function PreferenceToggle({ id, title, description, checked, onChange }) {
  return (
    <label
      htmlFor={id}
      className="flex items-start justify-between gap-4 py-3 border-b border-border last:border-b-0 cursor-pointer"
    >
      <span className="space-y-0.5">
        <span className="block text-sm font-medium text-ink">{title}</span>
        <span className="block text-xs text-ink-muted leading-relaxed">
          {description}
        </span>
      </span>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-4 w-4 rounded border-border-strong accent-brand shrink-0 cursor-pointer"
      />
    </label>
  );
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ProfileSettingsPage() {
  const { user, updateProfile, changePassword, logout } = useAuth();
  const navigate = useNavigate();

  const [profileForm, setProfileForm] = useState({
    name: "",
    organization: "",
    bio: "",
    preferences: {
      saveHistory: true,
      emailAlerts: false,
      showEvidenceBadges: true,
    },
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState(null);
  const [profileFieldErrors, setProfileFieldErrors] = useState({});

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState(null);
  const [passwordFieldErrors, setPasswordFieldErrors] = useState({});

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || "",
        organization: user.organization || "",
        bio: user.bio || "",
        preferences: {
          saveHistory: user.preferences?.saveHistory ?? true,
          emailAlerts: user.preferences?.emailAlerts ?? false,
          showEvidenceBadges: user.preferences?.showEvidenceBadges ?? true,
        },
      });
    }
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileFeedback(null);
    setProfileFieldErrors({});
    try {
      const res = await updateProfile({
        name: profileForm.name.trim(),
        organization: profileForm.organization.trim(),
        bio: profileForm.bio.trim(),
        preferences: profileForm.preferences,
      });
      setProfileFeedback({
        type: "success",
        text: res.message || "Profile saved to MongoDB.",
      });
    } catch (err) {
      setProfileFeedback({
        type: "error",
        text: err.message || "Could not update profile.",
      });
      if (err.fieldErrors) setProfileFieldErrors(err.fieldErrors);
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordFeedback(null);
    setPasswordFieldErrors({});

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordFieldErrors({ confirmPassword: "Passwords do not match." });
      return;
    }

    setPasswordSaving(true);
    try {
      const res = await changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordFeedback({
        type: "success",
        text: res.message || "Password updated.",
      });
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      setPasswordFeedback({
        type: "error",
        text: err.message || "Could not update password.",
      });
      if (err.fieldErrors) setPasswordFieldErrors(err.fieldErrors);
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <AppShell
      title="Profile & Settings"
      subtitle="Manage your account details, investigation preferences, and session security"
      user={user}
      onLogout={handleLogout}
    >
      <div className="space-y-6 max-w-4xl">
        {/* Account Overview */}
        <Card padding="md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-ink text-lg font-semibold text-white uppercase">
                {(user?.name || user?.email || "U").slice(0, 1)}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-base font-semibold text-ink">
                    {user?.name}
                  </h2>
                  <Badge variant="brand" size="xs" dot mono>
                    Active Session
                  </Badge>
                </div>
                <p className="truncate text-xs text-ink-muted">{user?.email}</p>
              </div>
            </div>

            <div className="flex flex-col sm:items-end gap-1 font-mono text-[11px] text-ink-subtle shrink-0">
              <span>Joined: {formatDate(user?.createdAt)}</span>
              <span>Last login: {formatDate(user?.lastLoginAt)}</span>
            </div>
          </div>
        </Card>

        {/* Profile & Preferences Form */}
        <form onSubmit={handleSaveProfile}>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Profile Details</CardTitle>
                <CardDescription>
                  Changes persist directly to your account in MongoDB.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              {profileFeedback && (
                <div
                  role={profileFeedback.type === "error" ? "alert" : "status"}
                  className={
                    profileFeedback.type === "error"
                      ? "flex items-center gap-2 rounded-xl border border-risk-high-border bg-risk-high-bg px-3.5 py-2.5 text-xs text-risk-high"
                      : "flex items-center gap-2 rounded-xl border border-risk-low-border bg-risk-low-bg px-3.5 py-2.5 text-xs text-risk-low"
                  }
                >
                  {profileFeedback.type === "error" ? (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  )}
                  <span>{profileFeedback.text}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full name"
                  value={profileForm.name}
                  onChange={(e) =>
                    setProfileForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  error={profileFieldErrors.name}
                  leftIcon={<User className="h-4 w-4" />}
                  required
                />
                <Input
                  label="Email address"
                  value={user?.email || ""}
                  disabled
                  leftIcon={<Mail className="h-4 w-4" />}
                  hint="Email changes are disabled during the hackathon build."
                />
              </div>

              <Input
                label="Organization or team"
                value={profileForm.organization}
                onChange={(e) =>
                  setProfileForm((prev) => ({ ...prev, organization: e.target.value }))
                }
                error={profileFieldErrors.organization}
                placeholder="Independent / Campus / Security Team"
                leftIcon={<Building2 className="h-4 w-4" />}
                optional
              />

              <Textarea
                label="Short bio"
                rows={3}
                value={profileForm.bio}
                onChange={(e) =>
                  setProfileForm((prev) => ({ ...prev, bio: e.target.value }))
                }
                error={profileFieldErrors.bio}
                placeholder="Optional note about your role or verification focus..."
                optional
              />

              <div className="pt-2 border-t border-border">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-subtle mb-1">
                  Investigation Preferences
                </p>
                <PreferenceToggle
                  id="pref-save-history"
                  title="Save investigation history"
                  description="Keep completed investigations searchable inside your dashboard history."
                  checked={profileForm.preferences.saveHistory}
                  onChange={(val) =>
                    setProfileForm((prev) => ({
                      ...prev,
                      preferences: { ...prev.preferences, saveHistory: val },
                    }))
                  }
                />
                <PreferenceToggle
                  id="pref-evidence-badges"
                  title="Show source-attribution badges"
                  description="Always display Observed, External Evidence, and AI Inference tags on findings."
                  checked={profileForm.preferences.showEvidenceBadges}
                  onChange={(val) =>
                    setProfileForm((prev) => ({
                      ...prev,
                      preferences: { ...prev.preferences, showEvidenceBadges: val },
                    }))
                  }
                />
                <PreferenceToggle
                  id="pref-email-alerts"
                  title="Safety digest alerts"
                  description="Preference flag stored for future scam-alert notifications (email delivery not active yet)."
                  checked={profileForm.preferences.emailAlerts}
                  onChange={(val) =>
                    setProfileForm((prev) => ({
                      ...prev,
                      preferences: { ...prev.preferences, emailAlerts: val },
                    }))
                  }
                />
              </div>
            </CardContent>
            <CardFooter>
              <span className="text-xs text-ink-muted">
                All fields validated server-side with Zod.
              </span>
              <Button type="submit" variant="primary" size="sm" loading={profileSaving}>
                Save changes
              </Button>
            </CardFooter>
          </Card>
        </form>

        {/* Change Password Form */}
        <form onSubmit={handleChangePassword}>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Password &amp; Security</CardTitle>
                <CardDescription>
                  Update your password. Authentication uses secure httpOnly JWT cookies.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {passwordFeedback && (
                <div
                  role={passwordFeedback.type === "error" ? "alert" : "status"}
                  className={
                    passwordFeedback.type === "error"
                      ? "flex items-center gap-2 rounded-xl border border-risk-high-border bg-risk-high-bg px-3.5 py-2.5 text-xs text-risk-high"
                      : "flex items-center gap-2 rounded-xl border border-risk-low-border bg-risk-low-bg px-3.5 py-2.5 text-xs text-risk-low"
                  }
                >
                  {passwordFeedback.type === "error" ? (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  )}
                  <span>{passwordFeedback.text}</span>
                </div>
              )}

              <Input
                label="Current password"
                type="password"
                autoComplete="current-password"
                value={passwordForm.currentPassword}
                onChange={(e) =>
                  setPasswordForm((prev) => ({
                    ...prev,
                    currentPassword: e.target.value,
                  }))
                }
                error={passwordFieldErrors.currentPassword}
                leftIcon={<KeyRound className="h-4 w-4" />}
                required
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="New password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Min. 8 characters"
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm((prev) => ({
                      ...prev,
                      newPassword: e.target.value,
                    }))
                  }
                  error={passwordFieldErrors.newPassword}
                  required
                />
                <Input
                  label="Confirm new password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Repeat new password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm((prev) => ({
                      ...prev,
                      confirmPassword: e.target.value,
                    }))
                  }
                  error={passwordFieldErrors.confirmPassword}
                  required
                />
              </div>
            </CardContent>
            <CardFooter>
              <Button
                type="button"
                variant="danger-soft"
                size="sm"
                leftIcon={<LogOut className="h-3.5 w-3.5" />}
                onClick={handleLogout}
              >
                Sign out
              </Button>
              <Button type="submit" variant="ink" size="sm" loading={passwordSaving}>
                Update password
              </Button>
            </CardFooter>
          </Card>
        </form>
      </div>
    </AppShell>
  );
}
