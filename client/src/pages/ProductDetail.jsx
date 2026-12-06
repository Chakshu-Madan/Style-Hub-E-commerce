import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import api from '../services/api'
import { useShopActions } from '../hooks/useShopActions'

const ProductDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { addToCart, toggleWishlist } = useShopActions()
  const wishlistProducts = useSelector((state) => state.wishlist.products)

  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedImage, setSelectedImage] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState(null) // { type, text }

  useEffect(() => {
    let ignore = false

    const fetchProduct = async () => {
      setLoading(true)
      setError('')
      setProduct(null)
      setSelectedImage(0)
      setQuantity(1)
      setFeedback(null)

      try {
        const { data } = await api.get(`/products/${id}`)
        if (!ignore) setProduct(data.product)
      } catch (err) {
        if (ignore) return
        const status = err.response?.status
        if (status === 404 || status === 400) {
          setError('Product not found')
        } else {
          setError('Could not load the product. Is the backend running?')
        }
      } finally {
        if (!ignore) setLoading(false)
      }
    }

    fetchProduct()
    return () => {
      ignore = true
    }
  }, [id])

  const inWishlist = product ? wishlistProducts.some((p) => p._id === product._id) : false

  const handleAddToCart = async () => {
    setBusy(true)
    setFeedback(null)
    const result = await addToCart(product._id, quantity) // one request with the chosen quantity
    setBusy(false)

    if (result.ok) {
      setFeedback({ type: 'success', text: `Added ${quantity} to your cart` })
    } else if (result.message) {
      setFeedback({ type: 'error', text: result.message })
    }
  }

  const handleWishlist = async () => {
    const result = await toggleWishlist(product._id, inWishlist)
    if (result.message) setFeedback({ type: 'error', text: result.message })
  }

  if (loading) {
    return <div className="text-center py-20 text-zinc-400 text-lg">Loading product...</div>
  }

  if (error || !product) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 text-center">
        <p className="text-red-400 text-lg mb-6">{error || 'Product not found'}</p>
        <Link
          to="/products"
          className="bg-pink-600 hover:bg-pink-700 text-white px-6 py-2.5 rounded-full transition"
        >
          Back to Products
        </Link>
      </div>
    )
  }

  const outOfStock = product.stock === 0
  const lowStock = product.stock > 0 && product.stock <= 5

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">

      {/* Back Button */}
      <button
        onClick={() => navigate('/products')}
        className="text-zinc-400 hover:text-pink-400 transition mb-8 flex items-center gap-2"
      >
        ← Back to Products
      </button>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">

        {/* Image gallery */}
        <div>
          <div className="bg-white rounded-2xl p-8 flex items-center justify-center h-96">
            <img
              src={product.images[selectedImage]}
              alt={product.name}
              className="h-full object-contain"
            />
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-3 mt-4">
              {product.images.map((url, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedImage(index)}
                  className={`bg-white rounded-lg p-1 w-16 h-16 flex items-center justify-center border-2 transition ${
                    index === selectedImage ? 'border-pink-500' : 'border-transparent'
                  }`}
                >
                  <img src={url} alt={`${product.name} ${index + 1}`} className="h-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="text-pink-400 text-sm uppercase tracking-wide">
              {product.category?.name}
            </span>
            <button
              onClick={handleWishlist}
              className="text-sm text-zinc-300 hover:text-pink-400 transition flex items-center gap-2"
            >
              <span className={`text-xl ${inWishlist ? 'text-pink-500' : 'text-zinc-400'}`}>
                {inWishlist ? '♥' : '♡'}
              </span>
              {inWishlist ? 'In your wishlist' : 'Add to wishlist'}
            </button>
          </div>

          <h1 className="text-2xl font-bold text-white">{product.name}</h1>

          <p className="text-zinc-400 text-sm leading-relaxed">{product.description}</p>

          <div className="text-3xl font-bold text-white mt-2">${product.price}</div>

          {/* Stock status */}
          <p
            className={`text-sm ${
              outOfStock ? 'text-red-400' : lowStock ? 'text-yellow-400' : 'text-green-400'
            }`}
          >
            {outOfStock
              ? 'Out of stock'
              : lowStock
              ? `Only ${product.stock} left`
              : 'In stock'}
          </p>

          {/* Quantity */}
          {!outOfStock && (
            <div className="flex items-center gap-4 mt-2">
              <span className="text-zinc-400 text-sm">Quantity:</span>
              <div className="flex items-center gap-3 bg-zinc-800 rounded-lg px-3 py-1">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="text-white text-lg hover:text-pink-400 transition"
                >
                  −
                </button>
                <span className="text-white w-6 text-center">{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  disabled={quantity >= product.stock}
                  className="text-white text-lg hover:text-pink-400 transition disabled:text-zinc-600 disabled:cursor-not-allowed"
                >
                  +
                </button>
              </div>
            </div>
          )}

          {/* Add to Cart */}
          <button
            onClick={handleAddToCart}
            disabled={outOfStock || busy}
            className="mt-4 py-3 rounded-xl font-semibold text-white transition bg-pink-600 hover:bg-pink-700 disabled:bg-zinc-700 disabled:text-zinc-500 disabled:cursor-not-allowed"
          >
            {outOfStock ? 'Out of Stock' : busy ? 'Adding...' : 'Add to Cart'}
          </button>

          {feedback && (
            <p
              className={`text-sm ${
                feedback.type === 'success' ? 'text-green-400' : 'text-red-400'
              }`}
            >
              {feedback.text}
              {feedback.type === 'success' && (
                <>
                  {' '}
                  <Link to="/cart" className="underline">
                    View cart
                  </Link>
                </>
              )}
            </p>
          )}

        </div>
      </div>
    </div>
  )
}

export default ProductDetail