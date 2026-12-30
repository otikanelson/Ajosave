import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

/** Every signed-in page sits in the same column. `form` puts it on the pale background fields need. */
export const Page = ({ children, form }) => (
  <div className={form ? 'bg-wash min-h-[calc(100dvh-7.5rem)] md:min-h-dvh' : ''}>
    <div className="mx-auto w-full max-w-[1120px] px-5 sm:px-6 lg:px-10 pt-4 md:pt-7 lg:pt-9 pb-16">{children}</div>
  </div>
)

/** Which step you are on */
export const Steps = ({ total, current }) => (
  <div className="mx-auto mt-4 w-full max-w-[280px] flex gap-1.5" role="progressbar" aria-label="Progress" aria-valuemin={1} aria-valuemax={total} aria-valuenow={current}>
    {Array.from({ length: total }, (_, i) => <span key={i} className={`flex-1 h-[7px] rounded ${i < current ? 'bg-primary-400' : 'bg-primary-200'}`} />)}
  </div>
)

const BackArrow = ({ to, label, onClick, disabled }) => {
  const classes = 'inline-flex items-center justify-center w-11 h-11 -ml-2.5 rounded-[10px] text-primary-600 hover:bg-primary-50 disabled:opacity-50'
  const icon = <ArrowLeft className="w-6 h-6" aria-hidden="true" />
  return to
    ? <Link to={to} aria-label={`Back to ${label}`} title={label} className={classes}>{icon}</Link>
    : <button type="button" onClick={onClick} disabled={disabled} aria-label={`Back to ${label}`} title={label} className={classes}>{icon}</button>
}

/**
 * The top of a page. With `back`, it is a page you went into: a blue arrow on
 * the left and a blue title in the middle, like the mobile app. Without it, the
 * title sits on the left.
 * back: { to, label } or { onClick, label }
 */
export const PageHeader = ({ title, subtitle, back, actions, step, steps }) => {
  if (back) {
    return (
      <header className="mb-8 lg:grid lg:grid-cols-[1fr_minmax(0,26rem)_1fr] lg:items-start">
        <div><BackArrow {...back} /></div>
        <div className="mx-auto max-w-lg text-center">
          <h1 className="text-2xl font-semibold text-primary-600 break-words">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-ink-soft">{subtitle}</p>}
          {step && <Steps total={steps} current={step} />}
        </div>
        {actions && <div className="mt-4 lg:mt-0 flex flex-wrap justify-center lg:justify-end gap-2">{actions}</div>}
      </header>
    )
  }
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="min-w-0 max-w-2xl">
        <h1 className="text-2xl font-semibold text-ink break-words">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-ink-soft">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}

/** Main content with a narrow rail beside it on desktop, stacked on phones. */
export const Split = ({ main, side }) => (
  <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-x-12 gap-y-8 items-start">
    <div className="min-w-0 space-y-8">{main}</div>
    <aside className="min-w-0 space-y-8">{side}</aside>
  </div>
)

export const Section = ({ title, action, children, className = '' }) => (
  <section className={className}>
    <div className="flex items-center justify-between gap-4 min-h-9 mb-1">
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      {action}
    </div>
    {children}
  </section>
)

export const TextLink = ({ to, onClick, children, className = '' }) => {
  const classes = `text-sm font-medium text-primary-600 hover:text-primary-800 hover:underline underline-offset-4 disabled:opacity-50 ${className}`
  return to
    ? <Link to={to} className={classes}>{children}</Link>
    : <button type="button" onClick={onClick} className={classes}>{children}</button>
}

/** Label and value pairs, ruled like a statement. rows: [[label, value], …]; empty values are skipped. */
export const Facts = ({ rows, className = '' }) => (
  <dl className={`border-t border-line ${className}`}>
    {rows.filter(([, value]) => value !== undefined && value !== null && value !== '').map(([label, value]) => (
      <div key={label} className="flex items-baseline justify-between gap-6 py-2.5 border-b border-line text-sm">
        <dt className="text-ink-soft">{label}</dt>
        <dd className="font-medium text-ink text-right min-w-0 break-words">{value}</dd>
      </div>
    ))}
  </dl>
)

/** Up to four figures in one ruled row, two by two on phones. items: [[label, value], …] */
export const Stats = ({ items, className = '' }) => (
  <dl className={`grid grid-cols-2 sm:grid-cols-4 border-y border-line ${className}`}>
    {items.map(([label, value], i) => (
      <div
        key={label}
        className={`py-3.5 ${i % 2 ? 'pl-4 border-l border-line' : ''} ${i > 1 ? 'border-t sm:border-t-0 border-line' : ''} ${i === 2 ? 'sm:pl-4 sm:border-l' : ''}`}
      >
        <dt className="text-sm text-ink-soft">{label}</dt>
        <dd className="text-base font-semibold text-ink break-words">{value}</dd>
      </div>
    ))}
  </dl>
)
