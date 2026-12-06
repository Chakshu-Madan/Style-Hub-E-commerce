import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts'

const COLORS = ['#ec4899', '#f97316', '#8b5cf6', '#06b6d4', '#10b981']
const LOW_STOCK_LIMIT = 5

const Dashboard = () => {
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await api.get('/products', { params: { limit: 50 } })
        setItems(res.data.products)
      } catch (err) {
        setError(
          err.response?.data?.message || 'Could not load data. Is the backend running?'
        )
      } finally {
        setLoading(false)
      }
    }
    fetchProducts()
  }, [])

  if (loading) {
    return <div className="max-w-7xl mx-auto px-4 py-10 text-zinc-400">Loading dashboard...</div>
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded-lg">
          {error}
        </div>
      </div>
    )
  }

  // Chart data
  const categoryName = (p) => p.category?.name || 'Uncategorised'

  const categoryCounts = items.reduce((acc, p) => {
    const name = categoryName(p)
    acc[name] = (acc[name] || 0) + 1
    return acc
  }, {})

  const pieData = Object.entries(categoryCounts).map(([name, value]) => ({ name, value }))

  const barData = Object.entries(categoryCounts).map(([name, value]) => ({
    category: name,
    products: value,
  }))

  const avgPriceByCategory = items.reduce((acc, p) => {
    const name = categoryName(p)
    if (!acc[name]) acc[name] = { total: 0, count: 0 }
    acc[name].total += p.price
    acc[name].count += 1
    return acc
  }, {})

  const priceData = Object.entries(avgPriceByCategory).map(([name, val]) => ({
    category: name,
    avgPrice: parseFloat((val.total / val.count).toFixed(2)),
  }))

  const totalProducts = items.length
  const avgPrice = items.length
    ? (items.reduce((s, p) => s + p.price, 0) / items.length).toFixed(2)
    : '0.00'
  const outOfStock = items.filter((p) => p.stock === 0).length
  const lowStock = items.filter((p) => p.stock > 0 && p.stock <= LOW_STOCK_LIMIT).length

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">Admin Dashboard</h1>
        <p className="text-zinc-400 mt-1">Welcome back, Admin. Here's your store overview.</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
          <p className="text-zinc-400 text-sm">Total Products</p>
          <p className="text-3xl font-bold text-white mt-1">{totalProducts}</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
          <p className="text-zinc-400 text-sm">Categories</p>
          <p className="text-3xl font-bold text-white mt-1">{pieData.length}</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
          <p className="text-zinc-400 text-sm">Avg. Price</p>
          <p className="text-3xl font-bold text-pink-400 mt-1">${avgPrice}</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
          <p className="text-zinc-400 text-sm">Out of Stock</p>
          <p className="text-3xl font-bold text-red-400 mt-1">{outOfStock}</p>
          <p className="text-yellow-400 text-sm">{lowStock} low on stock (≤ {LOW_STOCK_LIMIT})</p>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">

        {/* Bar Chart */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
          <h2 className="text-white font-semibold mb-4">Products per Category</h2>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={barData}>
              <XAxis dataKey="category" tick={{ fill: '#a1a1aa', fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fill: '#a1a1aa', fontSize: 11 }} />
              <Tooltip
                contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: 8 }}
                labelStyle={{ color: '#fff' }}
              />
              <Bar dataKey="products" fill="#ec4899" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Pie Chart */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
          <h2 className="text-white font-semibold mb-4">Category Distribution</h2>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                outerRadius={90}
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                labelLine={false}
              >
                {pieData.map((_, index) => (
                  <Cell key={index} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Legend wrapperStyle={{ color: '#a1a1aa', fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

      </div>

      {/* Bar Chart 2 - Avg Price */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 mb-6">
        <h2 className="text-white font-semibold mb-4">Average Price by Category</h2>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={priceData}>
            <XAxis dataKey="category" tick={{ fill: '#a1a1aa', fontSize: 11 }} />
            <YAxis tick={{ fill: '#a1a1aa', fontSize: 11 }} />
            <Tooltip
              contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: 8 }}
              labelStyle={{ color: '#fff' }}
            />
            <Bar dataKey="avgPrice" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Product Table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-white font-semibold">Latest Products</h2>
          <button
            onClick={() => navigate('/admin/products')}
            className="text-sm text-pink-400 hover:underline"
          >
            Manage Products →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-zinc-400">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-500 text-left">
                <th className="pb-3 pr-4">Product</th>
                <th className="pb-3 pr-4">Category</th>
                <th className="pb-3 pr-4">Price</th>
                <th className="pb-3">Stock</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-zinc-500">
                    No products yet.
                  </td>
                </tr>
              )}
              {items.slice(0, 8).map((p) => (
                <tr key={p._id} className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition">
                  <td className="py-3 pr-4 text-white line-clamp-1 max-w-xs">{p.name}</td>
                  <td className="py-3 pr-4">{categoryName(p)}</td>
                  <td className="py-3 pr-4 text-pink-400">${p.price}</td>
                  <td className={`py-3 ${p.stock === 0 ? 'text-red-400' : ''}`}>
                    {p.stock === 0 ? 'Out of stock' : p.stock}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  )
}

export default Dashboard