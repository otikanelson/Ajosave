import React from 'react'
import { X } from 'lucide-react'
import { IconButton } from '../../ui/Button'
import { timeAgo } from '../../../utils/format'

const SEVERITY = {
  critical: { label: 'Critical', tone: 'text-bad' },
  warning: { label: 'Warning', tone: 'text-due' },
  info: { label: 'For information', tone: 'text-ink-soft' },
}

/** Open alerts, most serious first (the API sorts them). */
export default function AlertsCard({ alerts, onDismiss }) {
  if (alerts.length === 0) {
    return <p className="py-3 border-t border-line text-ink-soft">No open alerts.</p>
  }

  return (
    <ul className="border-t border-line">
      {alerts.map((alert) => {
        const severity = SEVERITY[alert.severity] || SEVERITY.info
        return (
          <li key={alert._id} className="flex items-start gap-2 py-3 border-b border-line">
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-ink break-words">{alert.title || alert.message}</p>
              {alert.description && <p className="text-sm text-ink-soft break-words">{alert.description}</p>}
              <p className="mt-0.5 text-sm text-ink-soft">
                <span className={`font-semibold ${severity.tone}`}>{severity.label}</span>, {timeAgo(alert.createdAt)}
              </p>
            </div>
            {onDismiss && <IconButton icon={X} label="Dismiss alert" onClick={() => onDismiss(alert._id)} className="-mr-2.5 -mt-2" />}
          </li>
        )
      })}
    </ul>
  )
}
