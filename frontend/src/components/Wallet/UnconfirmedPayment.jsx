// src/components/Wallet/UnconfirmedPayment.jsx

import React from 'react'
import Button from '../ui/Button'
import { Notice } from '../ui/States'
import { naira } from '../../utils/format'

/**
 * Paystack took the payment, but our server has not confirmed it yet.
 * `goesTo` is where the money has not arrived: "your wallet", or a group's name.
 */
const UnconfirmedPayment = ({ card, goesTo, onCheck, other }) => {
  const { waiting, problem, busy } = card
  if (!waiting) return null
  return (
    <Notice tone="warn">
      <p className="font-semibold">{naira(waiting.amount)} paid, but not in {goesTo} yet</p>
      <p className="mt-0.5">{problem?.text || 'Waiting for Paystack to confirm this payment.'} If your bank was charged, don’t pay again.</p>
      <p className="mt-1 break-words">Reference {waiting.reference}{problem?.code && `, problem ${problem.code}`}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" onClick={onCheck} disabled={busy}>{busy ? 'Checking' : 'Check again'}</Button>
        <Button size="sm" variant="quiet" onClick={other.onClick} disabled={busy}>{other.label}</Button>
      </div>
    </Notice>
  )
}

export default UnconfirmedPayment
