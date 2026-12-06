import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import { ProtectedRoute, AdminRoute } from './components/ProtectedRoute'
import Home from './pages/Home'
import Products from './pages/Products'
import ProductDetail from './pages/ProductDetail'
import Cart from './pages/Cart'
import Wishlist from './pages/Wishlist'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/admin/Dashboard'
import ManageProducts from './pages/admin/ManageProducts'
import ManageOrders from './pages/admin/ManageOrders'
import ManageCategories from './pages/admin/ManageCategories'
import Checkout from './pages/Checkout'
import OrderSuccess from './pages/OrderSuccess'
import MyOrders from './pages/MyOrders'
import OrderDetail from './pages/OrderDetail'
import Profile from './pages/Profile'
import NotFound from './pages/NotFound'
import ChatWidget from './components/ChatWidget';
import api from './services/api'
import { setUser, finishChecking } from './store/slices/authSlice'
import { fetchCart, resetCart } from './store/slices/cartSlice'
import { fetchWishlist, resetWishlist } from './store/slices/wishlistSlice'

function App() {
  const dispatch = useDispatch()
  const { token, isAuthenticated, checking } = useSelector((state) => state.auth)

  // On startup, ask the server who this token belongs to
  useEffect(() => {
    if (!token) return

    api
      .get('/auth/me')
      .then((res) => dispatch(setUser(res.data.user)))
      .catch(() => dispatch(finishChecking()))
    // A 401 is handled by the interceptor in api.js (it logs the user out)
  }, [])

  // Load the user's cart and wishlist once they are logged in (and verified).
  // On logout, empty them from the screen (they stay safe in the database).
  useEffect(() => {
    if (isAuthenticated && !checking) {
      dispatch(fetchCart())
      dispatch(fetchWishlist())
    } else if (!isAuthenticated) {
      dispatch(resetCart())
      dispatch(resetWishlist())
    }
  }, [isAuthenticated, checking, dispatch])

  return (
    <>
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/products" element={<Products />} />
        <Route path="/products/:id" element={<ProductDetail />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Customer Protected */}
        <Route path="/cart" element={
          <ProtectedRoute><Cart /></ProtectedRoute>
        } />
        <Route path="/wishlist" element={
          <ProtectedRoute><Wishlist /></ProtectedRoute>
        } />

        <Route path="/checkout" element={
          <ProtectedRoute><Checkout /></ProtectedRoute>
        } />
        <Route path="/order-success/:id" element={
          <ProtectedRoute><OrderSuccess /></ProtectedRoute>
        } />
        <Route path="/orders" element={
          <ProtectedRoute><MyOrders /></ProtectedRoute>
        } />
        <Route path="/orders/:id" element={
          <ProtectedRoute><OrderDetail /></ProtectedRoute>
        } />
        <Route path="/profile" element={
          <ProtectedRoute><Profile /></ProtectedRoute>
        } />

        {/* Admin Protected */}
        <Route path="/admin/dashboard" element={
          <AdminRoute><Dashboard /></AdminRoute>
        } />
        <Route path="/admin/products" element={
          <AdminRoute><ManageProducts /></AdminRoute>
        } />
        <Route path="/admin/orders" element={
          <AdminRoute><ManageOrders /></AdminRoute>
        } />
        <Route path="/admin/categories" element={
          <AdminRoute><ManageCategories /></AdminRoute>
        } />

        {/* Anything else */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
      <ChatWidget />
    </>
  );
}

export default App