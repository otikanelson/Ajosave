import React from 'react'

/** Filter tabs, tiles like the ones in the navigation. tabs: [{ id, label }] */
const Tabs = ({ tabs, value, onChange, label }) => (
  <div role="tablist" aria-label={label} className="flex gap-2 overflow-x-auto scrollbar-hide py-1 -my-1 px-0.5 -mx-0.5">
    {tabs.map((tab) => {
      const active = tab.id === value
      return (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange(tab.id)}
          className={`h-10 px-3.5 rounded-[10px] text-[13px] font-medium whitespace-nowrap transition-colors ${
            active ? 'bg-primary-600 text-white' : 'bg-wash text-ink hover:bg-primary-100'
          }`}
        >
          {tab.label}
        </button>
      )
    })}
  </div>
)

export default Tabs
