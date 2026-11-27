import { MongoClient } from "mongodb";
import dns from "node:dns";
import dotenv from "dotenv";

dotenv.config();

/**
 * Some networks refuse SRV lookups on their default DNS server. Atlas uses
 * mongodb+srv, so allow overriding the resolvers for this process.
 */
if (process.env.DNS_SERVERS) {
  dns.setServers(process.env.DNS_SERVERS.split(",").map((server) => server.trim()).filter(Boolean));
}

const uri = process.env.MONGODB_URI;
const dbName = process.env.DB_NAME || "studiospace";

if (!uri) {
  throw new Error("MONGODB_URI is missing. Copy .env.example to .env and fill it in.");
}

const client = new MongoClient(uri);

let db;

export async function connectDB() {
  if (db) return db;
  await client.connect();
  db = client.db(dbName);
  console.log(`MongoDB connected: ${dbName}`);

  // Helpful indexes for the queries this app performs.
  await db.collection("studios").createIndex({ ownerEmail: 1 });
  await db.collection("studios").createIndex({ category: 1 });
  await db.collection("bookings").createIndex({ studioId: 1, status: 1, date: 1 });
  await db.collection("bookings").createIndex({ userEmail: 1 });
  await db.collection("wishlist").createIndex({ userEmail: 1, studioId: 1 }, { unique: true });

  return db;
}

export function getDB() {
  if (!db) throw new Error("Database not initialized. Call connectDB() first.");
  return db;
}

export const collections = {
  users: () => getDB().collection("users"),
  studios: () => getDB().collection("studios"),
  bookings: () => getDB().collection("bookings"),
  wishlist: () => getDB().collection("wishlist"),
};
