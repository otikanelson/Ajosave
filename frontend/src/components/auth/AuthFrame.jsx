import React, { useRef, useState } from 'react'
import { ArrowLeft, Eye, EyeOff } from 'lucide-react'
import Input from '../ui/Input'
import { Steps } from '../ui/Page'

/** The white figure in a blue circle that sits on top of the panel */
const PersonMark = () => (
  <svg viewBox="0 0 86 86" className="w-[86px] h-[86px]" aria-hidden="true">
    <clipPath id="auth-round"><circle cx="43" cy="43" r="43" /></clipPath>
    <circle cx="43" cy="43" r="43" className="fill-primary-600" />
    <g clipPath="url(#auth-round)" fill="#fff"><circle cx="43" cy="29" r="14.5" /><path d="M20 90V65c0-12.700 10.300-21 23-21s23 8.300 23 21v25z" /></g>
  </svg>
)

/**
 * The frame of every step-by-step sign-in and sign-up page, the same as in the
 * mobile app: blue title, a blue circle, and the form on a rounded panel.
 */
const AuthFrame = ({ title, subtitle, step, steps, onBack, icon: Icon, onSubmit, footer, children }) => {
  const Body = onSubmit ? 'form' : 'div'
  return (
    <div className="app-shell font-brand min-h-dvh flex flex-col bg-white text-ink text-sm">
      <div className="px-5 pt-4 pb-[59px]">
        <button type="button" onClick={onBack} aria-label="Back" className="flex items-center justify-center w-11 h-11 -ml-2.5 rounded-[10px] text-primary-600 hover:bg-primary-50">
          <ArrowLeft className="w-6 h-6" aria-hidden="true" />
        </button>
        <div className="mx-auto max-w-sm mt-2 text-center">
          <h1 className="text-2xl font-semibold text-primary-600">{title}</h1>
          {subtitle && <p className="mt-0.5 text-ink-soft">{subtitle}</p>}
          {step && <Steps total={steps} current={step} />}
        </div>
      </div>
      <div className="flex-1 flex flex-col items-center px-6 pb-8 bg-panel rounded-t-[48px]">
        <div className="-mt-[43px] mb-5">
          {Icon
            ? <span className="flex items-center justify-center w-[86px] h-[86px] rounded-full bg-primary-600 text-white"><Icon className="w-[38px] h-[38px]" strokeWidth={1.8} aria-hidden="true" /></span>
            : <PersonMark />}
        </div>
        <Body onSubmit={onSubmit} noValidate={onSubmit ? true : undefined} className="flex-1 md:flex-none flex flex-col w-full max-w-md">
          <div className="space-y-4">{children}</div>
          {footer && <div className="mt-auto md:mt-0 pt-8">{footer}</div>}
        </Body>
      </div>
    </div>
  )
}

/** Ten digits after +234 */
export const PhoneInput = ({ label = 'Phone number', ...rest }) => (
  <Input label={label} type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="801 234 5678" maxLength={10} prefix="+234" className="!pl-[62px]" {...rest} />
)

export const PasswordInput = (props) => {
  const [shown, setShown] = useState(false)
  const Icon = shown ? EyeOff : Eye
  return (
    <div className="relative">
      <Input {...props} type={shown ? 'text' : 'password'} plain className="pr-12" />
      <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? 'Hide password' : 'Show password'} className="absolute right-1 top-6 flex items-center justify-center w-11 h-12 text-primary-600">
        <Icon className="w-5 h-5" aria-hidden="true" />
      </button>
    </div>
  )
}

/** Six boxes for a code. `digits` is an array of six strings. */
export const CodeBoxes = ({ digits, onDigit, onKey, onPaste, refs, disabled, error }) => {
  const own = useRef([])
  const inputs = refs || own
  return (
    <div className="flex gap-2" onPaste={onPaste} role="group" aria-label="6-digit code">
      {digits.map((digit, i) => (
        <input
          key={i} ref={(el) => { inputs.current[i] = el }} type="text" inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'} maxLength={1}
          aria-label={`Digit ${i + 1}`} value={digit} disabled={disabled} onChange={(e) => onDigit(e.target.value, i)} onKeyDown={(e) => onKey(e, i)}
          className={`flex-1 min-w-0 h-[58px] text-center text-[22px] font-semibold text-ink bg-white rounded-[10px] border ${error ? 'border-bad' : digit ? 'border-primary-300' : 'border-line'}
            focus:outline-none focus:border-primary-600 focus:ring-1 focus:ring-primary-600`}
        />
      ))}
    </div>
  )
}

export default AuthFrame
