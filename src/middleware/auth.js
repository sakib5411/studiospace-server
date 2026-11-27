import { COOKIE_NAME, verifyToken } from "../utils/token.js";
import { ApiError } from "../utils/errors.js";

/**
 * Challenge 1: protect mutations with a JWT stored in an HTTPOnly cookie.
 * Unauthorized requests are rejected with 401.
 */
export function requireAuth(req, _res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  const payload = token ? verifyToken(token) : null;

  if (!payload) {
    return next(new ApiError(401, "You must be logged in to perform this action."));
  }

  req.user = payload;
  next();
}

export function optionalAuth(req, _res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  const payload = token ? verifyToken(token) : null;
  req.user = payload || null;
  next();
}
