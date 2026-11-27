/**
 * Creates (or re-verifies) the three demo test accounts through the real API
 * and then checks that each one can log in successfully.
 */
const API = process.env.API_URL || "http://localhost:5000";

const users = [
  { name: "Rakib", email: "rakib@studiospace.app", password: "Rakib123" },
  { name: "Sofuk", email: "sofuk@studiospace.app", password: "Sofuk123" },
  { name: "Mokib", email: "mokib@studiospace.app", password: "Mokib123" },
];

async function post(path, body) {
  const response = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, data };
}

let failed = 0;

for (const user of users) {
  const payload = {
    name: user.name,
    email: user.email,
    photoURL: "https://i.pravatar.cc/150?img=12",
    password: user.password,
  };

  const registered = await post("/api/auth/register", payload);
  const registerOk = [201, 409].includes(registered.status); // 409 = already exists
  console.log(
    `${registerOk ? "PASS" : "FAIL"} register ${user.email} — ${registered.status} ${registered.data.message || ""}`
  );

  const loggedIn = await post("/api/auth/login", {
    email: user.email,
    password: user.password,
  });
  const loginOk = loggedIn.status === 200 && loggedIn.data.user?.email === user.email;
  console.log(`${loginOk ? "PASS" : "FAIL"} login    ${user.email} — ${loggedIn.status}`);

  if (!registerOk || !loginOk) failed += 1;
}

console.log(`\n${users.length - failed}/${users.length} test users passed.`);
process.exit(failed ? 1 : 0);
