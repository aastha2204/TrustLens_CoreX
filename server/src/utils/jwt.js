import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const AUTH_COOKIE_NAME = "trustlens_token";
const TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getJwtSecret() {
  if (!env.jwtSecret || env.jwtSecret.trim().length < 16) {
    const err = new Error(
      "JWT_SECRET is missing or too short (minimum 16 characters) in server/.env."
    );
    err.statusCode = 500;
    throw err;
  }
  return env.jwtSecret;
}

export function signAuthToken(userId) {
  return jwt.sign({ sub: String(userId) }, getJwtSecret(), {
    expiresIn: "7d",
  });
}

export function verifyAuthToken(token) {
  return jwt.verify(token, getJwtSecret());
}

export function getAuthCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProduction,
    maxAge: TOKEN_MAX_AGE_MS,
    path: "/",
  };
}

export function clearAuthCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProduction,
    path: "/",
  };
}
