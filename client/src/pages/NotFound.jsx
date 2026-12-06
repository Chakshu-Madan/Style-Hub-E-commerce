import { Link } from 'react-router-dom'

const NotFound = () => (
  <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4 px-4 text-center">
    <p className="text-6xl font-bold text-pink-500">404</p>
    <h1 className="text-2xl font-bold text-white">Page not found</h1>
    <p className="text-zinc-400">The page you are looking for doesn't exist or has moved.</p>
    <Link to="/" className="bg-pink-600 hover:bg-pink-700 text-white px-6 py-2.5 rounded-full transition">
      Back to home
    </Link>
  </div>
)

export default NotFound
