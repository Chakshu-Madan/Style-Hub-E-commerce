import mongoose from "mongoose";
import Wishlist from "../models/Wishlist.js";
import Product from "../models/Product.js";

const isId = (value) =>
  typeof value === "string" && mongoose.isValidObjectId(value);

const POPULATE_PRODUCTS = {
  path: "products",
  select: "name price images stock category",
  populate: { path: "category", select: "name slug" },
};

const sendWishlist = async (res, wishlist) => {
  await wishlist.populate(POPULATE_PRODUCTS);
  // skip products an admin has deleted
  const products = wishlist.products.filter(Boolean);
  res.status(200).json({ success: true, count: products.length, products });
};

const sendEmpty = (res) =>
  res.status(200).json({ success: true, count: 0, products: [] });

// GET /api/wishlist
export const getWishlist = async (req, res, next) => {
  try {
    const wishlist = await Wishlist.findOne({ user: req.user._id });
    if (!wishlist) return sendEmpty(res);

    await sendWishlist(res, wishlist);
  } catch (error) {
    next(error);
  }
};

// POST /api/wishlist   body: { productId }
export const addToWishlist = async (req, res, next) => {
  try {
    const { productId } = req.body || {};

    if (!isId(productId)) {
      return res
        .status(400)
        .json({ success: false, message: "A valid productId is required" });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: "Product not found" });
    }

    // $addToSet adds the id only if it isn't already there, so repeating is harmless
    const wishlist = await Wishlist.findOneAndUpdate(
      { user: req.user._id },
      { $addToSet: { products: product._id } },
      { upsert: true, new: true },
    );

    await sendWishlist(res, wishlist);
  } catch (error) {
    next(error);
  }
};

// DELETE /api/wishlist/:productId
export const removeFromWishlist = async (req, res, next) => {
  try {
    const { productId } = req.params;

    if (!isId(productId)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid product id" });
    }

    const wishlist = await Wishlist.findOneAndUpdate(
      { user: req.user._id },
      { $pull: { products: productId } },
      { new: true },
    );
    if (!wishlist) return sendEmpty(res);

    await sendWishlist(res, wishlist);
  } catch (error) {
    next(error);
  }
};
