import User from "../models/User.js";
import Product from "../models/Product.js";
import Order, { ORDER_STATUSES } from "../models/Order.js";
import isId from "../utils/isId.js";
import { round2 } from "../utils/pricing.js";
import { NEXT_STATUS } from "../utils/orderRules.js";
import { cancelOrderOnce } from "../utils/orderHelpers.js";

const LOW_STOCK_LIMIT = 5;

// Escape user text so it is matched literally, not as a regular expression
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/admin/orders?status=placed&search=SH-&page=1&limit=10
export const getAllOrders = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const filter = {};

    if (typeof status === "string" && status.trim()) {
      if (!ORDER_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Status must be one of: ${ORDER_STATUSES.join(", ")}`,
        });
      }
      filter.orderStatus = status;
    }
    if (typeof search === "string" && search.trim()) {
      filter.orderNumber = { $regex: escapeRegex(search.trim()), $options: "i" };
    }

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);

    const total = await Order.countDocuments(filter);
    const orders = await Order.find(filter)
      .populate("user", "name email")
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

// PATCH /api/admin/orders/:id/status   body: { status }
export const updateOrderStatus = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid order id" });
    }
    const { status } = req.body || {};
    if (typeof status !== "string" || !ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${ORDER_STATUSES.join(", ")}`,
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    const allowed = NEXT_STATUS[order.orderStatus];
    if (!allowed.includes(status)) {
      return res.status(400).json({
        success: false,
        message:
          allowed.length === 0
            ? `A "${order.orderStatus}" order cannot be changed any more`
            : `Cannot change "${order.orderStatus}" to "${status}". Allowed next: ${allowed.join(", ")}`,
      });
    }

    let updated;
    if (status === "cancelled") {
      // Cancelling also refunds (simulated) and gives the stock back
      updated = await cancelOrderOnce(order._id, [order.orderStatus]);
    } else {
      const now = new Date();
      const set = { orderStatus: status };
      if (status === "delivered") {
        set.deliveredAt = now;
        // Cash on delivery is collected when the parcel is delivered
        if (order.paymentMethod === "cod") set.paymentStatus = "paid";
      }
      updated = await Order.findOneAndUpdate(
        { _id: order._id, orderStatus: order.orderStatus },
        { $set: set, $push: { statusHistory: { status, at: now } } },
        { new: true },
      );
    }

    if (!updated) {
      return res.status(409).json({
        success: false,
        message: "This order was changed by someone else. Please refresh and try again.",
      });
    }

    await updated.populate("user", "name email");
    res.status(200).json({ success: true, order: updated });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/dashboard
export const getDashboardStats = async (req, res, next) => {
  try {
    // Start of the day, 6 days ago (so we cover 7 days including today)
    const since = new Date();
    since.setHours(0, 0, 0, 0);
    since.setDate(since.getDate() - 6);

    const notCancelled = { orderStatus: { $ne: "cancelled" } };

    const [
      totalCustomers,
      totalProducts,
      totalOrders,
      outOfStock,
      lowStock,
      revenueAgg,
      statusAgg,
      salesAgg,
      topAgg,
      categoryAgg,
      lowStockProducts,
      recentOrders,
    ] = await Promise.all([
      User.countDocuments({ role: "customer" }),
      Product.countDocuments(),
      Order.countDocuments(),
      Product.countDocuments({ stock: 0 }),
      Product.countDocuments({ stock: { $gt: 0, $lte: LOW_STOCK_LIMIT } }),
      Order.aggregate([
        { $match: notCancelled },
        { $group: { _id: null, revenue: { $sum: "$totalPrice" } } },
      ]),
      Order.aggregate([{ $group: { _id: "$orderStatus", count: { $sum: 1 } } }]),
      Order.aggregate([
        { $match: { ...notCancelled, createdAt: { $gte: since } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            sales: { $sum: "$totalPrice" },
            orders: { $sum: 1 },
          },
        },
      ]),
      Order.aggregate([
        { $match: notCancelled },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.product",
            name: { $first: "$items.name" },
            unitsSold: { $sum: "$items.quantity" },
            revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
          },
        },
        { $sort: { unitsSold: -1 } },
        { $limit: 5 },
      ]),
      Product.aggregate([
        { $group: { _id: "$category", count: { $sum: 1 } } },
        {
          $lookup: {
            from: "categories",
            localField: "_id",
            foreignField: "_id",
            as: "category",
          },
        },
        { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
        { $project: { _id: 0, name: { $ifNull: ["$category.name", "Uncategorised"] }, count: 1 } },
        { $sort: { name: 1 } },
      ]),
      Product.find({ stock: { $lte: LOW_STOCK_LIMIT } })
        .sort({ stock: 1 })
        .limit(8)
        .select("name stock images"),
      Order.find().populate("user", "name email").sort({ createdAt: -1 }).limit(5),
    ]);

    // One entry per order status, even if there are no orders in that status
    const ordersByStatus = ORDER_STATUSES.map((status) => ({
      status,
      count: statusAgg.find((s) => s._id === status)?.count || 0,
    }));

    // One entry per day for the last 7 days, filling gaps with zero
    const salesByDay = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(since);
      day.setDate(since.getDate() + i);
      const key = [
        day.getFullYear(),
        String(day.getMonth() + 1).padStart(2, "0"),
        String(day.getDate()).padStart(2, "0"),
      ].join("-");
      const found = salesAgg.find((s) => s._id === key);
      salesByDay.push({
        date: key,
        sales: round2(found?.sales || 0),
        orders: found?.orders || 0,
      });
    }

    res.status(200).json({
      success: true,
      stats: {
        totalRevenue: round2(revenueAgg[0]?.revenue || 0),
        totalOrders,
        totalCustomers,
        totalProducts,
        outOfStock,
        lowStock,
        lowStockLimit: LOW_STOCK_LIMIT,
        pendingOrders: ordersByStatus.find((s) => s.status === "placed").count,
        ordersByStatus,
        salesByDay,
        topProducts: topAgg.map((t) => ({ ...t, revenue: round2(t.revenue) })),
        productsPerCategory: categoryAgg,
        lowStockProducts,
        recentOrders,
      },
    });
  } catch (error) {
    next(error);
  }
};
