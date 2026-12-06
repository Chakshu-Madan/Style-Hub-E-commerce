// All money rules live here, so the backend is the single source of truth.
export const FREE_SHIPPING_THRESHOLD = 100; // items total at/above this ships free
export const SHIPPING_FEE = 10;
export const TAX_RATE = 0.05; // 5%

export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

export const calculateTotals = (itemsPrice) => {
  const items = round2(itemsPrice);
  const shipping = items === 0 || items >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const tax = round2(items * TAX_RATE);
  return {
    itemsPrice: items,
    shippingPrice: shipping,
    taxPrice: tax,
    totalPrice: round2(items + shipping + tax),
  };
};
