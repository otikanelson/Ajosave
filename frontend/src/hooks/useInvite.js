import { useToast } from '../components/common/Toast'

/** Copy or share a group's invitation code, with a toast instead of a browser alert. */
export const useInvite = () => {
  const toast = useToast()

  const copy = async (text, done) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(done)
    } catch {
      toast.error('Could not copy. Select the code and copy it by hand.')
    }
  }

  const copyCode = (group) => copy(group.invitationCode, `Code ${group.invitationCode} copied`)

  const shareInvite = async (group) => {
    const text = `Join my savings group "${group.name}" on AjoSave! Use code: ${group.invitationCode}`
    if (!navigator.share) return copy(text, 'Invite message copied')
    try {
      await navigator.share({ title: 'Join My Savings Group', text })
    } catch (err) {
      if (err.name !== 'AbortError') copy(text, 'Invite message copied')
    }
  }

  return { copyCode, shareInvite }
}
