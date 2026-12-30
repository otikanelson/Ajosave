import React from 'react'
import { Link } from 'react-router-dom'

/** Quick actions, three to a row: an icon in a white circle over two short words. items: [{ icon, label, to | onClick }] */
const Tiles = ({ items, className = '' }) => (
  <div className={`grid grid-cols-3 gap-2.5 ${className}`}>
    {items.map(({ icon, label, to, onClick, disabled }) => {
      const Icon = icon
      const classes = 'flex flex-col justify-between items-start gap-2 min-h-[108px] p-3 max-[380px]:px-2 rounded-[14px] bg-wash text-left hover:bg-primary-100 transition-colors disabled:opacity-60'
      const [first, ...rest] = label.split(' ')
      const content = (
        <>
          <span className="flex items-center justify-center w-[38px] h-[38px] rounded-full bg-white text-primary-600">
            <Icon className="w-5 h-5" aria-hidden="true" />
          </span>
          <span className="text-[13px] max-[380px]:text-xs leading-[18px] font-medium text-ink">{first}<br />{rest.join(' ')}</span>
        </>
      )
      return to
        ? <Link key={label} to={to} aria-label={label} className={classes}>{content}</Link>
        : <button key={label} type="button" aria-label={label} onClick={onClick} disabled={disabled} className={classes}>{content}</button>
    })}
  </div>
)

export default Tiles
