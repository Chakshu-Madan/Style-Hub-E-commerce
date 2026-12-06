import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";

const round2 = (n) => Math.round(n * 100) / 100;

// A real id string (typeof check also blocks objects sent as ids)
const isId = (value) =>
  typeof value === "string" && mongoose.isValidObjectId(value);

const EMPTY_CART = { items: [], subtotal: 0, itemCount: 0 };

// Turns a cart document into the response the frontend uses.
// Prices come from the Product collection, never from the client.
const buildCartResponse = async (cart) => {
  await cart.populate({
    path: "items.product",
    select: "name price images stock",
  });

  // Ignore (and clean up) items whose product an admin has since deleted
  const validItems = cart.items.filter((item) => item.product);

  const items = validItems.map((item) => ({
    product: item.product,
    quantity: item.quantity,
    lineTotal: round2(item.product.price * item.quantity),
  }));

  if (validItems.length !== cart.items.length) {
    cart.items = validItems;
    await cart.save();
  }

  return {
    items,
    subtotal: round2(items.reduce((sum, i) => sum + i.lineTotal, 0)),
    itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
  };
};

// Find this user's cart, or create an empty one (atomic, safe for double-clicks)
const getOrCreateCart = (userId) =>
  Cart.findOneAndUpdate(
    { user: userId },
    { $setOnInsert: { user: userId } },
    { upsert: true, new: true },
  );

// GET /api/cart
export const getCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(200).json({ success: true, cart: EMPTY_CART });

    res
      .status(200)
      .json({ success: true, cart: await buildCartResponse(cart) });
  } catch (error) {
    next(error);
  }
};

// POST /api/cart   body: { productId, quantity? }  (adds to the existing quantity)
export const addToCart = async (req, res, next) => {
  try {
    const { productId } = req.body || {};
    const quantity = req.body?.quantity === undefined ? 1 : req.body.quantity;

    if (!isId(productId)) {
      return res
        .status(400)
        .json({ success: false, message: "A valid productId is required" });
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Quantity must be a whole number, 1 or more",
        });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: "Product not found" });
    }
    if (product.stock === 0) {
      return res
        .status(400)
        .json({ success: false, message: "This product is out of stock" });
    }

    const cart = await getOrCreateCart(req.user._id);
    const existing = cart.items.find((item) =>
      item.product.equals(product._id),
    );
    const newQuantity = (existing ? existing.quantity : 0) + quantity;

    if (newQuantity > product.stock) {
      return res.status(400).json({
        success: false,
        message: `Only ${product.stock} available${
          existing
            ? ` (you already have ${existing.quantity} in your cart)`
            : ""
        }`,
      });
    }

    if (existing) {
      existing.quantity = newQuantity;
    } else {
      cart.items.push({ product: product._id, quantity });
    }
    await cart.save();

    res
      .status(200)
      .json({ success: true, cart: await buildCartResponse(cart) });
  } catch (error) {
    next(error);
  }
};

// PUT /api/cart/:productId   body: { quantity }  (sets the quantity)
export const updateCartItem = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { quantity } = req.body || {};

    if (!isId(productId)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid product id" });
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Quantity must be a whole number, 1 or more",
        });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    const item = cart?.items.find((i) => i.product.equals(productId));
    if (!item) {
      return res
        .status(404)
        .json({ success: false, message: "Item is not in your cart" });
    }

    const product = await Product.findById(productId);
    if (!product) {
      cart.items = cart.items.filter((i) => !i.product.equals(productId));
      await cart.save();
      return res
        .status(404)
        .json({
          success: false,
          message: "This product is no longer available",
        });
    }
    if (quantity > product.stock) {
      return res
        .status(400)
        .json({ success: false, message: `Only ${product.stock} available` });
    }

    item.quantity = quantity;
    await cart.save();

    res
      .status(200)
      .json({ success: true, cart: await buildCartResponse(cart) });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/cart/:productId
export const removeFromCart = async (req, res, next) => {
  try {
    const { productId } = req.params;

    if (!isId(productId)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid product id" });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    const exists = cart?.items.some((i) => i.product.equals(productId));
    if (!exists) {
      return res
        .status(404)
        .json({ success: false, message: "Item is not in your cart" });
    }

    cart.items = cart.items.filter((i) => !i.product.equals(productId));
    await cart.save();

    res
      .status(200)
      .json({ success: true, cart: await buildCartResponse(cart) });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/cart   (empties the cart)
export const clearCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (cart) {
      cart.items = [];
      await cart.save();
    }

    res.status(200).json({ success: true, cart: EMPTY_CART });
  } catch (error) {
    next(error);
  }
};
