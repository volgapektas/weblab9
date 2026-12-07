import mongoose from "mongoose";
import bcrypt from "bcrypt";
import User from "./models/User.js";

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const BCRYPT_COST = 12;

async function seedAdmin() {
  if (!ADMIN_EMAIL || typeof ADMIN_EMAIL !== "string") {
    console.error("Missing ADMIN_EMAIL environment variable.");
    process.exit(1);
  }

  if (!ADMIN_PASSWORD || typeof ADMIN_PASSWORD !== "string") {
    console.error("Missing ADMIN_PASSWORD environment variable.");
    process.exit(1);
  }

  if (
    ADMIN_PASSWORD.length < 8 ||
    Buffer.byteLength(ADMIN_PASSWORD, "utf8") > 72
  ) {
    console.error(
      "ADMIN_PASSWORD must be between 8 characters and 72 bytes long.",
    );
    process.exit(1);
  }

  const normalizedEmail = ADMIN_EMAIL.trim().toLowerCase();

  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    await User.init();

    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, BCRYPT_COST);

    const admin = await User.findOneAndUpdate(
      { email: normalizedEmail },
      { email: normalizedEmail, passwordHash, role: "admin" },
      { upsert: true, returnDocument: "after", runValidators: true },
    );

    console.log(`Administrator ready: ${admin.email} (${admin.id})`);
  } catch (err) {
    console.error("Seed admin failed:", err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedAdmin();
