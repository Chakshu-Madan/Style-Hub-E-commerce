// TEMPORARY: the Redux cart still uses the old item shape.
// Phase 7 moves the cart to the database and this file goes away.
export const toCartItem = (product) => ({
  id: product._id,
  title: product.name,
  image: product.images[0],
  price: product.price,
});
