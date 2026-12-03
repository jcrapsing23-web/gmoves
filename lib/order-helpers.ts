export function formatWaitTime(createdAt?: string | null, status?: string): {
  label: string
  minutes: number
  isDelayed: boolean
} | null {
  if (!createdAt) return null
  if (status === 'delivered' || status === 'cancelled') return null

  const createdMs = new Date(createdAt).getTime()
  if (Number.isNaN(createdMs)) return null

  const diffMins = Math.max(0, Math.floor((Date.now() - createdMs) / 60000))
  const label =
    diffMins < 60
      ? `${diffMins}m waiting`
      : `${Math.floor(diffMins / 60)}h ${diffMins % 60}m waiting`

  return {
    label,
    minutes: diffMins,
    isDelayed: diffMins >= 45,
  }
}

export function parseOrderMeta(order: any): {
  cleanNotes: string
  photoUrl: string | null
  cancelReason: string | null
} {
  const rawNotes = typeof order?.notes === 'string' ? order.notes : ''

  const photoMatch = rawNotes.match(/\[Attached Photo:\s*(https?:\/\/[^\]]+)\]/i)
  const photoUrl = order?.order_proof_url || (photoMatch ? photoMatch[1].trim() : null)

  const cancelMatch = rawNotes.match(/\[Cancelled Reason:\s*([^\]]+)\]/i)
  const cancelReason = cancelMatch ? cancelMatch[1].trim() : null

  const cleanNotes = rawNotes
    .replace(/\[Attached Photo:\s*https?:\/\/[^\]]+\]/gi, '')
    .replace(/\[Cancelled Reason:\s*[^\]]+\]/gi, '')
    .trim()

  return { cleanNotes, photoUrl, cancelReason }
}