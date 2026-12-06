import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { logout } from '../store/slices/authSlice'

const Navbar = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { isAuthenticated, user } = useSelector((state) => state.auth)
  const cartCount = useSelector((state) => state.cart.itemCount)
  const wishlistCount = useSelector((state) => state.wishlist.products.length)
  const [menuOpen, setMenuOpen] = useState(false)

  const isAdmin = isAuthenticated && user?.role === 'admin'
  const closeMenu = () => setMenuOpen(false)

  const handleLogout = () => {
    dispatch(logout())
    closeMenu()
    navigate('/')
  }

  const linkClass = 'hover:text-pink-400 transition'

  // Links shown in the bar on large screens and in the dropdown on phones
  const navLinks = (
    <>
      <Link to="/" onClick={closeMenu} className={linkClass}>Home</Link>
      <Link to="/products" onClick={closeMenu} className={linkClass}>Products</Link>
      {isAuthenticated && !isAdmin && (
        <>
          <Link to="/orders" onClick={closeMenu} className={linkClass}>My Orders</Link>
          <Link to="/profile" onClick={closeMenu} className={linkClass}>Account</Link>
        </>
      )}
      {isAdmin && (
        <>
          <Link to="/admin/dashboard" onClick={closeMenu} className={linkClass}>Dashboard</Link>
          <Link to="/admin/orders" onClick={closeMenu} className={linkClass}>Orders</Link>
          <Link to="/admin/products" onClick={closeMenu} className={linkClass}>Inventory</Link>
          <Link to="/admin/categories" onClick={closeMenu} className={linkClass}>Categories</Link>
        </>
      )}
    </>
  )

  return (
    <nav className="bg-zinc-900 shadow-md shadow-zinc-800 sticky top-0 z-50 border-b border-zinc-800">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link to="/" className="text-2xl font-bold text-pink-600 shrink-0">
          👗 StyleHub
        </Link>

        {/* Nav Links (large screens) */}
        <div className="hidden lg:flex items-center gap-6 text-sm font-medium text-zinc-300">
          {navLinks}
        </div>

        {/* Right Side */}
        <div className="flex items-center gap-4">
          {isAuthenticated && !isAdmin && (
            <Link to="/wishlist" className="relative" aria-label="Wishlist">
              <span className="text-2xl text-pink-500">♥</span>
              {wishlistCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-pink-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </Link>
          )}

          {!isAdmin && (
            <Link to="/cart" className="relative" aria-label="Cart">
              <span className="text-2xl">🛒</span>
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-pink-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>
          )}

          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline text-sm text-zinc-400">
                Hi, {isAdmin ? 'Admin' : user?.name}
              </span>
              <button
                onClick={handleLogout}
                className="bg-pink-600 text-white px-4 py-1.5 rounded-full text-sm hover:bg-pink-700 transition"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="text-sm text-pink-600 font-medium hover:underline">
                Login
              </Link>
              <Link
                to="/register"
                className="bg-pink-600 text-white px-4 py-1.5 rounded-full text-sm hover:bg-pink-700 transition"
              >
                Register
              </Link>
            </div>
          )}

          {/* Menu button (small screens) */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="lg:hidden text-zinc-300 text-2xl leading-none"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {/* Dropdown (small screens) */}
      {menuOpen && (
        <div className="lg:hidden border-t border-zinc-800 px-4 py-3 flex flex-col gap-3 text-sm font-medium text-zinc-300">
          {navLinks}
        </div>
      )}
    </nav>
  )
}

export default Navbar
