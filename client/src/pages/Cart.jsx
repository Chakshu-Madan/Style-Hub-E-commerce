import { useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { updateItem, removeItem, clearCart } from '../store/slices/cartSlice'

const Cart = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { items, subtotal, itemCount, loading } = useSelector((state) => state.cart)

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Run a cart action, disable buttons while it runs, and show any server error
  const run = async (action) => {
    setBusy(true)
    setError('')
    try {
      await dispatch(action).unwrap()
    } catch (message) {
      setError(typeof message === 'string' ? message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  const changeQuantity = (item, newQuantity) => {
    const productId = item.product._id
    if (newQuantity < 1) run(removeItem(productId))
    else run(updateItem({ productId, quantity: newQuantity }))
  }

  const handleClear = () => {
    if (confirm('Remove all items from your cart?')) run(clearCart())
  }

  // Stock may have dropped since the item was added
  const stockProblem = items.some((item) => item.quantity > item.product.stock)

  if (loading && items.length === 0) {
    return <div className="text-center py-20 text-zinc-400 text-lg">Loading your cart...</div>
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <span className="text-6xl">🛒</span>
        <h2 className="text-2xl font-bold text-white">Your cart is empty</h2>
        <p className="text-zinc-400">Looks like you haven't added anything yet.</p>
        {error && <p className="text-red-400 text-sm">{error}</p>}
        <Link
          to="/products"
          className="bg-pink-600 hover:bg-pink-700 text-white px-6 py-2.5 rounded-full transition"
        >
          Browse Products
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-white mb-8">Your Cart</h1>

      {error && (
        <div className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-2 rounded-lg mb-6 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Cart Items */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          {items.map((item) => {
            const { product } = item
            const tooMany = item.quantity > product.stock

            return (
              <div
                key={product._id}
                className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex gap-4 items-center"
              >
                {/* Image */}
                <Link
                  to={`/products/${product._id}`}
                  className="bg-white rounded-xl p-2 w-20 h-20 flex items-center justify-center shrink-0"
                >
                  <img src={product.images[0]} alt={product.name} className="h-full object-contain" />
                </Link>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium line-clamp-2">{product.name}</p>
                  <p className="text-pink-400 text-sm mt-1">${product.price}</p>
                  {tooMany && (
                    <p className="text-red-400 text-xs mt-1">
                      {product.stock === 0
                        ? 'Out of stock: please remove this item'
                        : `Only ${product.stock} in stock: please reduce the quantity`}
                    </p>
                  )}
                </div>

                {/* Quantity */}
                <div className="flex items-center gap-2 bg-zinc-800 rounded-lg px-3 py-1">
                  <button
                    onClick={() => changeQuantity(item, item.quantity - 1)}
                    disabled={busy}
                    className="text-white hover:text-pink-400 transition disabled:opacity-50"
                  >
                    −
                  </button>
                  <span className="text-white w-5 text-center text-sm">{item.quantity}</span>
                  <button
                    onClick={() => changeQuantity(item, item.quantity + 1)}
                    disabled={busy || item.quantity >= product.stock}
                    className="text-white hover:text-pink-400 transition disabled:text-zinc-600 disabled:cursor-not-allowed"
                  >
                    +
                  </button>
                </div>

                {/* Subtotal (calculated by the server) */}
                <p className="text-white font-bold w-20 text-right">
                  ${item.lineTotal.toFixed(2)}
                </p>

                {/* Remove */}
                <button
                  onClick={() => run(removeItem(product._id))}
                  disabled={busy}
                  className="text-zinc-500 hover:text-red-400 transition text-xl disabled:opacity-50"
                  aria-label="Remove item"
                >
                  ✕
                </button>
              </div>
            )
          })}

          {/* Clear Cart */}
          <button
            onClick={handleClear}
            disabled={busy}
            className="text-zinc-500 hover:text-red-400 text-sm transition self-start disabled:opacity-50"
          >
            Clear entire cart
          </button>
        </div>

        {/* Order Summary */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 h-fit">
          <h2 className="text-white font-bold text-lg mb-4">Order Summary</h2>

          <div className="flex flex-col gap-3 text-sm text-zinc-400">
            <div className="flex justify-between">
              <span>Items ({itemCount})</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-zinc-500 text-xs">
              <span>Shipping and tax are calculated at checkout</span>
            </div>
            <div className="border-t border-zinc-700 pt-3 flex justify-between text-white font-bold text-base">
              <span>Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
          </div>

          {stockProblem && (
            <p className="text-red-400 text-xs mt-4">
              Some items need your attention before you can check out.
            </p>
          )}

          <button
            onClick={() => navigate('/checkout')}
            disabled={busy || stockProblem}
            className="w-full bg-pink-600 hover:bg-pink-700 text-white font-semibold py-3 rounded-xl mt-6 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Proceed to Checkout
          </button>
        </div>

      </div>
    </div>
  )
}

export default Cart