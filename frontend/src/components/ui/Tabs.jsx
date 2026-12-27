import React from 'react'

/** Underlined tabs. tabs: [{ id, label }] */
const Tabs = ({ tabs, value, onChange, label }) => (
  <div role="tablist" aria-label={label} className="flex gap-6 border-b border-line overflow-x-auto scrollbar-hide">
    {tabs.map((tab) => {
      const active = tab.id === value
      return (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange(tab.id)}
          className={`h-11 border-y-2 border-t-transparent text-[15px] font-semibold whitespace-nowrap transition-colors focus-visible:-outline-offset-2 ${
            active ? 'border-b-primary-600 text-ink' : 'border-b-transparent text-ink-soft hover:text-ink'
          }`}
        >
          {tab.label}
        </button>
      )
    })}
  </div>
)

export default Tabs
