import React from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'

/** Every signed-in page sits in the same column, so moving between pages never shifts the layout. */
export const Page = ({ children }) => (
  <div className="mx-auto w-full max-w-[1120px] px-4 sm:px-6 lg:px-10 pt-6 lg:pt-10 pb-16">{children}</div>
)

export const PageHeader = ({ title, subtitle, back, actions }) => (
  <header className="mb-8">
    {back && (
      <Link to={back.to} className="inline-flex items-center gap-1 -ml-1 mb-3 text-sm font-semibold text-ink-soft hover:text-ink">
        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        {back.label}
      </Link>
    )}
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="min-w-0 max-w-2xl">
        <h1 className="text-[26px] leading-tight font-bold text-ink break-words">{title}</h1>
        {subtitle && <p className="mt-1 text-[15px] text-ink-soft">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  </header>
)

/** Main content with a narrow rail beside it on desktop, stacked on phones. */
export const Split = ({ main, side }) => (
  <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-x-14 gap-y-10 items-start">
    <div className="min-w-0 space-y-10">{main}</div>
    <aside className="min-w-0 space-y-10">{side}</aside>
  </div>
)

export const Section = ({ title, action, children, className = '' }) => (
  <section className={className}>
    <div className="flex items-center justify-between gap-4 min-h-9 mb-1">
      <h2 className="text-[17px] font-bold text-ink">{title}</h2>
      {action}
    </div>
    {children}
  </section>
)

export const TextLink = ({ to, onClick, children, className = '' }) => {
  const classes = `text-sm font-semibold text-primary-600 hover:text-primary-800 hover:underline underline-offset-4 disabled:opacity-50 ${className}`
  return to
    ? <Link to={to} className={classes}>{children}</Link>
    : <button type="button" onClick={onClick} className={classes}>{children}</button>
}

/** Label and value pairs, ruled like a statement. rows: [[label, value], …]; empty values are skipped. */
export const Facts = ({ rows, className = '' }) => (
  <dl className={`border-t border-line ${className}`}>
    {rows.filter(([, value]) => value !== undefined && value !== null && value !== '').map(([label, value]) => (
      <div key={label} className="flex items-baseline justify-between gap-6 py-2.5 border-b border-line text-[15px]">
        <dt className="text-ink-soft">{label}</dt>
        <dd className="font-semibold text-ink text-right min-w-0 break-words">{value}</dd>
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
        <dd className="text-[17px] font-bold text-ink break-words">{value}</dd>
      </div>
    ))}
  </dl>
)
