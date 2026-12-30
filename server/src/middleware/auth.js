import { User } from "../models/User.js";
import { AUTH_COOKIE_NAME, verifyAuthToken } from "../utils/jwt.js";

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) {
      return res.status(401).json({
        ok: false,
        error: "Authentication required. Please sign in.",
      });
    }

    let payload;
    try {
      payload = verifyAuthToken(token);
    } catch (err) {
      if (err.statusCode === 500) {
        return next(err);
      }
      return res.status(401).json({
        ok: false,
        error: "Your session has expired or is invalid. Please sign in again.",
      });
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      return res.status(401).json({
        ok: false,
        error: "Account no longer exists. Please sign in again.",
      });
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}
