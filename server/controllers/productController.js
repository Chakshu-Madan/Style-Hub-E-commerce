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

// Treat user text as plain text, not as a regular expression
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Allowed sort options. _id is a tie-breaker so pages stay stable when values are equal.
const SORT_OPTIONS = {
  newest: { createdAt: -1, _id: 1 },
  "price-asc": { price: 1, _id: 1 },
  "price-desc": { price: -1, _id: 1 },
};

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 50;

// GET /api/products  (public)
export const getProducts = async (req, res, next) => {
  try {
    const { search, category, sort } = req.query;
    const filter = {};

    if (typeof search === "string" && search.trim()) {
      filter.name = { $regex: escapeRegex(search.trim()), $options: "i" };
    }

    if (typeof category === "string" && category.trim()) {
      const categoryDoc = await Category.findOne({
        slug: category.trim().toLowerCase(),
      });

      if (!categoryDoc) {
        return res.status(200).json({
          success: true,
          count: 0,
          total: 0,
          page: 1,
          pages: 0,
          products: [],
        });
      }
      filter.category = categoryDoc._id;
    }

    const sortBy =
      typeof sort === "string" && Object.hasOwn(SORT_OPTIONS, sort)
        ? SORT_OPTIONS[sort]
        : SORT_OPTIONS.newest;

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || DEFAULT_LIMIT, 1),
      MAX_LIMIT,
    );

    const total = await Product.countDocuments(filter);

    const products = await Product.find(filter)
      .populate("category", "name slug")
      .sort(sortBy)
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: products.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      products,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/products/:id  (public)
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

// POST /api/products  (admin)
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

// PUT /api/products/:id  (admin)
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

// DELETE /api/products/:id  (admin)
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
