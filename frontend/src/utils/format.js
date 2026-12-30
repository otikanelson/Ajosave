// Shared formatting for the signed-in pages: naira, dates, frequencies, transactions.

export const naira = (value) =>
  `₦${Number(value ?? 0).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`

/** ₦61,500 and .00, for the balance card */
export const nairaParts = (value) => {
  const text = `₦${Math.max(0, Number(value) || 0).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  return [text.slice(0, -3), text.slice(-3)]
}

export const capitalise = (text) => text.replace(/^./, (c) => c.toUpperCase())

/** 29 Dec. The year is added when the date is more than about ten months away, or when withYear is set. */
export const shortDate = (value, withYear = false) => {
  if (!value) return ''
  const d = new Date(value)
  const showYear = withYear || Math.abs(d - new Date()) > 300 * 86400000
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(showYear && { year: 'numeric' }),
  })
}

export const monthLabel = (value) =>
  new Date(value).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

const startOfDay = (value) => {
  const d = new Date(value)
  d.setHours(0, 0, 0, 0)
  return d
}

export const daysUntil = (value) => Math.round((startOfDay(value) - startOfDay(new Date())) / 86400000)

/** Heading over a list of payments: Today, Yesterday, then the month */
export const dayGroup = (value) => {
  const away = daysUntil(value)
  if (away >= 0) return 'Today'
  if (away === -1) return 'Yesterday'
  return monthLabel(value) === monthLabel(new Date()) ? 'Earlier this month' : monthLabel(value)
}

/** 25th December, 2026 */
export const longDate = (value) => {
  const d = new Date(value)
  const n = d.getDate()
  const end = n > 10 && n < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'
  return `${n}${end} ${d.toLocaleDateString('en-GB', { month: 'long' })}, ${d.getFullYear()}`
}

/** today, tomorrow, on 29 Dec, 3 days ago */
export const dueText = (value) => {
  const days = daysUntil(value)
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  if (days === -1) return 'yesterday'
  if (days < 0) return `${-days} days ago`
  return `on ${shortDate(value)}`
}

const FREQUENCY = {
  Daily: 'every day',
  Weekly: 'every week',
  'Bi-Weekly': 'every 2 weeks',
  Monthly: 'every month',
  'Bi-Monthly': 'every 2 months',
}
export const frequencyText = (frequency) => FREQUENCY[frequency] || frequency || ''

const PAYOUT_ORDER = {
  random: 'Random draw',
  firstCome: 'Order of joining',
  bidding: 'Bidding',
  vote: 'Group vote',
}
export const payoutOrderText = (order) => PAYOUT_ORDER[order] || order || ''

const TX_LABEL = {
  contribution: 'Contribution',
  payout: 'Payout',
  withdrawal: 'Withdrawal',
  fund_wallet: 'Money added',
  lock: 'Money locked',
  unlock: 'Money unlocked',
}
export const txLabel = (type) => TX_LABEL[type] || String(type || '').replace(/_/g, ' ')

export const isMoneyIn = (type) => type === 'payout' || type === 'fund_wallet' || type === 'unlock'

export const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** just now, 5 min ago, 3 hours ago, then the date */
export const timeAgo = (value) => {
  const minutes = Math.floor((Date.now() - new Date(value)) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${plural(hours, 'hour')} ago`
  return shortDate(value)
}
