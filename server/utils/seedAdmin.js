import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../models/User.js";

dotenv.config();

const seedAdmin = async () => {
  const { MONGO_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (!MONGO_URI || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error(
      "MONGO_URI, ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env",
    );
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGO_URI);

    const email = ADMIN_EMAIL.trim().toLowerCase();
    const existing = await User.findOne({ email });

    if (existing) {
      if (existing.role !== "admin") {
        existing.role = "admin";
        await existing.save();
        console.log(`Existing user ${email} promoted to admin`);
      } else {
        console.log(`Admin ${email} already exists, nothing to do`);
      }
    } else {
      await User.create({
        name: ADMIN_NAME || "Admin",
        email,
        password: ADMIN_PASSWORD,
        role: "admin",
      });
      console.log(`Admin created: ${email}`);
    }
  } catch (error) {
    console.error(`Seeding failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedAdmin();
