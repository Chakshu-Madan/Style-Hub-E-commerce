import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { getErrorMessage } from '../utils/apiError'
import { money, formatDate } from '../utils/format'
import StatusBadge from '../components/StatusBadge'

const MyOrders = () => {
  const [orders, setOrders] = useState([])
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/orders/my-orders', { params: { page, limit: 10 } })
      .then((res) => {
        setOrders(res.data.orders)
        setPages(res.data.pages)
        setError('')
      })
      .catch((err) => setError(getErrorMessage(err, 'Could not load your orders')))
      .finally(() => setLoading(false))
  }, [page])

  if (loading) return <div className="max-w-5xl mx-auto px-4 py-12 text-zinc-400">Loading your orders...</div>

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-white mb-8">My Orders</h1>

      {error && (
        <div className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded-lg mb-6">{error}</div>
      )}

      {!error && orders.length === 0 && (
        <div className="text-center py-16">
          <span className="text-6xl">📦</span>
          <p className="text-zinc-400 mt-4 mb-6">You haven't placed any orders yet.</p>
          <Link to="/products" className="bg-pink-600 hover:bg-pink-700 text-white px-6 py-2.5 rounded-full transition">
            Start shopping
          </Link>
        </div>
      )}

      <div className="flex flex-col gap-4">
        {orders.map((order) => (
          <Link
            key={order._id}
            to={`/orders/${order._id}`}
            className="bg-zinc-900 border border-zinc-800 hover:border-pink-500 rounded-2xl p-5 transition block"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <p className="text-white font-semibold">{order.orderNumber}</p>
                <p className="text-zinc-500 text-xs">Placed on {formatDate(order.createdAt)}</p>
              </div>
              <StatusBadge status={order.orderStatus} />
            </div>

            <div className="flex items-center gap-2 mb-3">
              {order.items.slice(0, 4).map((item) => (
                <div key={item.product} className="bg-white rounded-lg p-1 w-12 h-12 flex items-center justify-center">
                  <img src={item.image} alt={item.name} className="h-full object-contain" />
                </div>
              ))}
              {order.items.length > 4 && <span className="text-zinc-500 text-sm">+{order.items.length - 4} more</span>}
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-zinc-400">
                {order.items.reduce((n, i) => n + i.quantity, 0)} item(s)
              </span>
              <span className="text-white font-bold">{money(order.totalPrice)}</span>
            </div>
          </Link>
        ))}
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-8 text-sm">
          <button
            onClick={() => setPage(page - 1)}
            disabled={page === 1}
            className="px-4 py-1.5 rounded-full border border-zinc-700 text-zinc-300 disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-zinc-400">Page {page} of {pages}</span>
          <button
            onClick={() => setPage(page + 1)}
            disabled={page === pages}
            className="px-4 py-1.5 rounded-full border border-zinc-700 text-zinc-300 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  )
}

export default MyOrders
