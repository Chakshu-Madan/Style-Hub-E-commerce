import mongoose from "mongoose";
import Product from "../models/Product.js";
import Category from "../models/Category.js";

const ALLOWED_FIELDS = [
  "name",
  "description",
  "price",
  "images",
  "category",
  "stock",
];

const pickAllowed = (body) => {
  const data = {};
  for (const field of ALLOWED_FIELDS) {
    if (body[field] !== undefined) data[field] = body[field];
  }
  return data;
};

const categoryExists = async (id) => {
  if (!mongoose.isValidObjectId(id)) return false;
  return !!(await Category.exists({ _id: id }));
};

export const getProducts = async (req, res, next) => {
  try {
    const products = await Product.find()
      .populate("category", "name slug")
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: products.length, products });
  } catch (error) {
    next(error);
  }
};

export const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate(
      "category",
      "name slug",
    );

    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: "Product not found" });
    }

    res.status(200).json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

export const createProduct = async (req, res, next) => {
  try {
    const data = pickAllowed(req.body || {});

    if (data.category !== undefined && !(await categoryExists(data.category))) {
      return res
        .status(400)
        .json({ success: false, message: "Selected category does not exist" });
    }

    const product = await Product.create(data);
    await product.populate("category", "name slug");

    res.status(201).json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: "Product not found" });
    }

    const data = pickAllowed(req.body || {});

    if (data.category !== undefined && !(await categoryExists(data.category))) {
      return res
        .status(400)
        .json({ success: false, message: "Selected category does not exist" });
    }

    product.set(data);
    await product.save();
    await product.populate("category", "name slug");

    res.status(200).json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: "Product not found" });
    }

    await product.deleteOne();
    res.status(200).json({ success: true, message: "Product deleted" });
  } catch (error) {
    next(error);
  }
};
