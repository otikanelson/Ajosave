import React from 'react'
import { naira, shortDate, txLabel, isMoneyIn, monthLabel } from '../../utils/format'

const STATUS = {
  pending: { text: 'Pending', tone: 'text-due' },
  failed: { text: 'Failed', tone: 'text-bad' },
  cancelled: { text: 'Cancelled', tone: 'text-ink-soft' },
}

const Row = ({ tx, title }) => {
  const moneyIn = isMoneyIn(tx.type)
  const status = STATUS[tx.status]
  const void_ = tx.status === 'failed' || tx.status === 'cancelled'

  return (
    <li className="flex items-baseline gap-4 py-3 border-b border-line">
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-semibold text-ink break-words">{title}</p>
        <p className="text-sm text-ink-soft">
          {shortDate(tx.createdAt)}
          {status && <span className={`ml-2 font-semibold ${status.tone}`}>{status.text}</span>}
        </p>
      </div>
      <p className={`text-[15px] font-bold whitespace-nowrap ${void_ ? 'text-ink-soft line-through' : moneyIn ? 'text-good' : 'text-ink'}`}>
        {moneyIn ? '+' : '−'}{naira(tx.amount)}
      </p>
    </li>
  )
}

/** Ruled list of transactions. Only exceptions (pending, failed) carry a status. */
const TransactionList = ({ transactions, byMonth = false, titleFor }) => {
  const title = titleFor || ((tx) => tx.description || txLabel(tx.type))

  if (!byMonth) {
    return (
      <ul className="border-t border-line">
        {transactions.map((tx) => <Row key={tx._id} tx={tx} title={title(tx)} />)}
      </ul>
    )
  }

  const months = []
  transactions.forEach((tx) => {
    const label = monthLabel(tx.createdAt)
    if (months[months.length - 1]?.label !== label) months.push({ label, items: [] })
    months[months.length - 1].items.push(tx)
  })

  return months.map(({ label, items }) => (
    <div key={label} className="mt-6 first:mt-5">
      <h3 className="text-sm font-semibold text-ink-soft pb-2 border-b border-line">{label}</h3>
      <ul>{items.map((tx) => <Row key={tx._id} tx={tx} title={title(tx)} />)}</ul>
    </div>
  ))
}

export default TransactionList
