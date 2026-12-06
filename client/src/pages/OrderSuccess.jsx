import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../services/api'
import { getErrorMessage } from '../utils/apiError'
import { money, PAYMENT_LABELS } from '../utils/format'
import StatusBadge from '../components/StatusBadge'

const OrderSuccess = () => {
  const { id } = useParams()
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get(`/orders/${id}`)
      .then((res) => setOrder(res.data.order))
      .catch((err) => setError(getErrorMessage(err, 'Could not load your order')))
  }, [id])

  if (error) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded-lg">{error}</div>
      </div>
    )
  }
  if (!order) return <div className="max-w-2xl mx-auto px-4 py-12 text-zinc-400">Loading...</div>

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 text-center">
      <div className="w-20 h-20 rounded-full bg-green-500/10 border border-green-500 text-green-400 flex items-center justify-center text-4xl mx-auto">
        ✓
      </div>
      <h1 className="text-3xl font-bold text-white mt-6">Thank you! Your order is placed.</h1>
      <p className="text-zinc-400 mt-2">
        Order number <span className="text-pink-400 font-semibold">{order.orderNumber}</span>
      </p>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 mt-8 text-left text-sm text-zinc-400 flex flex-col gap-3">
        <div className="flex justify-between items-center">
          <span>Payment</span>
          <span className="text-white flex items-center gap-2">
            {PAYMENT_LABELS[order.paymentMethod]} <StatusBadge status={order.paymentStatus} />
          </span>
        </div>
        {order.paymentReference && (
          <div className="flex justify-between">
            <span>Test transaction ID</span>
            <span className="text-white">{order.paymentReference}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span>Items</span>
          <span className="text-white">{order.items.reduce((n, i) => n + i.quantity, 0)}</span>
        </div>
        <div className="flex justify-between">
          <span>Deliver to</span>
          <span className="text-white text-right">
            {order.shippingAddress.fullName}, {order.shippingAddress.city}
          </span>
        </div>
        <div className="flex justify-between border-t border-zinc-700 pt-3 text-base">
          <span className="text-white font-bold">Total</span>
          <span className="text-white font-bold">{money(order.totalPrice)}</span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-center mt-8">
        <Link to={`/orders/${order._id}`} className="bg-pink-600 hover:bg-pink-700 text-white px-6 py-2.5 rounded-full transition">
          Track this order
        </Link>
        <Link to="/products" className="border border-zinc-700 text-zinc-300 hover:text-white px-6 py-2.5 rounded-full transition">
          Continue shopping
        </Link>
      </div>
    </div>
  )
}

export default OrderSuccess
