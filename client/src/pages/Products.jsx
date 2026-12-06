import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../services/api'
import ProductCard from '../components/ProductCard'

const PAGE_SIZE = 12

const Products = () => {
  const [searchParams, setSearchParams] = useSearchParams()

  // The URL is the single source of truth for the filters
  const search = searchParams.get('search') || ''
  const category = searchParams.get('category') || ''
  const sort = searchParams.get('sort') || ''
  const page = Math.max(parseInt(searchParams.get('page'), 10) || 1, 1)

  const [searchInput, setSearchInput] = useState(search)
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  // Change URL params. Any change except "page" sends you back to page 1.
  const updateParams = (changes) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value)
        else next.delete(key)
      }
      if (!('page' in changes)) next.delete('page')
      return next
    })
  }

  // Load the category list once (for the dropdown)
  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data.categories))
      .catch(() => {}) // the dropdown just stays at "All Categories"
  }, [])

  // Debounced search: wait 400ms after the last keystroke before updating the URL
  useEffect(() => {
    if (searchInput.trim() === search) return
    const timer = setTimeout(() => updateParams({ search: searchInput.trim() }), 400)
    return () => clearTimeout(timer)
  }, [searchInput])

  // Fetch products whenever the URL filters change
  useEffect(() => {
    let ignore = false // ignore the response if a newer request has replaced this one

    const fetchProducts = async () => {
      setLoading(true)
      setError('')

      const params = { page, limit: PAGE_SIZE }
      if (search) params.search = search
      if (category) params.category = category
      if (sort) params.sort = sort

      try {
        const { data } = await api.get('/products', { params })
        if (ignore) return
        setProducts(data.products)
        setTotal(data.total)
        setPages(data.pages)
      } catch (err) {
        if (ignore) return
        setError(
          err.response?.data?.message || 'Could not load products. Is the backend running?'
        )
      } finally {
        if (!ignore) setLoading(false)
      }
    }

    fetchProducts()
    return () => {
      ignore = true
    }
  }, [search, category, sort, page, reloadKey])

  const hasFilters = !!(search || category || sort)

  const clearFilters = () => {
    setSearchInput('')
    setSearchParams({})
  }

  const goToPage = (newPage) => {
    updateParams({ page: newPage > 1 ? String(newPage) : '' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">

      {/* Header */}
      <h1 className="text-3xl font-bold text-white mb-8">All Products</h1>

      {/* Search + Filter + Sort Bar */}
      <div className="flex flex-col md:flex-row gap-4 mb-8">

        {/* Search */}
        <input
          type="text"
          placeholder="Search products..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white placeholder-zinc-500 focus:outline-none focus:border-pink-500"
        />

        {/* Category Filter */}
        <select
          value={category}
          onChange={(e) => updateParams({ category: e.target.value })}
          className="bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-pink-500"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>

        {/* Sort */}
        <select
          value={sort}
          onChange={(e) => updateParams({ sort: e.target.value })}
          className="bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-pink-500"
        >
          <option value="">Newest</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
        </select>

      </div>

      {/* Loading */}
      {loading && (
        <div className="text-center py-20 text-zinc-400 text-lg">Loading products...</div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="text-center py-20">
          <p className="text-red-400 text-lg mb-4">{error}</p>
          <button
            onClick={() => setReloadKey((k) => k + 1)}
            className="bg-pink-600 hover:bg-pink-700 text-white px-6 py-2 rounded-full text-sm transition"
          >
            Try again
          </button>
        </div>
      )}

      {/* Results */}
      {!loading && !error && (
        <>
          <div className="flex items-center justify-between mb-4">
            <p className="text-zinc-500 text-sm">
              {total} {total === 1 ? 'product' : 'products'} found
            </p>
            {hasFilters && (
              <button onClick={clearFilters} className="text-pink-400 hover:underline text-sm">
                Clear filters
              </button>
            )}
          </div>

          {products.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          ) : (
            <div className="text-center py-20 text-zinc-400">
              <p className="mb-4">
                {hasFilters ? 'No products match your search.' : 'No products available yet.'}
              </p>
              {hasFilters && (
                <button
                  onClick={clearFilters}
                  className="bg-pink-600 hover:bg-pink-700 text-white px-6 py-2 rounded-full text-sm transition"
                >
                  Clear filters
                </button>
              )}
            </div>
          )}

          {/* Pagination */}
          {pages > 1 && (
            <div className="flex items-center justify-center gap-4 mt-10">
              <button
                onClick={() => goToPage(page - 1)}
                disabled={page <= 1}
                className="px-4 py-2 rounded-full text-sm bg-zinc-800 text-white hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                ← Previous
              </button>
              <span className="text-zinc-400 text-sm">
                Page {page} of {pages}
              </span>
              <button
                onClick={() => goToPage(page + 1)}
                disabled={page >= pages}
                className="px-4 py-2 rounded-full text-sm bg-zinc-800 text-white hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}

    </div>
  )
}

export default Products