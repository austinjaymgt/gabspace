import { apiUrl } from '../lib/native'

// gabspace is free — the only billing call left lets anyone still on an old
// paid plan stop their Stripe subscription. Cancels at the end of the current
// paid period — see api/cancel-subscription.js.
export async function cancelSubscription({ userId }) {
  const res = await fetch(apiUrl('/api/cancel-subscription'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId }),
  })
  if (!res.ok) {
    const { error } = await res.json().catch(() => ({}))
    throw new Error(error || 'Failed to cancel subscription')
  }
}
