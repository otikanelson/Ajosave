import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { naira, nairaParts } from '../../utils/format'

const KEY = 'ajosave.hideBalance'
const saved = () => { try { return localStorage.getItem(KEY) === '1' } catch { return false } }

/** The blue card on Home and Wallet: what you can spend, with the kobo in pale blue. note: { text, to } */
const BalanceCard = ({ wallet, note, className = '' }) => {
  const [hidden, setHidden] = useState(saved)
  const [whole, kobo] = nairaParts(wallet?.availableBalance)
  const locked = wallet?.lockedBalance || 0
  const Icon = hidden ? EyeOff : Eye

  const toggle = () => {
    setHidden(!hidden)
    try { localStorage.setItem(KEY, hidden ? '0' : '1') } catch { /* private window: it just isn't remembered */ }
  }

  return (
    <section aria-label="Balance" className={`relative flex flex-col items-center justify-center text-center rounded-[14px] bg-primary-600 text-white px-5 py-7 ${className}`}>
      <button
        type="button" onClick={toggle} aria-label={hidden ? 'Show amounts' : 'Hide amounts'} title={hidden ? 'Show amounts' : 'Hide amounts'}
        className="absolute top-3 right-3 flex items-center justify-center w-9 h-9 rounded-full bg-white text-primary-600 hover:bg-primary-100 focus-visible:outline-white"
      >
        <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
      </button>
      <p className="text-sm">Available balance</p>
      <p className="text-[38px] leading-[52px] font-semibold">
        {hidden ? <span aria-label="Amount hidden">∗ ∗ ∗ ∗</span> : <>{whole}<span className="text-aqua">{kobo}</span></>}
      </p>
      {note && (
        <Link to={note.to} className="py-0.5 text-[13px] underline underline-offset-4 hover:no-underline focus-visible:outline-white">{note.text}</Link>
      )}
      {locked > 0 && <p className="mt-0.5 text-[13px] text-primary-100">{hidden ? 'Some money is locked' : `${naira(locked)} more is locked`}</p>}
    </section>
  )
}

export default BalanceCard
