import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'

const emptyForm = {
  name: '',
  price: '',
  category: '',
  description: '',
  stock: '',
  images: '', 
}

const ManageProducts = () => {
  const navigate = useNavigate()

  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [message, setMessage] = useState(null) 

  const [showForm, setShowForm] = useState(false)
  const [editProduct, setEditProduct] = useState(null)
  const [formData, setFormData] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')

  // Load products and categories from the API
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [productsRes, categoriesRes] = await Promise.all([
          api.get('/products', { params: { limit: 50 } }),
          api.get('/categories'),
        ])
        setProducts(productsRes.data.products)
        setCategories(categoriesRes.data.categories)
      } catch (err) {
        setLoadError(
          err.response?.data?.message || 'Could not load products. Is the backend running?'
        )
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const openAddForm = () => {
    setMessage(null)
    setEditProduct(null)
    setFormData(emptyForm)
    setShowForm(true)
  }

  const handleEdit = (product) => {
    setMessage(null)
    setEditProduct(product)
    setFormData({
      name: product.name,
      price: product.price,
      category: product.category?._id || '',
      description: product.description,
      stock: product.stock,
      images: product.images.join('\n'),
    })
    setShowForm(true)
  }

  const closeForm = () => {
    setShowForm(false)
    setEditProduct(null)
    setFormData(emptyForm)
  }

  const handleDelete = async (product) => {
    if (!confirm(`Delete "${product.name}"? This cannot be undone.`)) return

    setMessage(null)
    try {
      await api.delete(`/products/${product._id}`)
      setProducts(products.filter((p) => p._id !== product._id))
      setMessage({ type: 'success', text: 'Product deleted' })
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Could not delete the product',
      })
    }
  }

  const handleSubmit = async () => {
    setMessage(null)

    // Frontend validation (the backend validates again)
    const images = formData.images
      .split('\n')
      .map((url) => url.trim())
      .filter(Boolean)
    const price = Number(formData.price)
    const stock = formData.stock === '' ? 0 : Number(formData.stock)

    if (!formData.name.trim() || formData.price === '' || !formData.category || !formData.description.trim()) {
      setMessage({ type: 'error', text: 'Name, price, category and description are required' })
      return
    }
    if (images.length === 0) {
      setMessage({ type: 'error', text: 'Add at least one image URL' })
      return
    }
    if (Number.isNaN(price) || price < 0) {
      setMessage({ type: 'error', text: 'Price must be a number, 0 or more' })
      return
    }
    if (!Number.isInteger(stock) || stock < 0) {
      setMessage({ type: 'error', text: 'Stock must be a whole number, 0 or more' })
      return
    }

    const payload = {
      name: formData.name.trim(),
      description: formData.description.trim(),
      price,
      images,
      category: formData.category,
      stock,
    }

    setSaving(true)
    try {
      if (editProduct) {
        const { data } = await api.put(`/products/${editProduct._id}`, payload)
        setProducts(products.map((p) => (p._id === editProduct._id ? data.product : p)))
        setMessage({ type: 'success', text: 'Product updated' })
      } else {
        const { data } = await api.post('/products', payload)
        setProducts([data.product, ...products])
        setMessage({ type: 'success', text: 'Product added' })
      }
      closeForm()
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Could not save the product',
      })
    } finally {
      setSaving(false)
    }
  }

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  )

  if (loading) {
    return <div className="max-w-7xl mx-auto px-4 py-10 text-zinc-400">Loading products...</div>
  }

  if (loadError) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded-lg">
          {loadError}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">

      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white">Manage Products</h1>
          <p className="text-zinc-400 mt-1">{products.length} total products</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => navigate('/admin/dashboard')}
            className="text-zinc-400 hover:text-pink-400 transition text-sm"
          >
            ← Dashboard
          </button>
          <button
            onClick={openAddForm}
            className="bg-pink-600 hover:bg-pink-700 text-white px-5 py-2 rounded-full text-sm transition"
          >
            + Add Product
          </button>
        </div>
      </div>

      {/* Success / error message */}
      {message && (
        <div
          className={`px-4 py-2 rounded-lg mb-6 text-sm border ${
            message.type === 'success'
              ? 'bg-green-500/10 border-green-500 text-green-400'
              : 'bg-red-500/10 border-red-500 text-red-400'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Add/Edit Form */}
      {showForm && (
        <div className="bg-zinc-900 border border-zinc-700 rounded-2xl p-6 mb-8">
          <h2 className="text-white font-semibold mb-4">
            {editProduct ? 'Edit Product' : 'Add New Product'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-zinc-400 text-sm mb-1 block">Name *</label>
              <input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-pink-500"
                placeholder="Product name"
              />
            </div>
            <div>
              <label className="text-zinc-400 text-sm mb-1 block">Price *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-pink-500"
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="text-zinc-400 text-sm mb-1 block">Category *</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-pink-500"
              >
                <option value="">Select a category</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-zinc-400 text-sm mb-1 block">Stock</label>
              <input
                type="number"
                min="0"
                step="1"
                value={formData.stock}
                onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-pink-500"
                placeholder="0"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-zinc-400 text-sm mb-1 block">Description *</label>
              <textarea
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-pink-500"
                placeholder="Product description"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-zinc-400 text-sm mb-1 block">
                Image URLs * (one per line)
              </label>
              <textarea
                rows={3}
                value={formData.images}
                onChange={(e) => setFormData({ ...formData, images: e.target.value })}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-pink-500"
                placeholder="https://example.com/image.jpg"
              />
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="bg-pink-600 hover:bg-pink-700 disabled:opacity-60 disabled:cursor-not-allowed text-white px-6 py-2 rounded-full text-sm transition"
            >
              {saving ? 'Saving...' : editProduct ? 'Save Changes' : 'Add Product'}
            </button>
            <button
              onClick={closeForm}
              disabled={saving}
              className="border border-zinc-700 text-zinc-400 hover:text-white px-6 py-2 rounded-full text-sm transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Search */}
      <input
        type="text"
        placeholder="Search products..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white placeholder-zinc-500 focus:outline-none focus:border-pink-500 mb-6"
      />

      {/* Table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-x-auto">
        <table className="w-full text-sm text-zinc-400">
          <thead>
            <tr className="border-b border-zinc-800 text-zinc-500 text-left bg-zinc-800/50">
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
                  {products.length === 0
                    ? 'No products yet. Click "+ Add Product" to create one.'
                    : 'No products match your search.'}
                </td>
              </tr>
            )}
            {filtered.map((p) => (
              <tr key={p._id} className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="bg-white rounded-lg p-1 w-10 h-10 flex items-center justify-center shrink-0">
                      <img src={p.images[0]} alt={p.name} className="h-full object-contain" />
                    </div>
                    <span className="text-white line-clamp-1 max-w-xs">{p.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3">{p.category?.name}</td>
                <td className="px-4 py-3 text-pink-400">${p.price}</td>
                <td className={`px-4 py-3 ${p.stock === 0 ? 'text-red-400' : p.stock <= 5 ? 'text-yellow-400' : ''}`}>
                  {p.stock === 0 ? 'Out of stock' : p.stock}
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEdit(p)}
                      className="text-xs bg-zinc-700 hover:bg-zinc-600 text-white px-3 py-1 rounded-full transition"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(p)}
                      className="text-xs bg-red-900/40 hover:bg-red-700 text-red-400 hover:text-white px-3 py-1 rounded-full transition"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </div>
  )
}

export default ManageProducts