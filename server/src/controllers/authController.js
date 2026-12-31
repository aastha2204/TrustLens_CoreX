import bcrypt from "bcryptjs";
import { z } from "zod";
import { User } from "../models/User.js";
import { isDemoMode } from "../config/db.js";
import { DEMO_USER } from "../services/demoStore.js";
import {
  AUTH_COOKIE_NAME,
  signAuthToken,
  getAuthCookieOptions,
  clearAuthCookieOptions,
} from "../utils/jwt.js";

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(80, "Name must be 80 characters or fewer."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address.")
    .max(160, "Email address is too long."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password must be 128 characters or fewer."),
  organization: z.string().trim().max(100).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(80, "Name must be 80 characters or fewer.")
    .optional(),
  organization: z
    .string()
    .trim()
    .max(100, "Organization must be 100 characters or fewer.")
    .optional(),
  bio: z
    .string()
    .trim()
    .max(280, "Bio must be 280 characters or fewer.")
    .optional(),
  preferences: z
    .object({
      saveHistory: z.boolean().optional(),
      emailAlerts: z.boolean().optional(),
      showEvidenceBadges: z.boolean().optional(),
    })
    .optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required."),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters.")
    .max(128, "New password must be 128 characters or fewer."),
});

function formatZodError(error) {
  const fieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return {
    message: error.issues[0]?.message || "Please check the provided fields.",
    fieldErrors,
  };
}

export async function register(req, res, next) {
  if (isDemoMode()) {
    return res.status(503).json({
      ok: false,
      demoMode: true,
      error: "Account registration is disabled in Demo Mode. Explore the dashboard directly without signing up.",
    });
  }
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      const { message, fieldErrors } = formatZodError(parsed.error);
      return res.status(400).json({ ok: false, error: message, fieldErrors });
    }

    const { name, email, password, organization = "" } = parsed.data;

    const existing = await User.findOne({ email }).select("_id");
    if (existing) {
      return res.status(409).json({
        ok: false,
        error: "An account with this email already exists.",
        fieldErrors: { email: "This email is already registered." },
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      passwordHash,
      organization,
      lastLoginAt: new Date(),
    });

    const token = signAuthToken(user._id);
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

    return res.status(201).json({
      ok: true,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        ok: false,
        error: "An account with this email already exists.",
        fieldErrors: { email: "This email is already registered." },
      });
    }
    return next(err);
  }
}

export async function login(req, res, next) {
  if (isDemoMode()) {
    return res.status(503).json({
      ok: false,
      demoMode: true,
      error: "Sign-in is disabled in Demo Mode. Open the dashboard directly to explore TrustLens.",
    });
  }
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      const { message, fieldErrors } = formatZodError(parsed.error);
      return res.status(400).json({ ok: false, error: message, fieldErrors });
    }

    const { email, password } = parsed.data;
    const user = await User.findOne({ email }).select("+passwordHash");
    if (!user) {
      return res.status(401).json({
        ok: false,
        error: "Invalid email or password.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        ok: false,
        error: "Invalid email or password.",
      });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signAuthToken(user._id);
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

    return res.status(200).json({
      ok: true,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

export function logout(_req, res) {
  res.clearCookie(AUTH_COOKIE_NAME, clearAuthCookieOptions());
  return res.status(200).json({ ok: true, message: "Signed out successfully." });
}

export function getMe(req, res) {
  return res.status(200).json({
    ok: true,
    demoMode: Boolean(req.isDemoMode || isDemoMode()),
    user: req.user.toSafeJSON ? req.user.toSafeJSON() : DEMO_USER,
  });
}

export async function updateProfile(req, res, next) {
  if (isDemoMode()) {
    return res.status(200).json({
      ok: true,
      demoMode: true,
      user: DEMO_USER,
      message: "Demo Mode active — profile changes are not persisted without MongoDB.",
    });
  }
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      const { message, fieldErrors } = formatZodError(parsed.error);
      return res.status(400).json({ ok: false, error: message, fieldErrors });
    }

    const { name, organization, bio, preferences } = parsed.data;
    const user = req.user;

    if (name !== undefined) user.name = name;
    if (organization !== undefined) user.organization = organization;
    if (bio !== undefined) user.bio = bio;
    if (preferences) {
      user.preferences = {
        saveHistory:
          preferences.saveHistory !== undefined
            ? preferences.saveHistory
            : user.preferences?.saveHistory ?? true,
        emailAlerts:
          preferences.emailAlerts !== undefined
            ? preferences.emailAlerts
            : user.preferences?.emailAlerts ?? false,
        showEvidenceBadges:
          preferences.showEvidenceBadges !== undefined
            ? preferences.showEvidenceBadges
            : user.preferences?.showEvidenceBadges ?? true,
      };
    }

    await user.save();

    return res.status(200).json({
      ok: true,
      user: user.toSafeJSON(),
      message: "Profile updated.",
    });
  } catch (err) {
    return next(err);
  }
}

export async function changePassword(req, res, next) {
  if (isDemoMode()) {
    return res.status(503).json({
      ok: false,
      demoMode: true,
      error: "Password changes are unavailable in Demo Mode.",
    });
  }
  try {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      const { message, fieldErrors } = formatZodError(parsed.error);
      return res.status(400).json({ ok: false, error: message, fieldErrors });
    }

    const { currentPassword, newPassword } = parsed.data;
    const user = await User.findById(req.user._id).select("+passwordHash");
    if (!user) {
      return res.status(404).json({ ok: false, error: "Account not found." });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({
        ok: false,
        error: "Current password is incorrect.",
        fieldErrors: { currentPassword: "Incorrect current password." },
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        ok: false,
        error: "New password must be different from your current password.",
        fieldErrors: { newPassword: "Choose a different password." },
      });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();

    return res.status(200).json({
      ok: true,
      message: "Password updated successfully.",
    });
  } catch (err) {
    return next(err);
  }
}
