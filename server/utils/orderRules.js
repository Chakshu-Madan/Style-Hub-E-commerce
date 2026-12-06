// Allowed order status changes. Anything not listed here is rejected.
export const NEXT_STATUS = {
  placed: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

// A customer may cancel only before the order has been shipped.
export const CUSTOMER_CANCELLABLE = ["placed", "confirmed"];

export const generateOrderNumber = () => {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `SH-${stamp}-${rand}`;
};
