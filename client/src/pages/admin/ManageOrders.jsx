import { Fragment, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../services/api'
import { getErrorMessage } from '../../utils/apiError'
import { money, formatDate, PAYMENT_LABELS } from '../../utils/format'
import StatusBadge from '../../components/StatusBadge'

const STATUSES = ['placed', 'confirmed', 'shipped', 'delivered', 'cancelled']

// Same rules as the server (the server enforces them again)
const NEXT = {
  placed: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
}

const ManageOrders = () => {
  const [orders, setOrders] = useState([])
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState(null)
  const [busyId, setBusyId] = useState('')
  const [openId, setOpenId] = useState('')

  useEffect(() => {
    api
      .get('/admin/orders', { params: { page, limit: 10, status, search } })
      .then((res) => {
        setOrders(res.data.orders)
        setPages(res.data.pages)
        setTotal(res.data.total)
        setError('')
      })
      .catch((err) => setError(getErrorMessage(err, 'Could not load orders')))
      .finally(() => setLoading(false))
  }, [page, status, search])

  const handleStatusChange = async (order, newStatus) => {
    if (!newStatus) return
    if (newStatus === 'cancelled' && !confirm(`Cancel order ${order.orderNumber}? Stock will be returned.`)) return

    setBusyId(order._id)
    setMessage(null)
    try {
      const { data } = await api.patch(`/admin/orders/${order._id}/status`, { status: newStatus })
      setOrders((list) => list.map((o) => (o._id === order._id ? data.order : o)))
      setMessage({ type: 'success', text: `${order.orderNumber} is now "${newStatus}"` })
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err, 'Could not update the order') })
    } finally {
      setBusyId('')
    }
  }

  // Each filter/page change shows the loading row, then the effect above refetches
  const goToPage = (n) => {
    setLoading(true)
    setPage(n)
  }

  const handleStatusFilter = (value) => {
    setLoading(true)
    setPage(1)
    setStatus(value)
  }

  const applySearch = (e) => {
    e.preventDefault()
    setLoading(true)
    setPage(1)
    setSearch(searchInput.trim())
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white">Manage Orders</h1>
          <p className="text-zinc-400 mt-1">{total} order{total === 1 ? '' : 's'}</p>
        </div>
        <Link to="/admin/dashboard" className="text-zinc-400 hover:text-pink-400 transition text-sm">← Dashboard</Link>
      </div>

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

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <form onSubmit={applySearch} className="flex flex-1 gap-2">
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by order number (e.g. SH-)"
            className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white placeholder-zinc-500 focus:outline-none focus:border-pink-500"
          />
          <button type="submit" className="bg-pink-600 hover:bg-pink-700 text-white px-5 rounded-lg text-sm transition">Search</button>
        </form>
        <select
          value={status}
          onChange={(e) => handleStatusFilter(e.target.value)}
          className="bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-pink-500"
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s} className="capitalize">{s}</option>)}
        </select>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded-lg mb-6">{error}</div>}

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-x-auto">
        <table className="w-full text-sm text-zinc-400">
          <thead>
            <tr className="border-b border-zinc-800 text-zinc-500 text-left bg-zinc-800/50">
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Update status</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-zinc-500">Loading orders...</td></tr>
            )}
            {!loading && orders.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-zinc-500">No orders found.</td></tr>
            )}
            {!loading && orders.map((o) => (
              <Fragment key={o._id}>
                <tr className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition">
                  <td className="px-4 py-3">
                    <button onClick={() => setOpenId(openId === o._id ? '' : o._id)} className="text-pink-400 hover:underline text-left">
                      {o.orderNumber}
                    </button>
                    <p className="text-xs text-zinc-500">{formatDate(o.createdAt)}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-white">{o.user?.name || 'Deleted user'}</p>
                    <p className="text-xs text-zinc-500">{o.user?.email}</p>
                  </td>
                  <td className="px-4 py-3 text-white">{money(o.totalPrice)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={o.paymentStatus} />
                    <p className="text-xs text-zinc-500 mt-1">{o.paymentMethod === 'cod' ? 'COD' : 'Mock online'}</p>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={o.orderStatus} /></td>
                  <td className="px-4 py-3">
                    {NEXT[o.orderStatus].length === 0 ? (
                      <span className="text-zinc-600 text-xs">Final</span>
                    ) : (
                      <select
                        value=""
                        disabled={busyId === o._id}
                        onChange={(e) => handleStatusChange(o, e.target.value)}
                        className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-white text-xs focus:outline-none focus:border-pink-500 disabled:opacity-50"
                      >
                        <option value="">Change to...</option>
                        {NEXT[o.orderStatus].map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    )}
                  </td>
                </tr>
                {openId === o._id && (
                  <tr className="border-b border-zinc-800/50 bg-zinc-800/20">
                    <td colSpan={6} className="px-4 py-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-zinc-400">
                        <div>
                          <p className="text-zinc-300 font-medium mb-1">Items</p>
                          {o.items.map((i) => (
                            <p key={i.product}>{i.quantity} × {i.name} — {money(i.price * i.quantity)}</p>
                          ))}
                          <p className="mt-1">Shipping {money(o.shippingPrice)} · Tax {money(o.taxPrice)}</p>
                        </div>
                        <div>
                          <p className="text-zinc-300 font-medium mb-1">Deliver to</p>
                          <p>{o.shippingAddress.fullName} ({o.shippingAddress.phone})</p>
                          <p>{o.shippingAddress.line1}{o.shippingAddress.line2 ? `, ${o.shippingAddress.line2}` : ''}</p>
                          <p>{o.shippingAddress.city}, {o.shippingAddress.state} - {o.shippingAddress.postalCode}</p>
                          <p className="mt-1">{PAYMENT_LABELS[o.paymentMethod]}</p>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-6 text-sm">
          <button onClick={() => goToPage(page - 1)} disabled={page === 1} className="px-4 py-1.5 rounded-full border border-zinc-700 text-zinc-300 disabled:opacity-40">Previous</button>
          <span className="text-zinc-400">Page {page} of {pages}</span>
          <button onClick={() => goToPage(page + 1)} disabled={page === pages} className="px-4 py-1.5 rounded-full border border-zinc-700 text-zinc-300 disabled:opacity-40">Next</button>
        </div>
      )}
    </div>
  )
}

export default ManageOrders
