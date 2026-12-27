import React, { useId } from 'react'

const CONTROL = `w-full rounded-lg border bg-white px-3 text-[15px] text-ink placeholder:text-ink-soft/70
  focus:outline-none focus:border-primary-600 focus:ring-1 focus:ring-primary-600
  disabled:bg-wash disabled:text-ink-soft`

/** Label, control, then either the error or the hint. */
export const Field = ({ label, hint, error, children, className = '' }) => {
  const id = useId()
  const noteId = `${id}-note`
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-semibold text-ink mb-1.5">{label}</label>
      {children({ id, 'aria-describedby': error || hint ? noteId : undefined, 'aria-invalid': error ? true : undefined })}
      {(error || hint) && (
        <p id={noteId} className={`mt-1.5 text-sm ${error ? 'text-bad' : 'text-ink-soft'}`}>{error || hint}</p>
      )}
    </div>
  )
}

const border = (error) => (error ? 'border-bad' : 'border-line-strong')

const Input = ({ label, hint, error, prefix, wrapperClassName, className = '', ...rest }) => (
  <Field label={label} hint={hint} error={error} className={wrapperClassName}>
    {(aria) => (
      <div className="relative">
        {prefix && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[15px] text-ink-soft" aria-hidden="true">{prefix}</span>}
        <input {...aria} {...rest} className={`${CONTROL} h-11 ${border(error)} ${prefix ? 'pl-8' : ''} ${className}`} />
      </div>
    )}
  </Field>
)

export const Select = ({ label, hint, error, wrapperClassName, children, ...rest }) => (
  <Field label={label} hint={hint} error={error} className={wrapperClassName}>
    {(aria) => <select {...aria} {...rest} className={`${CONTROL} h-11 ${border(error)}`}>{children}</select>}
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
    <legend className="text-sm font-semibold text-ink mb-1.5">{legend}</legend>
    <div className="border border-line-strong rounded-lg divide-y divide-line overflow-hidden">
      {options.map((option) => (
        <label
          key={option.value}
          className={`flex items-start gap-3 px-4 py-3 cursor-pointer has-[:focus-visible]:bg-wash ${value === option.value ? 'bg-primary-50' : 'hover:bg-wash'}`}
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            className="mt-1 w-4 h-4 accent-primary-600"
          />
          <span className="flex-1 min-w-0">
            <span className="block text-[15px] font-semibold text-ink">{option.label}</span>
            {option.note && <span className="block text-sm text-ink-soft">{option.note}</span>}
          </span>
        </label>
      ))}
    </div>
  </fieldset>
)

export default Input
