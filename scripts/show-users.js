import { connectDB, collections } from "../src/config/db.js";

async function showUsers() {
  try {
    await connectDB();
    const users = await collections
      .users()
      .find({}, { projection: { passwordHash: 0 } })
      .sort({ createdAt: -1 })
      .toArray();

    console.log("\n================ REGISTERED USERS ================\n");
    if (!users.length) {
      console.log("No registered users found.");
    } else {
      console.table(
        users.map((u, i) => ({
          "#": i + 1,
          Name: u.name,
          Email: u.email,
          Provider: u.provider || "credentials",
          "Created At": u.createdAt ? new Date(u.createdAt).toLocaleString() : "N/A",
        }))
      );
      console.log(`Total users: ${users.length}\n`);
    }
    process.exit(0);
  } catch (err) {
    console.error("Failed to fetch users:", err.message);
    process.exit(1);
  }
}

showUsers();
