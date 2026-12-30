import React from 'react'
import { AlertCircle } from 'lucide-react'
import Button from './Button'
import { Page } from './Page'

const Bar = ({ className }) => <div className={`rounded bg-line/70 ${className}`} />

/** Quiet placeholder with the shape of the page, instead of a full-screen spinner. */
export const PageSkeleton = ({ label = 'Loading' }) => (
  <Page>
    <div className="animate-pulse" role="status" aria-label={label}>
      <Bar className="h-7 w-52 mb-10" />
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-x-12 gap-y-8">
        <div>
          <Bar className="h-60 w-full mb-10" />
          <RowsSkeleton />
        </div>
        <div className="space-y-4">
          <Bar className="h-5 w-24" />
          <Bar className="h-9 w-44" />
          <Bar className="h-4 w-full" />
          <Bar className="h-4 w-full" />
        </div>
      </div>
    </div>
  </Page>
)

export const RowsSkeleton = ({ rows = 4 }) => (
  <div className="border-t border-line animate-pulse" role="status" aria-label="Loading">
    {Array.from({ length: rows }, (_, i) => (
      <div key={i} className="flex items-center justify-between py-4 border-b border-line">
        <Bar className="h-4 w-48" />
        <Bar className="h-4 w-20" />
      </div>
    ))}
  </div>
)

export const Notice = ({ tone = 'error', children }) => {
  const tones = {
    error: 'border-bad/30 bg-[#FFF4F3] text-bad',
    warn: 'border-due/30 bg-[#FFF9EE] text-due',
  }
  return (
    <div role={tone === 'error' ? 'alert' : undefined} className={`flex items-start gap-2.5 rounded-[10px] border px-3.5 py-3 text-sm ${tones[tone]}`}>
      <AlertCircle className="w-[18px] h-[18px] mt-0.5 flex-shrink-0" aria-hidden="true" />
      <div className="min-w-0">{children}</div>
    </div>
  )
}

export const ErrorState = ({ title, message, onRetry, children }) => (
  <Page>
    <div className="max-w-md pt-6" role="alert">
      <h1 className="text-xl font-semibold text-ink">{title}</h1>
      <p className="mt-2 text-sm text-ink-soft">{message}</p>
      <div className="mt-5 flex gap-2">
        <Button onClick={onRetry}>Try again</Button>
        {children}
      </div>
    </div>
  </Page>
)

export const EmptyState = ({ title, children, actions }) => (
  <div className="bg-wash rounded-[14px] p-6">
    <p className="text-base font-semibold text-ink">{title}</p>
    {children && <p className="mt-1 text-sm text-ink-soft max-w-md">{children}</p>}
    {actions && <div className="mt-5 flex flex-wrap gap-2">{actions}</div>}
  </div>
)
