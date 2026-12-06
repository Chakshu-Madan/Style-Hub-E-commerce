import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../services/api'
import { getErrorMessage } from '../../utils/apiError'

const ManageCategories = () => {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [message, setMessage] = useState(null)

  const [name, setName] = useState('')
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data.categories))
      .catch((err) => setLoadError(getErrorMessage(err, 'Could not load categories')))
      .finally(() => setLoading(false))
  }, [])

  const reset = () => {
    setName('')
    setEditing(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage(null)
    if (name.trim().length < 2) {
      setMessage({ type: 'error', text: 'Category name must be at least 2 characters' })
      return
    }
    setSaving(true)
    try {
      if (editing) {
        const { data } = await api.put(`/categories/${editing._id}`, { name: name.trim() })
        setCategories(categories.map((c) => (c._id === editing._id ? data.category : c)))
        setMessage({ type: 'success', text: 'Category updated' })
      } else {
        const { data } = await api.post('/categories', { name: name.trim() })
        setCategories([...categories, data.category].sort((a, b) => a.name.localeCompare(b.name)))
        setMessage({ type: 'success', text: 'Category added' })
      }
      reset()
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err, 'Could not save the category') })
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (category) => {
    setMessage(null)
    setEditing(category)
    setName(category.name)
  }

  const handleDelete = async (category) => {
    if (!confirm(`Delete the category "${category.name}"?`)) return
    setMessage(null)
    try {
      await api.delete(`/categories/${category._id}`)
      setCategories(categories.filter((c) => c._id !== category._id))
      if (editing?._id === category._id) reset()
      setMessage({ type: 'success', text: 'Category deleted' })
    } catch (err) {
      // e.g. "Cannot delete a category that still has products"
      setMessage({ type: 'error', text: getErrorMessage(err, 'Could not delete the category') })
    }
  }

  if (loading) return <div className="max-w-3xl mx-auto px-4 py-10 text-zinc-400">Loading categories...</div>

  if (loadError) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded-lg">{loadError}</div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white">Manage Categories</h1>
          <p className="text-zinc-400 mt-1">{categories.length} categories</p>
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

      <form onSubmit={handleSubmit} noValidate className="flex flex-col sm:flex-row gap-3 mb-8">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={editing ? 'Rename category' : 'New category name'}
          maxLength={50}
          className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white placeholder-zinc-500 focus:outline-none focus:border-pink-500"
        />
        <button
          type="submit"
          disabled={saving}
          className="bg-pink-600 hover:bg-pink-700 disabled:opacity-60 text-white px-6 py-2 rounded-full text-sm transition"
        >
          {saving ? 'Saving...' : editing ? 'Save' : '+ Add'}
        </button>
        {editing && (
          <button type="button" onClick={reset} className="border border-zinc-700 text-zinc-400 hover:text-white px-6 py-2 rounded-full text-sm transition">
            Cancel
          </button>
        )}
      </form>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-x-auto">
        <table className="w-full text-sm text-zinc-400">
          <thead>
            <tr className="border-b border-zinc-800 text-zinc-500 text-left bg-zinc-800/50">
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.length === 0 && (
              <tr><td colSpan={3} className="px-4 py-8 text-center text-zinc-500">No categories yet.</td></tr>
            )}
            {categories.map((c) => (
              <tr key={c._id} className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition">
                <td className="px-4 py-3 text-white">{c.name}</td>
                <td className="px-4 py-3">{c.slug}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button onClick={() => handleEdit(c)} className="text-xs bg-zinc-700 hover:bg-zinc-600 text-white px-3 py-1 rounded-full transition">Edit</button>
                    <button onClick={() => handleDelete(c)} className="text-xs bg-red-900/40 hover:bg-red-700 text-red-400 hover:text-white px-3 py-1 rounded-full transition">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ManageCategories
