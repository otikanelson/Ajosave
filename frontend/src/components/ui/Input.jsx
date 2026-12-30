import React, { useId } from 'react'
import { ChevronDown, CircleCheck, CircleX } from 'lucide-react'

const CONTROL = `w-full rounded-[10px] border bg-white px-3.5 text-sm text-ink placeholder:text-ink-soft/70
  focus:outline-none focus:border-primary-600 focus:ring-1 focus:ring-primary-600
  disabled:bg-wash disabled:text-ink-soft`

/** Label, control, then either the error or the hint. */
export const Field = ({ label, hint, error, children, className = '' }) => {
  const id = useId()
  const noteId = `${id}-note`
  return (
    <div className={className}>
      <label htmlFor={id} className={`block ml-3.5 mb-1 text-[13px] font-medium ${error ? 'text-bad' : 'text-ink-soft'}`}>{label}</label>
      {children({ id, 'aria-describedby': error || hint ? noteId : undefined, 'aria-invalid': error ? true : undefined })}
      {(error || hint) && (
        <p id={noteId} className={`mt-1 ml-3.5 text-xs ${error ? 'text-bad' : 'text-ink-soft'}`}>{error || hint}</p>
      )}
    </div>
  )
}

const border = (error) => (error ? 'border-bad' : 'border-line')

/** `valid` shows a green tick once the answer is right. `plain` leaves room for a button of your own there. */
const Input = ({ label, hint, error, prefix, valid, plain, wrapperClassName, className = '', ...rest }) => (
  <Field label={label} hint={hint} error={error} className={wrapperClassName}>
    {(aria) => (
      <div className="relative">
        {prefix && <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-ink-soft" aria-hidden="true">{prefix}</span>}
        <input {...aria} {...rest} className={`${CONTROL} h-12 ${border(error)} ${prefix ? 'pl-8' : ''} ${!plain && (error || valid) ? 'pr-11' : ''} ${className}`} />
        {plain ? null : error
          ? <CircleX className="absolute right-3.5 top-1/2 -translate-y-1/2 w-[21px] h-[21px] text-bad" aria-hidden="true" />
          : valid && <CircleCheck className="absolute right-3.5 top-1/2 -translate-y-1/2 w-[21px] h-[21px] text-good-fill" aria-hidden="true" />}
      </div>
    )}
  </Field>
)

export const Select = ({ label, hint, error, wrapperClassName, children, ...rest }) => (
  <Field label={label} hint={hint} error={error} className={wrapperClassName}>
    {(aria) => (
      <div className="relative">
        <select {...aria} {...rest} className={`${CONTROL} h-12 pr-10 appearance-none ${border(error)}`}>{children}</select>
        <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-ink-soft pointer-events-none" aria-hidden="true" />
      </div>
    )}
  </Field>
)

export const Textarea = ({ label, hint, error, wrapperClassName, rows = 3, ...rest }) => (
  <Field label={label} hint={hint} error={error} className={wrapperClassName}>
    {(aria) => <textarea {...aria} {...rest} rows={rows} className={`${CONTROL} py-2.5 leading-relaxed ${border(error)}`} />}
  </Field>
)

/** A list of choices where one is picked. options: [{ value, label, note, disabled }] */
export const RadioList = ({ legend, name, value, onChange, options }) => (
  <fieldset>
    <legend className="ml-3.5 mb-1 text-[13px] font-medium text-ink-soft">{legend}</legend>
    <div className="border border-line rounded-[10px] divide-y divide-line overflow-hidden bg-white">
      {options.map((option) => (
        <label
          key={option.value}
          className={`flex items-start gap-3 px-4 py-3 has-[:focus-visible]:bg-wash ${option.disabled ? 'cursor-not-allowed' : 'cursor-pointer'} ${value === option.value ? 'bg-primary-50' : option.disabled ? '' : 'hover:bg-wash'}`}
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            disabled={option.disabled}
            onChange={() => onChange(option.value)}
            className="mt-1 w-4 h-4 accent-primary-600"
          />
          <span className="flex-1 min-w-0">
            <span className={`block text-sm font-medium ${option.disabled ? 'text-ink-soft' : 'text-ink'}`}>{option.label}</span>
            {option.note && <span className="block text-[13px] text-ink-soft">{option.note}</span>}
          </span>
        </label>
      ))}
    </div>
  </fieldset>
)

export default Input
