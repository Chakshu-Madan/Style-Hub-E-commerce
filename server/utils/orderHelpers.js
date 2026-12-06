import Product from "../models/Product.js";
import Order from "../models/Order.js";

// Give stock back to the products of an order (used when an order is cancelled)
export const restockOrderItems = async (order) => {
  const operations = order.items.map((item) => ({
    updateOne: {
      filter: { _id: item.product },
      update: { $inc: { stock: item.quantity } },
    },
  }));
  if (operations.length > 0) await Product.bulkWrite(operations);
};

// Cancel an order exactly once.
// The filter only matches while the order is still in an allowed status, so two
// simultaneous cancel requests cannot both succeed (and cannot restock twice).
// Returns the updated order, or null if it could not be cancelled.
export const cancelOrderOnce = async (orderId, allowedStatuses) => {
  const now = new Date();
  const order = await Order.findOneAndUpdate(
    { _id: orderId, orderStatus: { $in: allowedStatuses } },
    {
      $set: { orderStatus: "cancelled", cancelledAt: now },
      $push: { statusHistory: { status: "cancelled", at: now } },
    },
    { new: true },
  );
  if (!order) return null;

  // A paid order is refunded (simulated); unpaid ones stay as they were
  if (order.paymentStatus === "paid") {
    order.paymentStatus = "refunded";
    await order.save();
  }
  await restockOrderItems(order);
  return order;
};
