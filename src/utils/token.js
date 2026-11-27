import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

export const COOKIE_NAME = "ss_token";
const SECRET = process.env.JWT_SECRET;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

if (!SECRET) {
  throw new Error("JWT_SECRET is missing. Copy .env.example to .env and fill it in.");
}

export function signToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      name: user.name,
      photoURL: user.photoURL || "",
    },
    SECRET,
    { expiresIn: "7d" }
  );
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, SECRET);
  } catch {
    return null;
  }
}

export function cookieOptions() {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    maxAge: SEVEN_DAYS_MS,
    path: "/",
  };
}

export function setAuthCookie(res, user) {
  res.cookie(COOKIE_NAME, signToken(user), cookieOptions());
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, { path: "/" });
}
