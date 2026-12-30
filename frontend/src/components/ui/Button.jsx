import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

const VARIANTS = {
  primary: 'bg-primary-600 text-white hover:bg-primary-700 disabled:bg-line disabled:text-ink-soft',
  secondary: 'bg-white text-ink border border-line-strong hover:bg-wash disabled:text-ink-soft disabled:bg-wash',
  white: 'bg-white text-primary-700 hover:bg-primary-100',
  quiet: 'text-primary-600 hover:bg-primary-50 disabled:text-ink-soft disabled:bg-transparent',
}

const SIZES = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-[18px] text-sm',
  lg: 'h-[58px] px-6 text-lg !font-semibold',
}

/** Renders a link when `to` is set, a button otherwise. */
const Button = ({ variant = 'primary', size = 'md', to, block, busy, icon: Icon, className = '', children, disabled, type = 'button', ...rest }) => {
  const classes = `inline-flex items-center justify-center gap-2 rounded-[10px] font-medium whitespace-nowrap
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

/**
 * The main button of a form: the label on the left, an arrow over two circles on the right.
 * `ready={false}` turns it pale while the form is incomplete. Pressing it then says what is missing.
 */
export const ActionButton = ({ ready = true, busy, pale, compact, to, disabled, className = '', children, type = 'button', ...rest }) => {
  const classes = `relative overflow-hidden w-full flex items-center justify-between gap-4 pl-4 pr-5 rounded-[10px] font-semibold text-left
    transition-colors disabled:cursor-not-allowed ${compact ? 'h-[60px] text-[17px]' : 'h-[72px] text-xl'} ${
      pale ? 'bg-primary-100 text-primary-700 hover:bg-primary-200'
      : !ready || disabled ? 'bg-[#7D9FF8] text-white'
      : 'bg-primary-600 text-white hover:bg-primary-700'} ${className}`
  const circle = `absolute w-[146px] h-[146px] rounded-full pointer-events-none ${pale ? 'bg-primary-600/[0.09]' : 'bg-white/20'}`
  const content = (
    <>
      <span className={`${circle} -right-[30px] bottom-0.5`} aria-hidden="true" />
      <span className={`${circle} -right-[38px] top-1.5`} aria-hidden="true" />
      <span className="relative truncate">{children}</span>
      {busy
        ? <span className="relative w-6 h-6 rounded-full border-2 border-current border-r-transparent animate-spin" aria-hidden="true" />
        : <ArrowRight className={`relative flex-shrink-0 ${compact ? 'w-6 h-6' : 'w-[30px] h-[30px]'}`} strokeWidth={1.6} aria-hidden="true" />}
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
      className={`inline-flex items-center justify-center w-10 h-10 rounded-[10px] text-ink-soft hover:text-ink hover:bg-wash transition-colors disabled:opacity-50 ${className}`}
      {...rest}
    >
      <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
    </button>
  )
}

export default Button
