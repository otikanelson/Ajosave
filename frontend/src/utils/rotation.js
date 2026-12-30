// Everything the pages need to know about a group's rotation.
// membersList is in turn order; currentTurn is the number of turns already paid out.

import { plural } from './format'

const idOf = (value) => (value?._id || value)?.toString()

export const memberIndex = (group, user) =>
  (group?.membersList || []).findIndex((m) => idOf(m.userId) === idOf(user))

export const myMember = (group, user) => group?.membersList?.[memberIndex(group, user)]

export const isMyTurn = (group, user) => !!user && myMember(group, user)?.status === 'current'

export const potSize = (group) => group.contributionAmount * group.maxMembers

export const openSeats = (group) => Math.max(0, group.maxMembers - (group.members?.length ?? 0))

export const roundNumber = (group) => Math.min(group.currentTurn + 1, group.maxMembers)

export const addPeriods = (value, frequency, periods) => {
  const d = new Date(value)
  const days = { Daily: 1, Weekly: 7, 'Bi-Weekly': 14 }[frequency]
  if (days) {
    d.setDate(d.getDate() + days * periods)
    return d
  }
  const months = (frequency === 'Bi-Monthly' ? 2 : 1) * periods
  const day = d.getDate()
  d.setDate(1)
  d.setMonth(d.getMonth() + months)
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()))
  return d
}

/**
 * When turn `index` should be paid out, projected from the group's next payout.
 * Null when it has passed, or when the order is not settled in advance.
 */
export const turnDate = (group, index) => {
  const ahead = index - group.currentTurn
  if (group.status !== 'active' || !group.nextPayout || ahead < 0) return null
  if (ahead > 0 && ['bidding', 'vote'].includes(group.payoutOrder)) return null
  return addPeriods(group.nextPayout, group.frequency, ahead)
}

/** How long one full rotation takes, in words */
export const rotationLength = (members, frequency) => {
  const n = Number(members) || 0
  if (!n) return ''
  if (frequency === 'Daily') return plural(n, 'day')
  if (frequency === 'Weekly') return plural(n, 'week')
  if (frequency === 'Bi-Weekly') return plural(n * 2, 'week')
  return plural(frequency === 'Bi-Monthly' ? n * 2 : n, 'month')
}

/** The same length rounded up to whole months, to compare with a group's duration */
export const rotationMonths = (members, frequency) => {
  const n = Number(members) || 0
  const days = { Daily: 1, Weekly: 7, 'Bi-Weekly': 14 }[frequency]
  if (days) return Math.ceil((n * days) / 30.5)
  return frequency === 'Bi-Monthly' ? n * 2 : n
}

/** My turn first, then whichever contribution is due soonest, then groups still filling up */
export const byUrgency = (user) => (a, b) => {
  const rank = (g) => (g.status === 'active' ? (isMyTurn(g, user) ? 0 : 1) : g.status === 'pending' ? 2 : 3)
  return rank(a) - rank(b) || new Date(a.nextContribution || 8.64e15) - new Date(b.nextContribution || 8.64e15)
}

/** The soonest payout across someone's active groups */
export const nextPayout = (groups) =>
  groups.filter((g) => g.status === 'active' && g.nextPayout).sort((a, b) => new Date(a.nextPayout) - new Date(b.nextPayout))[0]

export const inviteText = (group) => `Join my savings group "${group.name}" on AjoSave! Use code: ${group.invitationCode}`

/** 0801…, +234801… or an email address. Null when it is neither. */
export const parseContact = (text) => {
  const value = text.trim()
  if (value.includes('@')) return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) ? { email: value.toLowerCase() } : null
  const digits = value.replace(/\D/g, '').replace(/^(234|0)/, '')
  return /^[789][01]\d{8}$/.test(digits) ? { phoneNumber: `+234${digits}` } : null
}

/** Opens WhatsApp for a phone number, or an email, with the invitation already written */
export const inviteLink = (to, group) => {
  const text = encodeURIComponent(inviteText(group))
  return to.email
    ? `mailto:${to.email}?subject=${encodeURIComponent(`Join ${group.name} on AjoSave`)}&body=${text}`
    : `https://wa.me/${to.phoneNumber.replace(/\D/g, '')}?text=${text}`
}

/** One line saying where the group is */
export const groupStage = (group) => {
  if (group.status === 'completed') return 'Finished'
  if (group.status === 'cancelled') return 'Cancelled'
  if (group.status === 'pending') {
    const seats = openSeats(group)
    return seats > 0 ? `Waiting for ${plural(seats, 'more member')}` : 'Full, waiting to start'
  }
  return `Round ${roundNumber(group)} of ${group.maxMembers}`
}

/** One line saying where the signed-in member is in the rotation */
export const myStanding = (group, user) => {
  const index = memberIndex(group, user)
  if (index < 0 || group.status !== 'active') return ''
  const { status } = group.membersList[index]
  if (status === 'current') return 'Your turn to collect'
  if (status === 'completed') return 'You have collected'
  return `You collect in round ${index + 1}`
}
