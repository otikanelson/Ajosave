// src/hooks/useCardPayment.js

import { useEffect, useState } from 'react'

// After these there is nothing left to wait for
const SETTLED = ['PAYMENT_FAILED', 'PAYMENT_ALREADY_USED']

const read = (key) => {
  try { return JSON.parse(localStorage.getItem(key)) } catch { return null }
}

/**
 * A card payment from "Paystack took it" to "our server has it".
 *
 * The reference stays in the browser until the server confirms it, so a reload
 * does not lose the payment. Pass a group's ID for a contribution, or nothing
 * for a wallet top-up, so the two are kept apart. The mobile app has the same
 * hook in hooks/useCardPayment.ts.
 */
export const useCardPayment = (user, groupId) => {
  const userId = user?._id
  const key = groupId ? `ajosave.unconfirmedPayment.${groupId}` : 'ajosave.unconfirmedPayment'
  const [waiting, setWaiting] = useState(null)
  const [problem, setProblem] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const saved = read(key)
    setWaiting(saved && saved.userId === userId ? saved : null)
    setProblem(null)
  }, [key, userId])

  const forget = () => {
    setWaiting(null)
    setProblem(null)
    localStorage.removeItem(key)
  }

  // Returns what `send` returned, or null when it did not work and `problem` says why
  const confirm = async ({ reference, amount }, send) => {
    const mine = { userId, reference, amount }
    setBusy(true)
    setProblem(null)
    localStorage.setItem(key, JSON.stringify(mine))
    try {
      const result = await send(reference)
      forget()
      return result
    } catch (err) {
      if (SETTLED.includes(err.code)) forget()
      else setWaiting(mine)
      setProblem({ text: err.message, code: err.code })
      return null
    } finally {
      setBusy(false)
    }
  }

  return { waiting, problem, busy, setBusy, setProblem, confirm, forget }
}

export default useCardPayment
