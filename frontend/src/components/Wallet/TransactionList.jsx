import React from 'react'
import { Landmark, Lock, Plus, ReceiptText } from 'lucide-react'
import { dayGroup, initials, isMoneyIn, naira, shortDate, txLabel } from '../../utils/format'

const STATUS = {
  pending: { text: 'Pending', tone: 'text-due' },
  failed: { text: 'Failed', tone: 'text-bad' },
  cancelled: { text: 'Cancelled', tone: 'text-ink-soft' },
}
const DONE = { contribution: 'Paid', payout: 'Received' }
const ICONS = { withdrawal: Landmark, fund_wallet: Plus, lock: Lock, unlock: Lock }

const personName = (tx) => tx.userId?.firstName && `${tx.userId.firstName} ${tx.userId.lastName || ''}`.trim()

/** Who or what on the left, the amount and how it went on the right. */
const Row = ({ tx, people }) => {
  // In a group's own list, a contribution comes into the pot and a payout leaves it
  const moneyIn = people ? tx.type === 'contribution' : isMoneyIn(tx.type)
  const status = STATUS[tx.status]
  const void_ = tx.status === 'failed' || tx.status === 'cancelled'
  const about = (people && personName(tx)) || tx.groupId?.name
  const detail = about ? txLabel(tx.type)
    : tx.type === 'withdrawal' && tx.description ? tx.description.replace(/^Withdrawal t/, 'T').replace(/ \*+/, ', ending ')
    : tx.paymentMethod === 'card' ? 'By card' : txLabel(tx.type)
  const tone = void_ ? 'text-ink-soft' : moneyIn ? 'text-good' : 'text-bad'
  const Icon = ICONS[tx.type] || ReceiptText

  return (
    <li className="flex items-center gap-3 py-2.5">
      <span className="flex items-center justify-center flex-shrink-0 w-[42px] h-[42px] rounded-full bg-primary-100 text-primary-700 font-semibold" aria-hidden="true">
        {about ? initials(about) : <Icon className="w-[19px] h-[19px]" />}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-ink truncate">{about || txLabel(tx.type)}</p>
        <p className="text-xs text-ink-soft truncate">{detail}, {shortDate(tx.createdAt)}</p>
      </div>
      <div className="text-right whitespace-nowrap">
        <p className={`text-sm font-medium ${tone} ${void_ ? 'line-through' : ''}`}>{moneyIn ? '+' : '−'}{naira(tx.amount)}</p>
        <p className={`text-xs ${status?.tone ?? tone}`}>{status?.text ?? (people && tx.type === 'payout' ? 'Collected' : DONE[tx.type]) ?? 'Completed'}</p>
      </div>
    </li>
  )
}

/** Transactions under Today, Yesterday, and then their month. `people` puts the member first, for a group's own list. */
const TransactionList = ({ transactions, people }) => {
  const groups = []
  transactions.forEach((tx) => {
    const label = dayGroup(tx.createdAt)
    if (groups[groups.length - 1]?.label !== label) groups.push({ label, items: [] })
    groups[groups.length - 1].items.push(tx)
  })
  return groups.map(({ label, items }) => (
    <div key={label}>
      <h3 className="flex items-center gap-3 pt-2 pb-1 text-[13px] text-ink-soft">{label}<span className="flex-1 h-px bg-line" aria-hidden="true" /></h3>
      <ul>{items.map((tx) => <Row key={tx._id} tx={tx} people={people} />)}</ul>
    </div>
  ))
}

export default TransactionList
