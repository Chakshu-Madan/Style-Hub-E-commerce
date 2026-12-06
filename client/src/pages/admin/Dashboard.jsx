import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../services/api'
import { getErrorMessage } from '../../utils/apiError'
import { money, formatDate } from '../../utils/format'
import StatusBadge from '../../components/StatusBadge'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line, CartesianGrid,
} from 'recharts'

const COLORS = ['#ec4899', '#f97316', '#8b5cf6', '#06b6d4', '#10b981']
const STATUS_COLORS = {
  placed: '#3b82f6',
  confirmed: '#06b6d4',
  shipped: '#8b5cf6',
  delivered: '#10b981',
  cancelled: '#ef4444',
}
const tooltipStyle = {
  contentStyle: { backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: 8 },
  labelStyle: { color: '#fff' },
}

const StatCard = ({ label, value, valueClass = 'text-white', note, noteClass = 'text-zinc-500' }) => (
  <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
    <p className="text-zinc-400 text-sm">{label}</p>
    <p className={`text-3xl font-bold mt-1 ${valueClass}`}>{value}</p>
    {note && <p className={`text-sm ${noteClass}`}>{note}</p>}
  </div>
)

const Dashboard = () => {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setStats(res.data.stats))
      .catch((err) => setError(getErrorMessage(err, 'Could not load the dashboard')))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return <div className="max-w-7xl mx-auto px-4 py-10 text-zinc-400">Loading dashboard...</div>
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded-lg">{error}</div>
      </div>
    )
  }

  const salesData = stats.salesByDay.map((d) => ({ ...d, day: d.date.slice(5) }))
  const statusData = stats.ordersByStatus.filter((s) => s.count > 0)

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white">Admin Dashboard</h1>
          <p className="text-zinc-400 mt-1">Live figures from your store database.</p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          <Link to="/admin/orders" className="bg-pink-600 hover:bg-pink-700 text-white px-4 py-2 rounded-full transition">Orders</Link>
          <Link to="/admin/products" className="border border-zinc-700 text-zinc-300 hover:text-white px-4 py-2 rounded-full transition">Products</Link>
          <Link to="/admin/categories" className="border border-zinc-700 text-zinc-300 hover:text-white px-4 py-2 rounded-full transition">Categories</Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <StatCard label="Total Sales" value={money(stats.totalRevenue)} valueClass="text-pink-400" note="Cancelled orders excluded" />
        <StatCard label="Total Orders" value={stats.totalOrders} note={`${stats.pendingOrders} waiting to be confirmed`} noteClass="text-yellow-400" />
        <StatCard label="Customers" value={stats.totalCustomers} />
        <StatCard
          label="Products"
          value={stats.totalProducts}
          note={`${stats.outOfStock} out of stock · ${stats.lowStock} low (≤ ${stats.lowStockLimit})`}
          noteClass={stats.outOfStock > 0 ? 'text-red-400' : 'text-zinc-500'}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 my-6">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
          <h2 className="text-white font-semibold mb-4">Sales, last 7 days</h2>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={salesData}>
              <CartesianGrid stroke="#27272a" />
              <XAxis dataKey="day" tick={{ fill: '#a1a1aa', fontSize: 11 }} />
              <YAxis tick={{ fill: '#a1a1aa', fontSize: 11 }} />
              <Tooltip {...tooltipStyle} formatter={(v) => money(v)} />
              <Line type="monotone" dataKey="sales" stroke="#ec4899" strokeWidth={2} dot />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
          <h2 className="text-white font-semibold mb-4">Orders by status</h2>
          {statusData.length === 0 ? (
            <p className="text-zinc-500 text-sm py-20 text-center">No orders yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={statusData} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={90}
                  label={({ name, value }) => `${name} (${value})`} labelLine={false}>
                  {statusData.map((s) => <Cell key={s.status} fill={STATUS_COLORS[s.status]} />)}
                </Pie>
                <Legend wrapperStyle={{ color: '#a1a1aa', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
          <h2 className="text-white font-semibold mb-4">Products per category</h2>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={stats.productsPerCategory}>
              <XAxis dataKey="name" tick={{ fill: '#a1a1aa', fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fill: '#a1a1aa', fontSize: 11 }} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {stats.productsPerCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
          <h2 className="text-white font-semibold mb-4">Best sellers</h2>
          {stats.topProducts.length === 0 ? (
            <p className="text-zinc-500 text-sm py-20 text-center">No sales yet.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {stats.topProducts.map((p, i) => (
                <li key={p._id} className="flex items-center gap-3 text-sm">
                  <span className="text-zinc-500 w-4">{i + 1}</span>
                  <span className="flex-1 text-white line-clamp-1">{p.name}</span>
                  <span className="text-zinc-400">{p.unitsSold} sold</span>
                  <span className="text-pink-400 w-20 text-right">{money(p.revenue)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Recent orders + low stock */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-white font-semibold">Recent orders</h2>
            <Link to="/admin/orders" className="text-sm text-pink-400 hover:underline">View all →</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-zinc-400">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-500 text-left">
                  <th className="pb-3 pr-4">Order</th>
                  <th className="pb-3 pr-4">Customer</th>
                  <th className="pb-3 pr-4">Total</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentOrders.length === 0 && (
                  <tr><td colSpan={4} className="py-6 text-center text-zinc-500">No orders yet.</td></tr>
                )}
                {stats.recentOrders.map((o) => (
                  <tr key={o._id} className="border-b border-zinc-800/50">
                    <td className="py-3 pr-4 text-white">
                      {o.orderNumber}
                      <p className="text-xs text-zinc-500">{formatDate(o.createdAt)}</p>
                    </td>
                    <td className="py-3 pr-4">{o.user?.name || 'Deleted user'}</td>
                    <td className="py-3 pr-4 text-pink-400">{money(o.totalPrice)}</td>
                    <td className="py-3"><StatusBadge status={o.orderStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-white font-semibold">Needs restocking</h2>
            <Link to="/admin/products" className="text-sm text-pink-400 hover:underline">Inventory →</Link>
          </div>
          {stats.lowStockProducts.length === 0 ? (
            <p className="text-zinc-500 text-sm">All products are well stocked.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {stats.lowStockProducts.map((p) => (
                <li key={p._id} className="flex items-center gap-3 text-sm">
                  <div className="bg-white rounded-md p-0.5 w-9 h-9 flex items-center justify-center shrink-0">
                    <img src={p.images[0]} alt={p.name} className="h-full object-contain" />
                  </div>
                  <span className="flex-1 text-white line-clamp-1">{p.name}</span>
                  <span className={p.stock === 0 ? 'text-red-400' : 'text-yellow-400'}>
                    {p.stock === 0 ? 'Out' : p.stock}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

    </div>
  )
}

export default Dashboard
