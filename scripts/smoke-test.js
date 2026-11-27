/**
 * Lightweight API smoke test. Start the server first, then run `npm run test:api`.
 * It checks public routes, validation, and that mutations are protected by the
 * HTTPOnly cookie (Challenge 1).
 */
const base = process.env.API_URL || "http://localhost:5000";
const results = [];

async function check(name, condition, detail = "") {
  results.push({ name, ok: Boolean(condition), detail });
  console.log(`${condition ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

async function request(path, options = {}) {
  const response = await fetch(`${base}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const body = await response.json().catch(() => ({}));
  return { status: response.status, body };
}

async function main() {
  const health = await request("/api/health");
  check("health endpoint", health.status === 200 && health.body.status === "ok");

  const studios = await request("/api/studios?featured=true");
  check("featured studios limit(6)", studios.status === 200 && studios.body.studios?.length <= 6);

  const unauthCreate = await request("/api/studios", {
    method: "POST",
    body: JSON.stringify({ title: "Unauthorized" }),
  });
  check("unauthorized studio creation rejected", unauthCreate.status === 401, `status ${unauthCreate.status}`);

  const unauthBook = await request("/api/bookings", {
    method: "POST",
    body: JSON.stringify({ studioId: "x" }),
  });
  check("unauthorized booking rejected", unauthBook.status === 401, `status ${unauthBook.status}`);

  const weakPassword = await request("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name: "Test", email: "weak@test.com", photoURL: "", password: "abc" }),
  });
  check("weak password rejected", weakPassword.status === 400, `status ${weakPassword.status}`);

  const failed = results.filter((item) => !item.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
  process.exit(failed.length ? 1 : 0);
}

main().catch((error) => {
  console.error("Smoke test could not reach the API:", error.message);
  process.exit(1);
});
