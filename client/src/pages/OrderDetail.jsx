import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../services/api'
import { getErrorMessage } from '../utils/apiError'
import { money, formatDateTime, PAYMENT_LABELS } from '../utils/format'
import StatusBadge from '../components/StatusBadge'
import OrderTimeline from '../components/OrderTimeline'

const CANCELLABLE = ['placed', 'confirmed']

const OrderDetail = () => {
  const { id } = useParams()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState(null)
  const [cancelling, setCancelling] = useState(false)

  useEffect(() => {
    api
      .get(`/orders/${id}`)
      .then((res) => setOrder(res.data.order))
      .catch((err) => setError(getErrorMessage(err, 'Could not load this order')))
      .finally(() => setLoading(false))
  }, [id])

  const handleCancel = async () => {
    if (!confirm('Cancel this order? This cannot be undone.')) return
    setCancelling(true)
    setMessage(null)
    try {
      const { data } = await api.patch(`/orders/${id}/cancel`)
      setOrder(data.order)
      setMessage({ type: 'success', text: 'Your order has been cancelled.' })
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err, 'Could not cancel the order') })
    } finally {
      setCancelling(false)
    }
  }

  if (loading) return <div className="max-w-4xl mx-auto px-4 py-12 text-zinc-400">Loading order...</div>

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded-lg mb-4">{error}</div>
        <Link to="/orders" className="text-pink-400 hover:underline">← Back to my orders</Link>
      </div>
    )
  }

  const a = order.shippingAddress

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <Link to="/orders" className="text-sm text-zinc-400 hover:text-pink-400">← My orders</Link>

      <div className="flex flex-wrap items-center justify-between gap-3 mt-3 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">{order.orderNumber}</h1>
          <p className="text-zinc-500 text-sm">Placed on {formatDateTime(order.createdAt)}</p>
        </div>
        <StatusBadge status={order.orderStatus} />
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

      {/* Tracking */}
      <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 mb-6">
        <h2 className="text-white font-semibold mb-5">Order tracking</h2>
        <OrderTimeline order={order} />
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 text-sm text-zinc-300">
          <h2 className="text-white font-semibold mb-3">Delivery address</h2>
          <p className="text-white">{a.fullName}</p>
          <p>{a.line1}{a.line2 ? `, ${a.line2}` : ''}</p>
          <p>{a.city}, {a.state} - {a.postalCode}</p>
          <p className="text-zinc-500 mt-1">Phone: {a.phone}</p>
        </section>

        <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 text-sm text-zinc-300">
          <h2 className="text-white font-semibold mb-3">Payment</h2>
          <p>{PAYMENT_LABELS[order.paymentMethod]}</p>
          <p className="mt-2"><StatusBadge status={order.paymentStatus} /></p>
          {order.paymentReference && <p className="text-zinc-500 mt-2">Test transaction: {order.paymentReference}</p>}
        </section>
      </div>

      {/* Items */}
      <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
        <h2 className="text-white font-semibold mb-4">Items</h2>
        <ul className="flex flex-col gap-4">
          {order.items.map((item) => (
            <li key={item.product} className="flex gap-4 items-center">
              <div className="bg-white rounded-lg p-1 w-14 h-14 flex items-center justify-center shrink-0">
                <img src={item.image} alt={item.name} className="h-full object-contain" />
              </div>
              <div className="flex-1 min-w-0">
                <Link to={`/products/${item.product}`} className="text-white text-sm line-clamp-2 hover:text-pink-400">
                  {item.name}
                </Link>
                <p className="text-zinc-500 text-xs">{item.quantity} × {money(item.price)}</p>
              </div>
              <p className="text-white font-medium">{money(item.price * item.quantity)}</p>
            </li>
          ))}
        </ul>

        <div className="flex flex-col gap-2 text-sm text-zinc-400 border-t border-zinc-700 mt-5 pt-4">
          <div className="flex justify-between"><span>Items</span><span>{money(order.itemsPrice)}</span></div>
          <div className="flex justify-between"><span>Shipping</span><span>{order.shippingPrice === 0 ? 'Free' : money(order.shippingPrice)}</span></div>
          <div className="flex justify-between"><span>Tax</span><span>{money(order.taxPrice)}</span></div>
          <div className="flex justify-between text-white font-bold text-base pt-2">
            <span>Total</span><span>{money(order.totalPrice)}</span>
          </div>
        </div>
      </section>

      {CANCELLABLE.includes(order.orderStatus) && (
        <button
          onClick={handleCancel}
          disabled={cancelling}
          className="mt-6 border border-red-500/60 text-red-400 hover:bg-red-500/10 px-6 py-2 rounded-full text-sm transition disabled:opacity-50"
        >
          {cancelling ? 'Cancelling...' : 'Cancel order'}
        </button>
      )}
    </div>
  )
}

export default OrderDetail
