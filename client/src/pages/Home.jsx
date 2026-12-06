import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import ProductCard from '../components/ProductCard'

const Home = () => {
  const [featured, setFeatured] = useState([])
  const [categories, setCategories] = useState([])
  const [totalProducts, setTotalProducts] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [productsRes, categoriesRes] = await Promise.all([
          api.get('/products', { params: { limit: 4 } }), // newest 4
          api.get('/categories'),
        ])
        setFeatured(productsRes.data.products)
        setTotalProducts(productsRes.data.total)
        setCategories(categoriesRes.data.categories)
      } catch (err) {
        setError(
          err.response?.data?.message || 'Could not load products. Is the backend running?'
        )
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  return (
    <div>

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-zinc-900 via-zinc-800 to-pink-950 py-24 px-4 text-center overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-pink-500 to-transparent" />
        <div className="relative max-w-3xl mx-auto">
          <span className="text-pink-400 text-sm font-semibold uppercase tracking-widest mb-4 block">
            New Season Arrivals
          </span>
          <h1 className="text-5xl md:text-6xl font-bold text-white leading-tight mb-6">
            Dress to <span className="text-pink-500">Impress</span>
          </h1>
          <p className="text-zinc-400 text-lg mb-8">
            Discover the latest trends in fashion. Premium quality, unbeatable prices.
          </p>
          <div className="flex gap-4 justify-center">
            <Link
              to="/products"
              className="bg-pink-600 hover:bg-pink-700 text-white font-semibold px-8 py-3 rounded-full transition"
            >
              Shop Now
            </Link>
            <Link
              to="/products"
              className="border border-zinc-600 hover:border-pink-500 text-white px-8 py-3 rounded-full transition"
            >
              View All
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="bg-zinc-900 border-y border-zinc-800 py-6">
        <div className="max-w-5xl mx-auto px-4 grid grid-cols-3 text-center gap-4">
          <div>
            <p className="text-2xl font-bold text-pink-500">
              {totalProducts === null ? '—' : totalProducts}
            </p>
            <p className="text-zinc-400 text-sm">Products</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-pink-500">Free</p>
            <p className="text-zinc-400 text-sm">Shipping</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-pink-500">24/7</p>
            <p className="text-zinc-400 text-sm">Support</p>
          </div>
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 py-16">
          <h2 className="text-2xl font-bold text-white mb-6">Shop by Category</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {categories.map((cat) => (
              <Link
                key={cat._id}
                to={`/products?category=${cat.slug}`}
                className="bg-zinc-900 border border-zinc-800 hover:border-pink-500 rounded-2xl p-6 text-center transition group"
              >
                <p className="text-white font-medium group-hover:text-pink-400 transition">
                  {cat.name}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">New Arrivals</h2>
          <Link to="/products" className="text-pink-400 hover:underline text-sm">
            View All →
          </Link>
        </div>

        {loading && <div className="text-center py-12 text-zinc-400">Loading...</div>}

        {error && (
          <div className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {!loading && !error && featured.length === 0 && (
          <div className="text-center py-12 text-zinc-400">No products available yet.</div>
        )}

        {!loading && !error && featured.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            {featured.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Banner */}
      <section className="bg-gradient-to-r from-pink-900 to-zinc-900 py-16 px-4 text-center">
        <h2 className="text-3xl font-bold text-white mb-3">
          Create Your StyleHub Account
        </h2>
        <p className="text-zinc-300 mb-6">
          Save your cart, keep a wishlist and track your orders.
        </p>
        <Link
          to="/register"
          className="bg-white text-pink-600 font-semibold px-8 py-3 rounded-full hover:bg-zinc-100 transition"
        >
          Join StyleHub
        </Link>
      </section>

    </div>
  )
}

export default Home