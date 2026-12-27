import React from 'react'
import { Copy, Share2 } from 'lucide-react'
import Button from '../ui/Button'
import { useInvite } from '../../hooks/useInvite'

/** Invitation code with copy and share. */
const InviteCode = ({ group }) => {
  const { copyCode, shareInvite } = useInvite()
  return (
    <div>
      <p className="font-bold text-2xl tracking-[0.14em] text-ink select-all">{group.invitationCode}</p>
      <div className="mt-3 flex gap-2">
        <Button size="sm" variant="secondary" icon={Copy} onClick={() => copyCode(group)}>Copy code</Button>
        <Button size="sm" variant="secondary" icon={Share2} onClick={() => shareInvite(group)}>Share invite</Button>
      </div>
    </div>
  )
}

export default InviteCode
