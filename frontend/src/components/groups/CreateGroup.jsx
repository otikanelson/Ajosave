// frontend/src/components/groups/CreateGroup.jsx

import React, { useState } from 'react'
import { api } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import Button from '../ui/Button'
import Input, { Select, Textarea, RadioList } from '../ui/Input'
import { Page, PageHeader, Section, Split, Facts } from '../ui/Page'
import { Notice } from '../ui/States'
import { RotationCard } from './Rotation'
import InviteCode from './InviteCode'
import { naira, frequencyText, payoutOrderText, plural } from '../../utils/format'
import { rotationLength, rotationMonths } from '../../utils/rotation'

const FREQUENCIES = ['Daily', 'Weekly', 'Bi-Weekly', 'Monthly', 'Bi-Monthly']

const PAYOUT_ORDERS = [
  { value: 'random', label: 'Random draw', note: 'The order is drawn by chance.' },
  { value: 'firstCome', label: 'Order of joining', note: 'Whoever joins first collects first.' },
  { value: 'bidding', label: 'Bidding', note: 'Members bid for their place.' },
  { value: 'vote', label: 'Group vote', note: 'Members vote on who collects each round.' },
]

const capitalise = (text) => text.replace(/^./, (c) => c.toUpperCase())

const CreateGroup = () => {
  const { user } = useAuth()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [createdGroup, setCreatedGroup] = useState(null)

  const [groupData, setGroupData] = useState({
    // Group
    name: '',
    description: '',
    maxMembers: 5,
    duration: 5,

    // Contributions
    contributionAmount: 1000,
    frequency: 'Monthly',
    payoutOrder: 'random',

    // Invites
    emails: ''
  })

  const handleCreateGroup = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      const response = await api.post('/groups', {
        name: groupData.name,
        description: groupData.description,
        maxMembers: parseInt(groupData.maxMembers),
        duration: parseInt(groupData.duration),
        contributionAmount: parseFloat(groupData.contributionAmount),
        frequency: groupData.frequency,
        payoutOrder: groupData.payoutOrder,
        emails: groupData.emails
      })

      setCreatedGroup(response.data.group)
      window.scrollTo(0, 0)
    } catch (err) {
      console.error('❌ Group creation failed:', err)
      setError(err.message || 'Failed to create group. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const bind = (field) => ({
    value: groupData[field],
    onChange: (e) => setGroupData((prev) => ({ ...prev, [field]: e.target.value })),
  })

  // ── Created ─────────────────────────────────────────────────────────────────
  if (createdGroup) {
    return (
      <Page>
        <PageHeader
          back={{ to: '/groups', label: 'Groups' }}
          title={`${createdGroup.name} is ready`}
          subtitle="Share the code below. People use it to join your group."
        />
        <div className="max-w-lg space-y-9">
          <Section title="Invitation code"><InviteCode group={createdGroup} /></Section>
          <Facts rows={[
            ['Each person pays', `${naira(createdGroup.contributionAmount)} ${frequencyText(createdGroup.frequency)}`],
            ['Members', `Up to ${createdGroup.maxMembers}`],
            ['Payout order', payoutOrderText(createdGroup.payoutOrder)],
            ['Duration', plural(createdGroup.duration, 'month')],
          ]} />
          <Button to={`/groups/${createdGroup._id}`}>View group</Button>
        </div>
      </Page>
    )
  }

  // ── Form ────────────────────────────────────────────────────────────────────
  const members = Math.min(100, Math.max(0, parseInt(groupData.maxMembers) || 0))
  const amount = parseFloat(groupData.contributionAmount) || 0
  const fullRotation = rotationLength(members, groupData.frequency)
  const tooShort = members > 0 && parseInt(groupData.duration) < rotationMonths(members, groupData.frequency)

  const preview = {
    status: 'pending',
    maxMembers: members,
    currentTurn: 0,
    membersList: groupData.payoutOrder === 'firstCome' && user ? [{ userId: user._id, name: user.firstName, status: 'pending' }] : [],
  }

  const summary = (
    <Section title="How it adds up">
      <Facts className="mt-2" rows={[
        ['Each person pays', amount ? naira(amount) : 'Not set'],
        ['Each person collects', amount && members ? naira(amount * members) : 'Not set'],
        ['Everyone has collected in', fullRotation || 'Not set'],
      ]} />
      {members > 0 && members <= 24 && (
        <div className="mt-5">
          <p className="mb-2 text-sm text-ink-soft">One box for each member, ticked when they collect.</p>
          <RotationCard group={preview} user={user} size="mini" />
        </div>
      )}
    </Section>
  )

  return (
    <Page>
      <PageHeader back={{ to: '/groups', label: 'Groups' }} title="Create a group" />

      <Split
        main={
          <form onSubmit={handleCreateGroup} className="max-w-xl space-y-10">
            <Section title="Your group">
              <div className="space-y-5 mt-3">
                <Input label="Group name" type="text" placeholder="Office Colleagues" required minLength={2} maxLength={100} {...bind('name')} />
                <Textarea label="What is it for? (optional)" rows={2} maxLength={500} {...bind('description')} />
                <Input label="Number of members" type="number" inputMode="numeric" min="1" max="100" required hint="Between 1 and 100, including you" {...bind('maxMembers')} />
              </div>
            </Section>

            <Section title="Contributions">
              <div className="space-y-5 mt-3">
                <div className="grid sm:grid-cols-2 gap-5">
                  <Input label="Each person pays" type="number" inputMode="decimal" min="100" required prefix="₦" hint="₦100 or more" {...bind('contributionAmount')} />
                  <Select label="How often" {...bind('frequency')}>
                    {FREQUENCIES.map((f) => <option key={f} value={f}>{capitalise(frequencyText(f))}</option>)}
                  </Select>
                </div>
                <Input
                  label="Duration in months" type="number" inputMode="numeric" min="1" max="24" required
                  hint={tooShort
                    ? <span className="text-due font-semibold">{plural(members, 'member')} need {fullRotation} for everyone to collect.</span>
                    : '1 to 24 months'}
                  {...bind('duration')}
                />
                <RadioList
                  legend="Who collects first?"
                  name="payoutOrder"
                  value={groupData.payoutOrder}
                  onChange={(value) => setGroupData((prev) => ({ ...prev, payoutOrder: value }))}
                  options={PAYOUT_ORDERS}
                />
              </div>
            </Section>

            <Section title="Invites">
              <div className="mt-3">
                <Textarea label="Email addresses (optional)" rows={2} placeholder="tunde@example.com, zainab@example.com" hint="Separate them with commas. You’ll also get a code to share." {...bind('emails')} />
              </div>
            </Section>

            <div className="lg:hidden">{summary}</div>

            <div className="space-y-4">
              {error && <Notice>{error}</Notice>}
              <Button type="submit" busy={isLoading}>{isLoading ? 'Creating group' : 'Create group'}</Button>
            </div>
          </form>
        }
        side={
          <div className="hidden lg:block">{summary}</div>
        }
      />
    </Page>
  )
}

export default CreateGroup
