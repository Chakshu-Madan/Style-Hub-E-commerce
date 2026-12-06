import { Link } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { addToCart } from '../store/slices/cartSlice'
import { toCartItem } from '../utils/toCartItem'

const ProductCard = ({ product }) => {
  const dispatch = useDispatch()
  const outOfStock = product.stock === 0
  const lowStock = product.stock > 0 && product.stock <= 5

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden hover:border-pink-500 transition group">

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
            onClick={() => dispatch(addToCart(toCartItem(product)))}
            disabled={outOfStock}
            className="bg-pink-600 hover:bg-pink-700 disabled:bg-zinc-700 disabled:text-zinc-500 disabled:cursor-not-allowed text-white text-xs px-3 py-1.5 rounded-full transition"
          >
            {outOfStock ? 'Unavailable' : 'Add to Cart'}
          </button>
        </div>
      </div>

    </div>
  )
}

export default ProductCard