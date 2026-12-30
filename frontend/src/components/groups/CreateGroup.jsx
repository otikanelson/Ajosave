// frontend/src/components/groups/CreateGroup.jsx
// Three steps, the same as in the mobile app: the group, the contributions, the invitations.

import React, { useEffect, useState } from 'react'
import { api } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import Button, { ActionButton } from '../ui/Button'
import Input, { Select, Textarea, RadioList } from '../ui/Input'
import { Page, PageHeader, Facts } from '../ui/Page'
import { Notice } from '../ui/States'
import { RotationCard } from './Rotation'
import InviteMembers from './InviteMembers'
import { capitalise, naira, frequencyText, plural } from '../../utils/format'
import { rotationLength, rotationMonths } from '../../utils/rotation'

const FREQUENCIES = ['Daily', 'Weekly', 'Bi-Weekly', 'Monthly', 'Bi-Monthly']

// The server always pays out in the order people joined. The others have no code behind them yet.
const PAYOUT_ORDERS = [
  { value: 'firstCome', label: 'Order of joining', note: 'Whoever joins first collects first.' },
  { value: 'random', label: 'Random draw', note: 'The order is drawn by chance. Not ready yet.', disabled: true },
  { value: 'bidding', label: 'Bidding', note: 'Members bid for their place. Not ready yet.', disabled: true },
  { value: 'vote', label: 'Group vote', note: 'Members vote on who collects each round. Not ready yet.', disabled: true },
]

const HEAD = {
  1: { title: 'Create group', subtitle: 'Step 1 of 3: Tell us about your group' },
  2: { title: 'Contributions', subtitle: 'Step 2 of 3: Decide who pays what, and when' },
  3: { title: 'Invite members', subtitle: 'Step 3 of 3: Send invitations to start your savings group' },
}

