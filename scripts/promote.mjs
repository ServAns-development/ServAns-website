import { MongoClient } from "mongodb";

for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    // optional
  }
}

const uri = process.env.MONGODB_URI?.trim() || "mongodb://127.0.0.1:27017";

function databaseName() {
  const explicit = process.env.MONGODB_DB?.trim();
  if (explicit) {
    return explicit;
  }
  try {
    const name = new URL(uri).pathname.replace(/^\/+/, "").trim();
    if (name) {
      return name;
    }
  } catch {
    // fall through
  }
  return "servans";
}

const email = process.argv[2]?.trim().toLowerCase();
const role = (process.argv[3] ?? "admin").trim();

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000 });
await client.connect();
const db = client.db(databaseName());

if (!email) {
  const users = await db
    .collection("users")
    .find({}, { projection: { _id: 0, email: 1, name: 1, role: 1 } })
    .sort({ created_at: 1 })
    .toArray();
  if (users.length === 0) {
    console.log("No users yet.");
  } else {
    console.table(users);
  }
  await client.close();
  process.exit(0);
}

if (role !== "admin" && role !== "user") {
  console.error("Role must be 'admin' or 'user'.");
  await client.close();
  process.exit(1);
}

const result = await db.collection("users").updateOne({ email }, { $set: { role } });
await client.close();

if (result.matchedCount === 0) {
  console.error(`No user found with email ${email}.`);
  process.exit(1);
}

console.log(`Updated ${email} to role '${role}'.`);
