import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import { connectDB, collections } from "./config/db.js";
import { ApiError } from "./utils/errors.js";
import authRoutes from "./routes/auth.routes.js";
import studioRoutes from "./routes/studios.routes.js";
import bookingRoutes from "./routes/bookings.routes.js";
import wishlistRoutes from "./routes/wishlist.routes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.set("trust proxy", 1);
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "same-origin");
  next();
});
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

/** Simple browser-friendly API explorer at http://localhost:5000 */
app.get("/", (_req, res) => {
  res.type("html").send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>StudioSpace API</title><style>
body{font-family:system-ui,sans-serif;max-width:720px;margin:48px auto;padding:0 20px;color:#0f172a;line-height:1.6}
h1{color:#ea580c}a{color:#c2410c}li{margin:.5rem 0}code{background:#f1f5f9;padding:2px 6px;border-radius:6px}
.box{background:#fff7ed;border:1px solid #fed7aa;padding:16px;border-radius:12px;margin-top:24px}
</style></head><body>
<h1>StudioSpace API</h1>
<p>The server is running. Open these links in your browser to inspect the JSON responses.</p>
<ul>
<li><a href="/api/health">GET /api/health</a> — server status</li>
<li><a href="/api/users">GET /api/users</a> — all registered users (Name, Email, etc.)</li>
<li><a href="/api/studios?featured=true">GET /api/studios?featured=true</a> — 6 featured studios</li>
<li><a href="/api/studios">GET /api/studios</a> — all studios (supports ?category=Photo+Studio&amp;q=...)</li>
</ul>
<div class="box"><strong>Protected routes</strong><p>Routes like <code>/api/studios/owner/me</code>, <code>/api/bookings/me</code> and all POST/PUT/DELETE endpoints need the HTTPOnly JWT cookie. Log in through the client app at <code>http://localhost:3000/login</code> first, then call them from the browser console with <code>fetch(url, { credentials: 'include' })</code>.</p></div>
</body></html>`);
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "studiospace-server" });
});

app.get("/api/users", async (_req, res) => {
  try {
    const users = await collections
      .users()
      .find({}, { projection: { passwordHash: 0 } })
      .sort({ createdAt: -1 })
      .toArray();
    res.json({ total: users.length, users });
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to fetch users." });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/studios", studioRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/wishlist", wishlistRoutes);

app.use((_req, _res, next) => next(new ApiError(404, "API route not found.")));

app.use((err, _req, res, _next) => {
  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) console.error(err);
  res.status(statusCode).json({ message: err.message || "Something went wrong." });
});

connectDB()
  .then(() => {
    app.listen(PORT, () => console.log(`StudioSpace API running on http://localhost:${PORT}`));
  })
  .catch((error) => {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  });
