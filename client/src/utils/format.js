// Small helpers for showing money and dates the same way everywhere
export const money = (value) => `$${Number(value || 0).toFixed(2)}`;

export const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '';

export const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

export const PAYMENT_LABELS = {
  mock_card: 'Test card payment (mock)',
  cod: 'Cash on delivery',
}
