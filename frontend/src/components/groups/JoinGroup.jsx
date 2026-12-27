// frontend/src/components/groups/JoinGroup.jsx

import React, { useState } from 'react'
import { ChevronLeft } from 'lucide-react'
import { api } from '../../services/api'
import Button from '../ui/Button'
import Input from '../ui/Input'
import { Page, PageHeader, Section, Split, Facts } from '../ui/Page'
import { Notice } from '../ui/States'
import { naira, shortDate, frequencyText, payoutOrderText, plural } from '../../utils/format'
import { openSeats, potSize } from '../../utils/rotation'

const JoinGroup = () => {
  const [step, setStep] = useState('enterCode') // 'enterCode', 'reviewGroup', 'joined'
  const [groupCode, setGroupCode] = useState('')
  const [selectedGroup, setSelectedGroup] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleFindGroup = async () => {
    if (!groupCode.trim()) {
      setError('Please enter an invitation code')
      return
    }

    if (groupCode.length !== 6) {
      setError('Invitation code must be 6 characters')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      // Call API to find group by code
      const response = await api.get(`/groups/find/${groupCode.toUpperCase()}`)

      setSelectedGroup(response.data.group)
      setStep('reviewGroup')

    } catch (err) {
      console.error('❌ Failed to find group:', err)
      
      if (err.statusCode === 404) {
        setError('Invalid invitation code. Group not found.')
      } else if (err.message.includes('already a member')) {
        setError('You are already a member of this group')
      } else if (err.message.includes('full')) {
        setError('This group is full and cannot accept new members')
      } else {
        setError(err.message || 'Failed to find group. Please try again.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleJoinGroup = async () => {
    if (!selectedGroup) return

    setIsLoading(true)
    setError(null)

    try {
      // Call API to join group
      await api.post(`/groups/${selectedGroup._id}/join`)
      setStep('joined')

    } catch (err) {
      console.error('❌ Failed to join group:', err)
      
      if (err.message.includes('already a member')) {
        setError('You are already a member of this group')
      } else if (err.message.includes('full')) {
        setError('This group is full and cannot accept new members')
      } else {
        setError(err.message || 'Failed to join group. Please try again.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const back = () => {
    setStep('enterCode')
    setSelectedGroup(null)
    setError(null)
  }

  // ── Enter the code ──────────────────────────────────────────────────────────
  if (step === 'enterCode') {
    return (
      <Page>
        <PageHeader
          back={{ to: '/groups', label: 'Groups' }}
          title="Join a group"
          subtitle="Enter the 6-character code from the group’s admin."
        />
        <form
          className="max-w-sm space-y-5"
          onSubmit={(e) => { e.preventDefault(); handleFindGroup() }}
        >
          <Input
            label="Invitation code"
            type="text"
            value={groupCode}
            onChange={(e) => {
              setGroupCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
              setError(null)
            }}
            error={error}
            hint="For example, ABC123"
            maxLength={6}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            autoFocus
            disabled={isLoading}
            className="!h-14 !text-2xl font-bold tracking-[0.3em] uppercase"
          />
          <Button type="submit" busy={isLoading} disabled={groupCode.length !== 6}>
            {isLoading ? 'Finding group' : 'Find group'}
          </Button>
        </form>
      </Page>
    )
  }

  // ── Joined ──────────────────────────────────────────────────────────────────
  if (step === 'joined') {
    return (
      <Page>
        <PageHeader
          back={{ to: '/groups', label: 'Groups' }}
          title={`You’re in ${selectedGroup.name}`}
          subtitle="Here is what to expect next."
        />
        <div className="max-w-lg">
          <Facts rows={[
            ['Your contribution', `${naira(selectedGroup.contributionAmount)} ${frequencyText(selectedGroup.frequency)}`],
            ['First one due', selectedGroup.nextContribution && shortDate(selectedGroup.nextContribution)],
            ['When it’s your turn, you collect', naira(potSize(selectedGroup))],
          ]} />
          <Button className="mt-6" to={`/groups/${selectedGroup._id}`}>View group</Button>
        </div>
      </Page>
    )
  }

  // ── Review before joining ───────────────────────────────────────────────────
  const seats = openSeats(selectedGroup)

  return (
    <Page>
      <button
        type="button"
        onClick={back}
        disabled={isLoading}
        className="inline-flex items-center gap-1 -ml-1 mb-3 text-sm font-semibold text-ink-soft hover:text-ink disabled:opacity-50"
      >
        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        Use a different code
      </button>
      <PageHeader title={selectedGroup.name} subtitle={selectedGroup.description} />

      <Split
        main={
          <>
            <section>
              <p className="text-[17px] text-ink max-w-lg">
                You pay <strong>{naira(selectedGroup.contributionAmount)}</strong> {frequencyText(selectedGroup.frequency)}, and
                collect <strong>{naira(potSize(selectedGroup))}</strong> when it’s your turn.
              </p>
              <div className="mt-5 space-y-4">
                {error && <Notice>{error}</Notice>}
                <Button onClick={handleJoinGroup} busy={isLoading}>{isLoading ? 'Joining' : 'Join group'}</Button>
              </div>
            </section>

            <Section title={`Members (${selectedGroup.members.length} of ${selectedGroup.maxMembers})`}>
              <ul className="border-t border-line">
                {selectedGroup.membersList.map((member, index) => (
                  <li key={index} className="flex items-baseline justify-between gap-4 py-3 border-b border-line">
                    <span className="font-semibold text-ink min-w-0 break-words">
                      {member.name}
                      {member.role === 'Admin' && <span className="font-normal text-ink-soft"> (admin)</span>}
                    </span>
                    <span className="text-sm text-ink-soft whitespace-nowrap">Joined {shortDate(member.joinDate)}</span>
                  </li>
                ))}
              </ul>
            </Section>
          </>
        }
        side={
          <Section title="Details">
            <Facts rows={[
              ['Places left', seats],
              ['Status', selectedGroup.status === 'active' ? 'Active' : selectedGroup.status === 'pending' ? 'Not started yet' : selectedGroup.status],
              ['Next contribution', selectedGroup.nextContribution && shortDate(selectedGroup.nextContribution)],
              ['Payout order', payoutOrderText(selectedGroup.payoutOrder)],
              ['Duration', selectedGroup.duration && plural(selectedGroup.duration, 'month')],
              ['Credibility score', `${selectedGroup.credibilityScore}%`],
            ]} />
          </Section>
        }
      />
    </Page>
  )
}

export default JoinGroup
