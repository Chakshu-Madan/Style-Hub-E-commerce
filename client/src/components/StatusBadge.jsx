const STYLES = {
  placed: 'bg-blue-500/10 text-blue-400 border-blue-500/40',
  confirmed: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/40',
  shipped: 'bg-purple-500/10 text-purple-400 border-purple-500/40',
  delivered: 'bg-green-500/10 text-green-400 border-green-500/40',
  cancelled: 'bg-red-500/10 text-red-400 border-red-500/40',
  // payment statuses
  pending: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/40',
  paid: 'bg-green-500/10 text-green-400 border-green-500/40',
  failed: 'bg-red-500/10 text-red-400 border-red-500/40',
  refunded: 'bg-zinc-500/10 text-zinc-300 border-zinc-500/40',
}

const StatusBadge = ({ status }) => (
  <span
    className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${
      STYLES[status] || 'bg-zinc-800 text-zinc-300 border-zinc-700'
    }`}
  >
    {status}
  </span>
)

export default StatusBadge