const CreateGroup = () => {
  const { user } = useAuth()
  const [step, setStep] = useState(1) // 1, 2, 3, then 4 for the welcome
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [errors, setErrors] = useState({})
  const [createdGroup, setCreatedGroup] = useState(null)
  const [groupData, setGroupData] = useState({
    name: '', description: '', maxMembers: 5,
    contributionAmount: 1000, frequency: 'Monthly', payoutOrder: 'firstCome',
    duration: null, // follows the number of members until someone types their own
  })

  useEffect(() => { window.scrollTo(0, 0) }, [step])

  const members = Math.min(100, Math.max(0, parseInt(groupData.maxMembers) || 0))
  const amount = parseFloat(groupData.contributionAmount) || 0
  const needed = rotationMonths(members, groupData.frequency)
  const duration = groupData.duration ?? Math.min(24, needed)
  const fullRotation = rotationLength(members, groupData.frequency)
  const tooShort = members > 0 && parseInt(duration) < needed

  const problems = step === 1 ? {
    name: groupData.name.trim().length < 2 && 'Give your group a name',
    maxMembers: members < 2 && 'A group needs at least 2 members',
  } : {
    contributionAmount: amount < 100 && 'Enter ₦100 or more',
    duration: !(parseInt(duration) >= 1 && parseInt(duration) <= 24) && 'Enter 1 to 24 months',
  }
  const ready = !Object.values(problems).some(Boolean)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrors(problems)
    if (!ready) return
    if (step === 1) { setStep(2); return }

    setIsLoading(true)
    setError(null)
    try {
      const response = await api.post('/groups', {
        name: groupData.name.trim(),
        description: groupData.description,
        maxMembers: members,
        duration: parseInt(duration),
        contributionAmount: amount,
        frequency: groupData.frequency,
        payoutOrder: groupData.payoutOrder,
      })
      setCreatedGroup(response.data.group)
      setStep(3)
    } catch (err) {
      console.error('❌ Group creation failed:', err)
      setError(err.message || 'Failed to create group. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const bind = (field) => ({
    value: groupData[field],
    error: errors[field] || undefined,
    onChange: (e) => {
      const { value } = e.target
      setGroupData((prev) => ({ ...prev, [field]: value }))
      setErrors((prev) => ({ ...prev, [field]: null }))
    },
  })

  // ── The welcome at the end ──────────────────────────────────────────────────
  if (step === 4) {
    return (
      <div className="flex flex-col bg-primary-100 min-h-[calc(100dvh-8rem)] md:min-h-dvh">
        <div className="flex-1 flex flex-col items-center justify-center gap-10 px-5 py-12 text-center">
          <h1 className="text-primary-600"><span className="block text-2xl font-semibold">Welcome</span><span className="block text-3xl font-bold">Onboard</span></h1>
          <p className="text-xl leading-[30px] text-ink">Thank you for founding<br />{createdGroup.name}<br />with us!</p>
        </div>
        <div className="bg-primary-600 rounded-t-[48px] px-8 pt-10 pb-10 text-center text-white">
          <p className="mx-auto max-w-sm">You can start the group once others have joined. The first round begins then.</p>
          <Button to={`/groups/${createdGroup._id}`} size="lg" variant="white" className="mt-5 w-full max-w-[420px] !rounded-full">Open group</Button>
        </div>
      </div>
    )
  }

  const back = step === 2 ? { label: 'step 1', onClick: () => setStep(1), disabled: isLoading } : { to: '/groups', label: 'Groups' }
  return (
    <Page form>
      <PageHeader back={back} {...HEAD[step]} step={step} steps={3} />

      {step === 3 && <InviteMembers group={createdGroup} later="I will do this later" onDone={() => setStep(4)} />}

      {step === 1 && (
        <form onSubmit={handleSubmit} noValidate className="mx-auto max-w-lg space-y-5">
          <Input label="Group name" type="text" placeholder="Office Colleagues" maxLength={100} valid={groupData.name.trim().length >= 2} {...bind('name')} />
          <Textarea label="What is it for? (optional)" rows={3} maxLength={500} {...bind('description')} />
          <Input label="Number of members" type="number" inputMode="numeric" min="2" max="100" valid={members >= 2} hint="Between 2 and 100, including you" {...bind('maxMembers')} />
          <div className="pt-4"><ActionButton type="submit" ready={ready}>Continue</ActionButton></div>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleSubmit} noValidate className="mx-auto max-w-lg lg:max-w-none lg:grid lg:grid-cols-2 lg:gap-x-12 lg:items-start">
          <div className="space-y-5">
            {error && <Notice>{error}</Notice>}
            <Input label="Each person pays" type="number" inputMode="decimal" min="100" prefix="₦" hint="₦100 or more" valid={amount >= 100} {...bind('contributionAmount')} />
            <Select label="How often" {...bind('frequency')}>
              {FREQUENCIES.map((f) => <option key={f} value={f}>{capitalise(frequencyText(f))}</option>)}
            </Select>
            <Input
              label="Duration in months" type="number" inputMode="numeric" min="1" max="24"
              hint={tooShort ? <span className="text-due font-medium">{plural(members, 'member')} need {fullRotation} for everyone to collect.</span> : '1 to 24 months'}
              {...bind('duration')} value={duration}
            />
            <RadioList
              legend="Who collects first?" name="payoutOrder" value={groupData.payoutOrder} options={PAYOUT_ORDERS}
              onChange={(value) => setGroupData((prev) => ({ ...prev, payoutOrder: value }))}
            />
          </div>
          <div className="mt-5 lg:mt-6 space-y-5">
            <section className="bg-white rounded-[14px] p-4 sm:p-5">
              <h2 className="mb-3 text-base font-semibold text-ink">How it adds up</h2>
              <Facts rows={[
                ['Each person pays', amount ? naira(amount) : 'Not set'],
                ['Each person collects', amount && members ? naira(amount * members) : 'Not set'],
                ['Everyone has collected in', fullRotation || 'Not set'],
              ]} />
              {members <= 24 && (
                <div className="mt-4">
                  <RotationCard
                    size="mini" user={user}
                    group={{ status: 'pending', maxMembers: members, currentTurn: 0, membersList: user ? [{ userId: user._id, name: user.firstName, status: 'pending' }] : [] }}
                  />
                </div>
              )}
            </section>
            <ActionButton type="submit" busy={isLoading} ready={ready}>{isLoading ? 'Creating group' : 'Create group'}</ActionButton>
          </div>
        </form>
      )}
    </Page>
  )
}

export default CreateGroup
