import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import ProductCard from '../components/ProductCard'

const Wishlist = () => {
  const { products, loading } = useSelector((state) => state.wishlist)

  if (loading && products.length === 0) {
    return <div className="text-center py-20 text-zinc-400 text-lg">Loading your wishlist...</div>
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-white mb-2">My Wishlist</h1>
      <p className="text-zinc-500 text-sm mb-8">
        {products.length} {products.length === 1 ? 'item' : 'items'} saved
      </p>

      {products.length === 0 ? (
        <div className="text-center py-20">
          <span className="text-6xl">♡</span>
          <p className="text-zinc-400 mt-4 mb-6">
            Your wishlist is empty. Tap the heart on any product to save it here.
          </p>
          <Link
            to="/products"
            className="bg-pink-600 hover:bg-pink-700 text-white px-6 py-2.5 rounded-full transition"
          >
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </div>
  )
}

export default Wishlist