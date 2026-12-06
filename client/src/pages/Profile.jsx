import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import api from '../services/api'
import { setUser } from '../store/slices/authSlice'
import { getErrorMessage } from '../utils/apiError'
import AddressForm from '../components/AddressForm'

const inputClass =
  'w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white placeholder-zinc-500 focus:outline-none focus:border-pink-500'

const Notice = ({ notice }) =>
  notice ? (
    <div
      className={`px-4 py-2 rounded-lg mb-4 text-sm border ${
        notice.type === 'success'
          ? 'bg-green-500/10 border-green-500 text-green-400'
          : 'bg-red-500/10 border-red-500 text-red-400'
      }`}
    >
      {notice.text}
    </div>
  ) : null

const Profile = () => {
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)

  // ----- profile details -----
  const [name, setName] = useState(user?.name || '')
  const [profileNotice, setProfileNotice] = useState(null)
  const [savingProfile, setSavingProfile] = useState(false)

  // ----- password -----
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [passwordNotice, setPasswordNotice] = useState(null)
  const [savingPassword, setSavingPassword] = useState(false)

  // ----- addresses -----
  const [addresses, setAddresses] = useState([])
  const [loadingAddresses, setLoadingAddresses] = useState(true)
  const [addressNotice, setAddressNotice] = useState(null)
  const [formMode, setFormMode] = useState(null) // null | 'new' | address object being edited

  useEffect(() => {
    api
      .get('/addresses')
      .then((res) => setAddresses(res.data.addresses))
      .catch((err) => setAddressNotice({ type: 'error', text: getErrorMessage(err, 'Could not load addresses') }))
      .finally(() => setLoadingAddresses(false))
  }, [])

  const reloadAddresses = async () => {
    const res = await api.get('/addresses')
    setAddresses(res.data.addresses)
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setProfileNotice(null)
    if (name.trim().length < 2) {
      setProfileNotice({ type: 'error', text: 'Name must be at least 2 characters' })
      return
    }
    setSavingProfile(true)
    try {
      const { data } = await api.put('/auth/profile', { name: name.trim() })
      dispatch(setUser(data.user))
      setProfileNotice({ type: 'success', text: 'Profile updated' })
    } catch (err) {
      setProfileNotice({ type: 'error', text: getErrorMessage(err, 'Could not update profile') })
    } finally {
      setSavingProfile(false)
    }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    setPasswordNotice(null)
    const { currentPassword, newPassword, confirm } = passwords
    if (!currentPassword || !newPassword) {
      setPasswordNotice({ type: 'error', text: 'Fill in all password fields' })
      return
    }
    if (newPassword.length < 6) {
      setPasswordNotice({ type: 'error', text: 'New password must be at least 6 characters' })
      return
    }
    if (newPassword !== confirm) {
      setPasswordNotice({ type: 'error', text: 'New passwords do not match' })
      return
    }
    setSavingPassword(true)
    try {
      await api.put('/auth/password', { currentPassword, newPassword })
      setPasswords({ currentPassword: '', newPassword: '', confirm: '' })
      setPasswordNotice({ type: 'success', text: 'Password changed' })
    } catch (err) {
      setPasswordNotice({ type: 'error', text: getErrorMessage(err, 'Could not change password') })
    } finally {
      setSavingPassword(false)
    }
  }

  const handleSaveAddress = async (data) => {
    try {
      if (formMode === 'new') await api.post('/addresses', data)
      else await api.put(`/addresses/${formMode._id}`, data)
      await reloadAddresses()
      setFormMode(null)
      setAddressNotice({ type: 'success', text: 'Address saved' })
    } catch (err) {
      throw new Error(getErrorMessage(err, 'Could not save the address'), { cause: err })
    }
  }

  const handleDeleteAddress = async (address) => {
    if (!confirm('Delete this address?')) return
    setAddressNotice(null)
    try {
      await api.delete(`/addresses/${address._id}`)
      await reloadAddresses()
      setAddressNotice({ type: 'success', text: 'Address deleted' })
    } catch (err) {
      setAddressNotice({ type: 'error', text: getErrorMessage(err, 'Could not delete the address') })
    }
  }

  const handleSetDefault = async (address) => {
    setAddressNotice(null)
    try {
      const { data } = await api.patch(`/addresses/${address._id}/default`)
      setAddresses(data.addresses)
    } catch (err) {
      setAddressNotice({ type: 'error', text: getErrorMessage(err, 'Could not set the default address') })
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-white mb-8">My Account</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {/* Details */}
        <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
          <h2 className="text-white font-semibold mb-4">Profile details</h2>
          <Notice notice={profileNotice} />
          <form onSubmit={handleSaveProfile} noValidate className="flex flex-col gap-4">
            <div>
              <label className="text-sm text-zinc-400 mb-1 block">Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="text-sm text-zinc-400 mb-1 block">Email</label>
              <input value={user?.email || ''} disabled className={`${inputClass} opacity-60 cursor-not-allowed`} />
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="bg-pink-600 hover:bg-pink-700 disabled:opacity-60 text-white px-6 py-2 rounded-full text-sm transition self-start"
            >
              {savingProfile ? 'Saving...' : 'Save changes'}
            </button>
          </form>
        </section>

        {/* Password */}
        <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
          <h2 className="text-white font-semibold mb-4">Change password</h2>
          <Notice notice={passwordNotice} />
          <form onSubmit={handleChangePassword} noValidate className="flex flex-col gap-4">
            <input
              type="password"
              placeholder="Current password"
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
              className={inputClass}
            />
            <input
              type="password"
              placeholder="New password (min 6 characters)"
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              className={inputClass}
            />
            <input
              type="password"
              placeholder="Confirm new password"
              value={passwords.confirm}
              onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
              className={inputClass}
            />
            <button
              type="submit"
              disabled={savingPassword}
              className="bg-pink-600 hover:bg-pink-700 disabled:opacity-60 text-white px-6 py-2 rounded-full text-sm transition self-start"
            >
              {savingPassword ? 'Updating...' : 'Update password'}
            </button>
          </form>
        </section>
      </div>

      {/* Addresses */}
      <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-white font-semibold">Saved addresses</h2>
          {formMode === null && (
            <button onClick={() => setFormMode('new')} className="text-sm text-pink-400 hover:underline">
              + Add address
            </button>
          )}
        </div>

        <Notice notice={addressNotice} />

        {formMode !== null && (
          <div className="mb-4">
            <AddressForm
              key={formMode === 'new' ? 'new' : formMode._id}
              initial={formMode === 'new' ? null : formMode}
              onSubmit={handleSaveAddress}
              onCancel={() => setFormMode(null)}
              submitLabel={formMode === 'new' ? 'Add address' : 'Save changes'}
            />
          </div>
        )}

        {loadingAddresses ? (
          <p className="text-zinc-500 text-sm">Loading addresses...</p>
        ) : addresses.length === 0 ? (
          <p className="text-zinc-500 text-sm">You haven't saved any addresses yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {addresses.map((a) => (
              <div key={a._id} className="border border-zinc-700 rounded-xl p-4 text-sm text-zinc-300 flex flex-col">
                <p className="text-white font-medium">
                  {a.fullName} {a.isDefault && <span className="ml-2 text-xs text-pink-400">Default</span>}
                </p>
                <p>{a.line1}{a.line2 ? `, ${a.line2}` : ''}</p>
                <p>{a.city}, {a.state} - {a.postalCode}</p>
                <p className="text-zinc-500">Phone: {a.phone}</p>
                <div className="flex gap-3 mt-3 text-xs">
                  <button onClick={() => setFormMode(a)} className="text-zinc-300 hover:text-white">Edit</button>
                  {!a.isDefault && (
                    <button onClick={() => handleSetDefault(a)} className="text-pink-400 hover:underline">Make default</button>
                  )}
                  <button onClick={() => handleDeleteAddress(a)} className="text-red-400 hover:underline">Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default Profile
