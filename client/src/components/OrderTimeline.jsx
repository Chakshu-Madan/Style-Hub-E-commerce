import { formatDateTime } from '../utils/format'

const STEPS = ['placed', 'confirmed', 'shipped', 'delivered']

// Shows Placed -> Confirmed -> Shipped -> Delivered, or a "cancelled" notice
const OrderTimeline = ({ order }) => {
  const dateOf = (status) =>
    order.statusHistory?.find((h) => h.status === status)?.at

  if (order.orderStatus === 'cancelled') {
    return (
      <div className="bg-red-500/10 border border-red-500/40 rounded-xl px-4 py-3 text-sm text-red-300">
        This order was cancelled on {formatDateTime(order.cancelledAt || dateOf('cancelled'))}.
        {order.paymentStatus === 'refunded' && ' Your payment has been refunded (simulated).'}
      </div>
    )
  }

  const currentIndex = STEPS.indexOf(order.orderStatus)

  return (
    <ol className="grid grid-cols-4 gap-2">
      {STEPS.map((step, index) => {
        const done = index <= currentIndex
        return (
          <li key={step} className="flex flex-col items-center text-center">
            <div className="flex items-center w-full">
              <div className={`h-0.5 flex-1 ${index === 0 ? 'opacity-0' : done ? 'bg-pink-500' : 'bg-zinc-700'}`} />
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
                  done ? 'bg-pink-600 text-white' : 'bg-zinc-800 text-zinc-500 border border-zinc-700'
                }`}
              >
                {done ? '✓' : index + 1}
              </div>
              <div className={`h-0.5 flex-1 ${index === STEPS.length - 1 ? 'opacity-0' : index < currentIndex ? 'bg-pink-500' : 'bg-zinc-700'}`} />
            </div>
            <p className={`mt-2 text-xs sm:text-sm capitalize ${done ? 'text-white' : 'text-zinc-500'}`}>
              {step}
            </p>
            <p className="text-[11px] text-zinc-500 hidden sm:block min-h-4">
              {done ? formatDateTime(dateOf(step)) : ''}
            </p>
          </li>
        )
      })}
    </ol>
  )
}

export default OrderTimeline
