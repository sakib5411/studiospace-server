import { Router } from "express";
import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import { collections } from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler, ApiError, publicUser, validatePassword } from "../utils/errors.js";
import { clearAuthCookie, setAuthCookie } from "../utils/token.js";

const router = Router();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** POST /api/auth/register */
router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const { name, email, photoURL, password } = req.body || {};

    if (!name?.trim()) throw new ApiError(400, "Name is required.");
    if (!emailRegex.test(email || "")) throw new ApiError(400, "A valid email is required.");
    if (typeof photoURL !== "string") throw new ApiError(400, "Photo URL is required.");

    const passwordErrors = validatePassword(password);
    if (passwordErrors.length) throw new ApiError(400, passwordErrors.join(" "));

    const users = collections.users();
    const normalizedEmail = email.trim().toLowerCase();
    if (await users.findOne({ email: normalizedEmail })) {
      throw new ApiError(409, "An account with this email already exists.");
    }

    const doc = {
      name: name.trim(),
      email: normalizedEmail,
      photoURL: photoURL.trim(),
      passwordHash: await bcrypt.hash(password, 10),
      provider: "credentials",
      createdAt: new Date(),
    };

    const result = await users.insertOne(doc);
    const user = { ...doc, _id: result.insertedId };

    setAuthCookie(res, user);
    res.status(201).json({ message: "Registration successful.", user: publicUser(user) });
  })
);

/** POST /api/auth/login */
router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};
    if (!emailRegex.test(email || "")) throw new ApiError(400, "A valid email is required.");
    if (!password) throw new ApiError(400, "Password is required.");

    const user = await collections.users().findOne({ email: email.trim().toLowerCase() });
    if (!user || !user.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new ApiError(401, "Invalid email or password.");
    }

    setAuthCookie(res, user);
    res.json({ message: "Login successful.", user: publicUser(user) });
  })
);

/**
 * POST /api/auth/google
 * Client sends the Google ID token from Google Identity Services.
 */
router.post(
  "/google",
  asyncHandler(async (req, res) => {
    const { idToken } = req.body || {};
    if (!idToken) throw new ApiError(400, "Google ID token is missing.");

    if (!process.env.GOOGLE_CLIENT_ID) {
      throw new ApiError(503, "Google login is not configured on this server.");
    }

    let ticket;
    try {
      ticket = await googleClient.verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
    } catch {
      throw new ApiError(401, "Google authentication failed. Please try again.");
    }

    const profile = ticket.getPayload();
    const email = profile?.email?.toLowerCase();
    if (!email || !profile.email_verified) {
      throw new ApiError(401, "This Google account is not verified.");
    }

    const users = collections.users();
    let user = await users.findOne({ email });

    if (!user) {
      const doc = {
        name: profile.name || email.split("@")[0],
        email,
        photoURL: profile.picture || "",
        passwordHash: null,
        provider: "google",
        createdAt: new Date(),
      };
      const result = await users.insertOne(doc);
      user = { ...doc, _id: result.insertedId };
    }

    setAuthCookie(res, user);
    res.json({ message: "Google login successful.", user: publicUser(user) });
  })
);

/** GET /api/auth/me - used by the client to restore sessions after reload. */
router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: publicUser(req.user) });
  })
);

/** PATCH /api/auth/me - update the signed-in user's profile. */
router.patch(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { name, photoURL } = req.body || {};
    const updates = {};
    if (typeof name === "string" && name.trim()) updates.name = name.trim();
    if (typeof photoURL === "string" && photoURL.trim()) updates.photoURL = photoURL.trim();

    if (!Object.keys(updates).length) {
      throw new ApiError(400, "Provide a name or photo URL to update.");
    }

    const users = collections.users();
    await users.updateOne({ email: req.user.email }, { $set: updates });
    const user = await users.findOne({ email: req.user.email });

    setAuthCookie(res, user);
    res.json({ message: "Profile updated.", user: publicUser(user) });
  })
);

/** POST /api/auth/logout */
router.post("/logout", (_req, res) => {
  clearAuthCookie(res);
  res.json({ message: "Logged out." });
});

export default router;
