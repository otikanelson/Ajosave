import React from 'react'
import { Link } from 'react-router-dom'

const VARIANTS = {
  primary: 'bg-primary-600 text-white hover:bg-primary-700 disabled:bg-line disabled:text-ink-soft',
  secondary: 'bg-white text-ink border border-line-strong hover:bg-wash disabled:text-ink-soft disabled:bg-wash',
  quiet: 'text-primary-600 hover:bg-primary-50 disabled:text-ink-soft disabled:bg-transparent',
}

const SIZES = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 text-[15px]',
}

/** Renders a link when `to` is set, a button otherwise. */
const Button = ({ variant = 'primary', size = 'md', to, block, busy, icon: Icon, className = '', children, disabled, type = 'button', ...rest }) => {
  const classes = `inline-flex items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap
    transition-colors disabled:cursor-not-allowed ${VARIANTS[variant]} ${SIZES[size]} ${block ? 'w-full' : ''} ${className}`

  const content = (
    <>
      {busy
        ? <span className="w-4 h-4 rounded-full border-2 border-current border-r-transparent animate-spin" aria-hidden="true" />
        : Icon && <Icon className="w-4 h-4" strokeWidth={2.2} aria-hidden="true" />}
      {children}
    </>
  )

  if (to) return <Link to={to} className={classes} {...rest}>{content}</Link>
  return <button type={type} className={classes} disabled={disabled || busy} {...rest}>{content}</button>
}

/** Square icon-only button. `label` is required for screen readers. */
export const IconButton = ({ icon, label, className = '', ...rest }) => {
  const Icon = icon
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center w-10 h-10 rounded-lg text-ink-soft hover:text-ink hover:bg-wash transition-colors disabled:opacity-50 ${className}`}
      {...rest}
    >
      <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
    </button>
  )
}

export default Button
