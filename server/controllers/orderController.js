import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import Address from "../models/Address.js";
import Order, { PAYMENT_METHODS } from "../models/Order.js";
import isId from "../utils/isId.js";
import { calculateTotals } from "../utils/pricing.js";
import { CUSTOMER_CANCELLABLE, generateOrderNumber } from "../utils/orderRules.js";
import { cancelOrderOnce, restockOrderItems } from "../utils/orderHelpers.js";
import {
  FREE_SHIPPING_THRESHOLD,
  SHIPPING_FEE,
  TAX_RATE,
} from "../utils/pricing.js";

// Loads the user's cart with CURRENT product data from the database and checks
// stock. Prices are never taken from the client.
// Returns { lines, issues } where each line = { product, quantity }.
const loadCartForCheckout = async (userId) => {
  const cart = await Cart.findOne({ user: userId });
  if (!cart || cart.items.length === 0) return { lines: [], issues: [] };

  const products = await Product.find({
    _id: { $in: cart.items.map((i) => i.product) },
  });
  const byId = new Map(products.map((p) => [p._id.toString(), p]));

  const lines = [];
  const issues = [];
  for (const item of cart.items) {
    const product = byId.get(item.product.toString());
    if (!product) {
      issues.push("An item in your cart is no longer available. Please remove it.");
      continue;
    }
    if (product.stock === 0) {
      issues.push(`"${product.name}" is out of stock`);
    } else if (item.quantity > product.stock) {
      issues.push(`Only ${product.stock} of "${product.name}" available (you have ${item.quantity})`);
    }
    lines.push({ product, quantity: item.quantity });
  }
  return { lines, issues };
};

// GET /api/orders/summary
// Cart + totals calculated by the server, used by the checkout page.
export const getCheckoutSummary = async (req, res, next) => {
  try {
    const { lines, issues } = await loadCartForCheckout(req.user._id);
    const itemsPrice = lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0);

    res.status(200).json({
      success: true,
      summary: {
        items: lines.map((l) => ({
          product: {
            _id: l.product._id,
            name: l.product.name,
            price: l.product.price,
            images: l.product.images,
            stock: l.product.stock,
          },
          quantity: l.quantity,
          lineTotal: calculateTotals(l.product.price * l.quantity).itemsPrice,
        })),
        ...calculateTotals(itemsPrice),
        rules: { FREE_SHIPPING_THRESHOLD, SHIPPING_FEE, TAX_RATE },
        issues,
        canCheckout: lines.length > 0 && issues.length === 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/orders
// body: { addressId, paymentMethod: "mock_card" | "cod", simulatePayment?: "success" | "failure" }
export const createOrder = async (req, res, next) => {
  try {
    const { addressId, paymentMethod, simulatePayment } = req.body || {};

    // ----- 1. Validate the request -----
    if (!isId(addressId)) {
      return res
        .status(400)
        .json({ success: false, message: "Please select a delivery address" });
    }
    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: `Payment method must be one of: ${PAYMENT_METHODS.join(", ")}`,
      });
    }
    if (
      simulatePayment !== undefined &&
      !["success", "failure"].includes(simulatePayment)
    ) {
      return res.status(400).json({
        success: false,
        message: "simulatePayment must be 'success' or 'failure'",
      });
    }

    // The address must belong to the logged-in user
    const address = await Address.findOne({ _id: addressId, user: req.user._id });
    if (!address) {
      return res.status(404).json({ success: false, message: "Address not found" });
    }

    // ----- 2. Check the cart and stock -----
    const { lines, issues } = await loadCartForCheckout(req.user._id);
    if (lines.length === 0) {
      return res.status(400).json({ success: false, message: "Your cart is empty" });
    }
    if (issues.length > 0) {
      return res.status(400).json({ success: false, message: issues[0], issues });
    }

    // ----- 3. Totals (server side) -----
    const itemsPrice = lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0);
    const totals = calculateTotals(itemsPrice);

    // ----- 4. Mock payment (no card data is ever sent or stored) -----
    let paymentStatus = "pending";
    let paymentReference = "";
    if (paymentMethod === "mock_card") {
      if (simulatePayment === "failure") {
        return res.status(402).json({
          success: false,
          message:
            "Payment failed (simulated test payment). Nothing was charged and your cart is unchanged.",
        });
      }
      paymentStatus = "paid";
      paymentReference = `MOCK-${Date.now().toString(36).toUpperCase()}`;
    }

    // ----- 5. Reserve stock, one product at a time -----
    // The filter { stock: { $gte: quantity } } makes the check and the decrease
    // a single atomic step, so two buyers can never take the last item.
    const reserved = [];
    for (const line of lines) {
      const result = await Product.updateOne(
        { _id: line.product._id, stock: { $gte: line.quantity } },
        { $inc: { stock: -line.quantity } },
      );
      if (result.modifiedCount !== 1) {
        // Someone else bought it first: undo what we already reserved
        await restockOrderItems({
          items: reserved.map((l) => ({ product: l.product._id, quantity: l.quantity })),
        });
        return res.status(409).json({
          success: false,
          message: `Sorry, "${line.product.name}" just went out of stock. Please review your cart.`,
        });
      }
      reserved.push(line);
    }

    // ----- 6. Create the order -----
    let order;
    try {
      order = await Order.create({
        orderNumber: generateOrderNumber(),
        user: req.user._id,
        items: lines.map((l) => ({
          product: l.product._id,
          name: l.product.name,
          image: l.product.images[0] || "",
          price: l.product.price,
          quantity: l.quantity,
        })),
        shippingAddress: {
          fullName: address.fullName,
          phone: address.phone,
          line1: address.line1,
          line2: address.line2,
          city: address.city,
          state: address.state,
          postalCode: address.postalCode,
        },
        paymentMethod,
        paymentStatus,
        paymentReference,
        ...totals,
        orderStatus: "placed",
        statusHistory: [{ status: "placed", at: new Date() }],
      });
    } catch (error) {
      // Order could not be saved: give the stock back, then report the error
      await restockOrderItems({
        items: reserved.map((l) => ({ product: l.product._id, quantity: l.quantity })),
      });
      throw error;
    }

    // ----- 7. Empty the cart -----
    await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });

    res.status(201).json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

// GET /api/orders/my-orders?page=1&limit=10
export const getMyOrders = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);

    const filter = { user: req.user._id };
    const total = await Order.countDocuments(filter);
    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: orders.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      orders,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/orders/:id   (the owner, or an admin)
export const getOrderById = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid order id" });
    }
    const order = await Order.findById(req.params.id).populate("user", "name email");
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    const ownerId = (order.user?._id || order.user).toString();
    const isOwner = ownerId === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res
        .status(403)
        .json({ success: false, message: "You do not have access to this order" });
    }

    res.status(200).json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/orders/:id/cancel   (owner only, before the order ships)
export const cancelMyOrder = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid order id" });
    }
    const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }
    if (!CUSTOMER_CANCELLABLE.includes(order.orderStatus)) {
      return res.status(400).json({
        success: false,
        message: `An order that is "${order.orderStatus}" cannot be cancelled`,
      });
    }

    const cancelled = await cancelOrderOnce(order._id, CUSTOMER_CANCELLABLE);
    if (!cancelled) {
      return res.status(409).json({
        success: false,
        message: "This order's status just changed and it can no longer be cancelled",
      });
    }
    res.status(200).json({ success: true, order: cancelled });
  } catch (error) {
    next(error);
  }
};
