import { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import api from '../services/api'
import { fetchCart } from '../store/slices/cartSlice'
import { getErrorMessage } from '../utils/apiError'
import { money } from '../utils/format'
import AddressForm from '../components/AddressForm'

const Checkout = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const [addresses, setAddresses] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [selectedId, setSelectedId] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('mock_card')
  const [simulate, setSimulate] = useState('success')

  const [placing, setPlacing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      try {
        const [addressRes, summaryRes] = await Promise.all([
          api.get('/addresses'),
          api.get('/orders/summary'),
        ])
        setAddresses(addressRes.data.addresses)
        setSummary(summaryRes.data.summary)
        const def = addressRes.data.addresses.find((a) => a.isDefault) || addressRes.data.addresses[0]
        if (def) setSelectedId(def._id)
        else setShowForm(true)
      } catch (err) {
        setLoadError(getErrorMessage(err, 'Could not load checkout'))
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const handleAddAddress = async (data) => {
    try {
      const res = await api.post('/addresses', data)
      const listRes = await api.get('/addresses')
      setAddresses(listRes.data.addresses)
      setSelectedId(res.data.address._id)
      setShowForm(false)
      setError('')
    } catch (err) {
      throw new Error(getErrorMessage(err, 'Could not save the address'), { cause: err })
    }
  }

  const handlePlaceOrder = async () => {
    if (!selectedId) {
      setError('Please select or add a delivery address')
      return
    }
    setPlacing(true)
    setError('')
    try {
      const body = { addressId: selectedId, paymentMethod }
      if (paymentMethod === 'mock_card') body.simulatePayment = simulate
      const { data } = await api.post('/orders', body)
      dispatch(fetchCart()) // the server emptied the cart; refresh the badge
      navigate(`/order-success/${data.order._id}`, { replace: true })
    } catch (err) {
      setError(getErrorMessage(err, 'Could not place the order'))
      // Stock may have changed: show the latest summary
      api.get('/orders/summary').then((r) => setSummary(r.data.summary)).catch(() => {})
    } finally {
      setPlacing(false)
    }
  }

  if (loading) {
    return <div className="max-w-5xl mx-auto px-4 py-12 text-zinc-400">Loading checkout...</div>
  }

  if (loadError) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded-lg">{loadError}</div>
      </div>
    )
  }

  if (!summary || summary.items.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4">
        <span className="text-6xl">🛒</span>
        <h2 className="text-2xl font-bold text-white">Your cart is empty</h2>
        <Link to="/products" className="bg-pink-600 hover:bg-pink-700 text-white px-6 py-2.5 rounded-full transition">
          Browse Products
        </Link>
      </div>
    )
  }

  const radioCard = (active) =>
    `flex items-start gap-3 border rounded-xl p-4 cursor-pointer transition ${
      active ? 'border-pink-500 bg-pink-500/5' : 'border-zinc-700 hover:border-zinc-500'
    }`

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-white mb-8">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 flex flex-col gap-8">

          {/* 1. Address */}
          <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
            <h2 className="text-white font-bold text-lg mb-4">1. Delivery address</h2>

            <div className="flex flex-col gap-3">
              {addresses.map((a) => (
                <label key={a._id} className={radioCard(selectedId === a._id)}>
                  <input
                    type="radio"
                    name="address"
                    checked={selectedId === a._id}
                    onChange={() => setSelectedId(a._id)}
                    className="mt-1 accent-pink-600"
                  />
                  <div className="text-sm text-zinc-300">
                    <p className="text-white font-medium">
                      {a.fullName} {a.isDefault && <span className="ml-2 text-xs text-pink-400">Default</span>}
                    </p>
                    <p>{a.line1}{a.line2 ? `, ${a.line2}` : ''}</p>
                    <p>{a.city}, {a.state} - {a.postalCode}</p>
                    <p className="text-zinc-500">Phone: {a.phone}</p>
                  </div>
                </label>
              ))}
            </div>

            {showForm ? (
              <div className="mt-4">
                <AddressForm
                  onSubmit={handleAddAddress}
                  onCancel={addresses.length > 0 ? () => setShowForm(false) : undefined}
                  submitLabel="Save & use this address"
                />
              </div>
            ) : (
              <button onClick={() => setShowForm(true)} className="mt-4 text-sm text-pink-400 hover:underline">
                + Add a new address
              </button>
            )}
          </section>

          {/* 2. Payment (mock) */}
          <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
            <h2 className="text-white font-bold text-lg mb-4">2. Payment</h2>

            <div className="bg-yellow-500/10 border border-yellow-500/40 text-yellow-300 text-sm rounded-xl px-4 py-3 mb-4">
              <strong>TEST MODE:</strong> this is a simulated payment for a college project.
              No real money is charged and no card details are collected or stored.
            </div>

            <div className="flex flex-col gap-3">
              <label className={radioCard(paymentMethod === 'mock_card')}>
                <input type="radio" name="payment" checked={paymentMethod === 'mock_card'} onChange={() => setPaymentMethod('mock_card')} className="mt-1 accent-pink-600" />
                <div className="text-sm text-zinc-300">
                  <p className="text-white font-medium">Pay online (mock payment gateway)</p>
                  <p className="text-zinc-500">Choose the result you want to simulate.</p>
                </div>
              </label>

              {paymentMethod === 'mock_card' && (
                <div className="ml-8 flex flex-col gap-2 text-sm text-zinc-300">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="simulate" checked={simulate === 'success'} onChange={() => setSimulate('success')} className="accent-pink-600" />
                    Simulate a successful payment
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="simulate" checked={simulate === 'failure'} onChange={() => setSimulate('failure')} className="accent-pink-600" />
                    Simulate a failed payment
                  </label>
                </div>
              )}

              <label className={radioCard(paymentMethod === 'cod')}>
                <input type="radio" name="payment" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} className="mt-1 accent-pink-600" />
                <div className="text-sm text-zinc-300">
                  <p className="text-white font-medium">Cash on delivery</p>
                  <p className="text-zinc-500">Pay when the order arrives.</p>
                </div>
              </label>
            </div>
          </section>
        </div>

        {/* 3. Summary */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 h-fit">
          <h2 className="text-white font-bold text-lg mb-4">Order summary</h2>

          <ul className="flex flex-col gap-3 mb-4">
            {summary.items.map((item) => (
              <li key={item.product._id} className="flex gap-3 items-center">
                <div className="bg-white rounded-lg p-1 w-12 h-12 flex items-center justify-center shrink-0">
                  <img src={item.product.images[0]} alt={item.product.name} className="h-full object-contain" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm line-clamp-1">{item.product.name}</p>
                  <p className="text-zinc-500 text-xs">Qty {item.quantity} × {money(item.product.price)}</p>
                </div>
                <p className="text-white text-sm">{money(item.lineTotal)}</p>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-3 text-sm text-zinc-400 border-t border-zinc-700 pt-4">
            <div className="flex justify-between"><span>Items</span><span>{money(summary.itemsPrice)}</span></div>
            <div className="flex justify-between">
              <span>Shipping</span>
              <span className={summary.shippingPrice === 0 ? 'text-green-400' : ''}>
                {summary.shippingPrice === 0 ? 'Free' : money(summary.shippingPrice)}
              </span>
            </div>
            <div className="flex justify-between"><span>Tax ({summary.rules.TAX_RATE * 100}%)</span><span>{money(summary.taxPrice)}</span></div>
            <div className="border-t border-zinc-700 pt-3 flex justify-between text-white font-bold text-base">
              <span>Total</span><span>{money(summary.totalPrice)}</span>
            </div>
            {summary.shippingPrice > 0 && (
              <p className="text-xs text-zinc-500">
                Free shipping on items worth {money(summary.rules.FREE_SHIPPING_THRESHOLD)} or more.
              </p>
            )}
          </div>

          {summary.issues.length > 0 && (
            <div className="bg-red-500/10 border border-red-500 text-red-400 text-sm rounded-lg px-4 py-2 mt-4">
              {summary.issues.map((issue) => <p key={issue}>{issue}</p>)}
              <Link to="/cart" className="underline">Go back to your cart</Link>
            </div>
          )}

          {error && (
            <div className="bg-red-500/10 border border-red-500 text-red-400 text-sm rounded-lg px-4 py-2 mt-4">
              {error}
            </div>
          )}

          <button
            onClick={handlePlaceOrder}
            disabled={placing || !summary.canCheckout || !selectedId}
            className="w-full bg-pink-600 hover:bg-pink-700 text-white font-semibold py-3 rounded-xl mt-6 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {placing
              ? 'Processing...'
              : paymentMethod === 'mock_card'
                ? `Pay ${money(summary.totalPrice)} (test)`
                : 'Place order'}
          </button>
          <Link to="/cart" className="block text-center text-zinc-500 hover:text-pink-400 text-sm mt-3">
            ← Back to cart
          </Link>
        </div>
      </div>
    </div>
  )
}

export default Checkout
