import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { useShopActions } from '../hooks/useShopActions'

const ProductCard = ({ product }) => {
  const { addToCart, toggleWishlist } = useShopActions()
  const wishlistProducts = useSelector((state) => state.wishlist.products)
  const inWishlist = wishlistProducts.some((p) => p._id === product._id)

  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState(null) // { type, text }

  const outOfStock = product.stock === 0
  const lowStock = product.stock > 0 && product.stock <= 5

  const showFeedback = (type, text) => {
    setFeedback({ type, text })
    setTimeout(() => setFeedback(null), 2500)
  }

  const handleAdd = async () => {
    setBusy(true)
    const result = await addToCart(product._id, 1)
    setBusy(false)

    if (result.ok) showFeedback('success', 'Added to cart')
    else if (result.message) showFeedback('error', result.message)
  }

  const handleWishlist = async () => {
    const result = await toggleWishlist(product._id, inWishlist)
    if (result.message) showFeedback('error', result.message)
  }

  return (
    <div className="relative bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden hover:border-pink-500 transition group">

      {/* Wishlist heart */}
      <button
        onClick={handleWishlist}
        aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
        className="absolute top-3 right-3 z-10 bg-zinc-900/80 hover:bg-zinc-800 w-9 h-9 rounded-full flex items-center justify-center text-xl transition"
      >
        <span className={inWishlist ? 'text-pink-500' : 'text-zinc-400'}>
          {inWishlist ? '♥' : '♡'}
        </span>
      </button>

      {/* Image */}
      <Link to={`/products/${product._id}`} className="block relative">
        <div className="bg-white p-4 h-52 flex items-center justify-center">
          <img
            src={product.images[0]}
            alt={product.name}
            className={`h-full object-contain group-hover:scale-105 transition duration-300 ${
              outOfStock ? 'opacity-40' : ''
            }`}
          />
        </div>
        {outOfStock && (
          <span className="absolute top-3 left-3 bg-red-600 text-white text-xs px-2 py-1 rounded-full">
            Out of stock
          </span>
        )}
      </Link>

      {/* Info */}
      <div className="p-4 flex flex-col gap-2">
        <span className="text-xs text-pink-400 uppercase tracking-wide">
          {product.category?.name}
        </span>

        <Link to={`/products/${product._id}`}>
          <h3 className="text-sm text-white font-medium line-clamp-2 hover:text-pink-400 transition">
            {product.name}
          </h3>
        </Link>

        {lowStock && (
          <span className="text-xs text-yellow-400">Only {product.stock} left</span>
        )}

        <div className="flex items-center justify-between mt-2">
          <span className="text-white font-bold text-lg">${product.price}</span>
          <button
            onClick={handleAdd}
            disabled={outOfStock || busy}
            className="bg-pink-600 hover:bg-pink-700 disabled:bg-zinc-700 disabled:text-zinc-500 disabled:cursor-not-allowed text-white text-xs px-3 py-1.5 rounded-full transition"
          >
            {outOfStock ? 'Unavailable' : busy ? 'Adding...' : 'Add to Cart'}
          </button>
        </div>

        {feedback && (
          <p
            className={`text-xs ${
              feedback.type === 'success' ? 'text-green-400' : 'text-red-400'
            }`}
          >
            {feedback.text}
          </p>
        )}
      </div>

    </div>
  )
}

export default ProductCard