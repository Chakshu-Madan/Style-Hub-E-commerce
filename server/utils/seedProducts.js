import dotenv from "dotenv";
import mongoose from "mongoose";
import Category from "../models/Category.js";
import Product from "../models/Product.js";
import slugify from "./slugify.js";

dotenv.config();

const FORCE = process.argv.includes("--force");

const CATEGORY_NAMES = {
  "men's clothing": "Men's Clothing",
  "women's clothing": "Women's Clothing",
  jewelery: "Jewellery",
};

const seedProducts = async () => {
  if (process.env.NODE_ENV === "production") {
    console.error("Refusing to seed in production");
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);

    const existing = await Product.countDocuments();
    if (existing > 0 && !FORCE) {
      console.log(
        `${existing} products already exist. Run "npm run seed:products:reset" to wipe and re-seed.`,
      );
      return;
    }

    const response = await fetch("https://fakestoreapi.com/products");
    if (!response.ok)
      throw new Error(`FakeStoreAPI responded with ${response.status}`);
    const source = await response.json();
    const fashion = source.filter((p) => CATEGORY_NAMES[p.category]);

    if (FORCE) {
      await Product.deleteMany({});
      await Category.deleteMany({});
    }

    const categories = {};
    for (const [key, name] of Object.entries(CATEGORY_NAMES)) {
      const slug = slugify(name);
      categories[key] = await Category.findOneAndUpdate(
        { slug },
        { name, slug },
        { upsert: true, new: true },
      );
    }

    const products = fashion.map((p, index) => ({
      name: p.title,
      description: p.description,
      price: p.price,
      images: [p.image],
      category: categories[p.category]._id,
      stock: index === 3 ? 0 : 10 + Math.floor(Math.random() * 40),
    }));

    await Product.insertMany(products);

    console.log(
      `Seeded ${Object.keys(categories).length} categories and ${products.length} products`,
    );
  } catch (error) {
    console.error(`Seeding failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedProducts();
