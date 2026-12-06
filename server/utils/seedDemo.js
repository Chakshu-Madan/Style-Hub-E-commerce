import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../models/User.js";
import Address from "../models/Address.js";

dotenv.config();

// Demo customer used for the college demonstration.
// (It is a throw-away account with no real data. The ADMIN account comes from .env.)
const DEMO_CUSTOMER = {
  name: "Demo Customer",
  email: "customer@stylehub.com",
  password: "Customer@123",
};

const seedDemo = async () => {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI must be set in .env");
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);

    let customer = await User.findOne({ email: DEMO_CUSTOMER.email });
    if (customer) {
      console.log(`Demo customer ${DEMO_CUSTOMER.email} already exists`);
    } else {
      customer = await User.create(DEMO_CUSTOMER);
      console.log(`Demo customer created: ${DEMO_CUSTOMER.email}`);
    }

    const hasAddress = await Address.exists({ user: customer._id });
    if (!hasAddress) {
      await Address.create({
        user: customer._id,
        fullName: "Demo Customer",
        phone: "9876543210",
        line1: "12 Demo Street",
        line2: "Near City Park",
        city: "New Delhi",
        state: "Delhi",
        postalCode: "110001",
        isDefault: true,
      });
      console.log("Demo address created");
    }
  } catch (error) {
    console.error(`Seeding failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedDemo();
