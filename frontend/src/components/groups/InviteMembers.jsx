import React, { useState } from 'react'
import art from '../../assets/images/art-invite.svg'
import Button, { ActionButton } from '../ui/Button'
import Input from '../ui/Input'
import InviteCode from './InviteCode'
import { inviteLink, parseContact } from '../../utils/rotation'

/** Invite one person at a time by phone or email, or share the code. Step 3 of creating a group. */
const InviteMembers = ({ group, onDone, later }) => {
  const [who, setWho] = useState('')
  const [error, setError] = useState(null)
  const [sent, setSent] = useState(0)
  const to = parseContact(who)

  const invite = (e) => {
    e.preventDefault()
    if (!to) { setError('Enter a full email address or phone number'); return }
    const link = inviteLink(to, group)
    if (to.email) window.location.href = link
    else window.open(link, '_blank', 'noopener')
    setSent((n) => n + 1)
    setWho('')
  }

  return (
    <form onSubmit={invite} className="mx-auto max-w-lg space-y-5">
      <img src={art} alt="" width="210" height="149" className="mx-auto" />
      <Input
        label="Email address or phone number" placeholder="0801 234 5678" autoComplete="off" value={who} error={error} valid={!!to}
        hint="Opens WhatsApp or your email with the invitation written for you."
        onChange={(e) => { setWho(e.target.value); setError(null) }}
      />
      <div className="bg-white rounded-[14px] p-4">
        <p className="text-center text-[13px] font-medium text-ink-soft">Or share the group code</p>
        <InviteCode group={group} />
      </div>
      <div className="space-y-1">
        <ActionButton type="submit" ready={!!to}>Invite</ActionButton>
        <Button block variant="quiet" onClick={onDone}>{sent ? 'Done' : later}</Button>
      </div>
    </form>
  )
}

export default InviteMembers
