import { useState } from 'react'

const emptyAddress = {
  fullName: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  postalCode: '',
}

const inputClass =
  'w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white placeholder-zinc-500 focus:outline-none focus:border-pink-500'

// Reusable add/edit address form (used on the Checkout and Profile pages).
// onSubmit(data) must return a Promise; it should throw an Error with a readable message on failure.
const AddressForm = ({ initial, onSubmit, onCancel, submitLabel = 'Save Address' }) => {
  const [form, setForm] = useState({ ...emptyAddress, ...(initial || {}) })
  const [makeDefault, setMakeDefault] = useState(initial?.isDefault || false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError('')
  }

  const validate = () => {
    if (form.fullName.trim().length < 2) return 'Please enter the full name'
    if (!/^\d{10}$/.test(form.phone.trim())) return 'Phone number must be 10 digits'
    if (!form.line1.trim()) return 'Address line 1 is required'
    if (!form.city.trim()) return 'City is required'
    if (!form.state.trim()) return 'State is required'
    if (!/^\d{6}$/.test(form.postalCode.trim())) return 'Postal code must be 6 digits'
    return ''
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const problem = validate()
    if (problem) {
      setError(problem)
      return
    }
    setSaving(true)
    try {
      await onSubmit({ ...form, isDefault: makeDefault })
    } catch (err) {
      setError(err.message || 'Could not save the address')
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-zinc-800/40 border border-zinc-700 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4"
    >
      {error && (
        <div className="sm:col-span-2 bg-red-500/10 border border-red-500 text-red-400 px-4 py-2 rounded-lg text-sm">
          {error}
        </div>
      )}

      <div>
        <label className="text-sm text-zinc-400 mb-1 block">Full name *</label>
        <input name="fullName" value={form.fullName} onChange={handleChange} className={inputClass} placeholder="Name of the receiver" />
      </div>
      <div>
        <label className="text-sm text-zinc-400 mb-1 block">Phone (10 digits) *</label>
        <input name="phone" value={form.phone} onChange={handleChange} inputMode="numeric" maxLength={10} className={inputClass} placeholder="9876543210" />
      </div>
      <div className="sm:col-span-2">
        <label className="text-sm text-zinc-400 mb-1 block">Address line 1 *</label>
        <input name="line1" value={form.line1} onChange={handleChange} className={inputClass} placeholder="House no., street" />
      </div>
      <div className="sm:col-span-2">
        <label className="text-sm text-zinc-400 mb-1 block">Address line 2</label>
        <input name="line2" value={form.line2} onChange={handleChange} className={inputClass} placeholder="Landmark, area (optional)" />
      </div>
      <div>
        <label className="text-sm text-zinc-400 mb-1 block">City *</label>
        <input name="city" value={form.city} onChange={handleChange} className={inputClass} />
      </div>
      <div>
        <label className="text-sm text-zinc-400 mb-1 block">State *</label>
        <input name="state" value={form.state} onChange={handleChange} className={inputClass} />
      </div>
      <div>
        <label className="text-sm text-zinc-400 mb-1 block">Postal code (6 digits) *</label>
        <input name="postalCode" value={form.postalCode} onChange={handleChange} inputMode="numeric" maxLength={6} className={inputClass} placeholder="110001" />
      </div>
      <label className="flex items-center gap-2 text-sm text-zinc-300 sm:self-end pb-2">
        <input type="checkbox" checked={makeDefault} onChange={(e) => setMakeDefault(e.target.checked)} className="accent-pink-600" />
        Make this my default address
      </label>

      <div className="sm:col-span-2 flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="bg-pink-600 hover:bg-pink-700 disabled:opacity-60 disabled:cursor-not-allowed text-white px-6 py-2 rounded-full text-sm transition"
        >
          {saving ? 'Saving...' : submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="border border-zinc-700 text-zinc-400 hover:text-white px-6 py-2 rounded-full text-sm transition"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}

export default AddressForm
