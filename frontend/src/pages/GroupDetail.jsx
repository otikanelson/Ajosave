// frontend/src/pages/GroupDetail.jsx

import React, { useState, useEffect, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import groupService from '../services/groupServices'
import { api } from '../services/api'
import Button, { IconButton } from '../components/ui/Button'
import Tabs from '../components/ui/Tabs'
import { Page, PageHeader, Section, Split, Facts, TextLink } from '../components/ui/Page'
import { PageSkeleton, RowsSkeleton, ErrorState } from '../components/ui/States'
import { RotationCard } from '../components/groups/Rotation'
import InviteCode from '../components/groups/InviteCode'
import TransactionList from '../components/Wallet/TransactionList'
import { naira, shortDate, frequencyText, payoutOrderText, plural, txLabel } from '../utils/format'
import { groupStage, isMyTurn, myStanding, openSeats, potSize } from '../utils/rotation'

const MEMBER_STATUS = {
  completed: { text: 'Collected', tone: 'text-good' },
  current: { text: 'Collecting this round', tone: 'text-primary-700' },
  pending: { text: 'Waiting', tone: 'text-ink-soft' },
  missed: { text: 'Missed', tone: 'text-bad' },
}

const MemberRow = ({ member, index, isMe, started }) => {
  const status = MEMBER_STATUS[member.status] || MEMBER_STATUS.pending
  return (
    <li className="flex items-baseline gap-4 py-3.5 border-b border-line">
      <span className="w-6 text-ink-soft font-semibold flex-shrink-0">{index + 1}</span>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-ink break-words">
          {member.name}
          {isMe && <span className="text-ink-soft font-normal"> (you)</span>}
        </p>
        <p className="text-sm text-ink-soft">
          {member.role === 'Admin' ? 'Admin, joined' : 'Joined'} {shortDate(member.joinDate)}
        </p>
      </div>
      <div className="text-right">
        {started && <p className={`font-semibold ${status.tone}`}>{status.text}</p>}
        <p className="text-sm text-ink-soft">
          {plural(member.contributionsMade, 'contribution')}
          {member.missedContributions > 0 && <span className="text-bad font-semibold">, {member.missedContributions} missed</span>}
        </p>
      </div>
    </li>
  )
}

const GroupDetail = () => {
  const { id } = useParams()
  const { user } = useAuth()

  const [group, setGroup] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('members')

  // Transaction history state
  const [transactions, setTransactions] = useState([])
  const [loadingTx, setLoadingTx] = useState(false)
  const [txError, setTxError] = useState(null)

  useEffect(() => {
    fetchGroupDetail()
  }, [id])

  const fetchGroupDetail = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await groupService.getGroupById(id)
      setGroup(response.data.group)
    } catch (err) {
      console.error('❌ Failed to fetch group:', err)
      setError(err.message || 'Failed to load group details')
    } finally {
      setLoading(false)
    }
  }

  const fetchTransactions = useCallback(async () => {
    if (!id) return
    try {
      setLoadingTx(true)
      setTxError(null)
      const response = await api.get(`/groups/${id}/transactions`)
      setTransactions(response.data?.transactions || [])
    } catch (err) {
      setTxError(err.message || 'Failed to load transactions')
    } finally {
      setLoadingTx(false)
    }
  }, [id])

  useEffect(() => {
    if (activeTab === 'history') fetchTransactions()
  }, [activeTab, fetchTransactions])

  if (loading) return <PageSkeleton label="Loading group" />
  if (error) {
    return (
      <ErrorState title="This group didn’t load" message={error} onRetry={fetchGroupDetail}>
        <Button to="/groups" variant="secondary">Back to groups</Button>
      </ErrorState>
    )
  }
  if (!group) return null

  const active = group.status === 'active'
  const myTurn = isMyTurn(group, user)
  const seats = openSeats(group)
  const pot = potSize(group)
  const standing = myStanding(group, user)

  // Who a transaction belongs to, when the API includes it
  const txTitle = (tx) => {
    const name = tx.userId?.firstName && `${tx.userId.firstName} ${tx.userId.lastName || ''}`.trim()
    return name ? `${txLabel(tx.type)}, ${name}` : tx.description || txLabel(tx.type)
  }

  return (
    <Page>
      <PageHeader
        back={{ to: '/groups', label: 'Groups' }}
        title={group.name}
        subtitle={group.description}
        actions={
          <>
            <Button to={`/groups/${id}/chat`} variant="secondary">Open chat</Button>
            {myTurn && <Button to="/payment">Pay or collect</Button>}
          </>
        }
      />

      <Split
        main={
          <>
            <section aria-label="Rotation">
              <div className="flex flex-wrap items-center justify-between gap-x-6 min-h-9 mb-1">
                <h2 className="text-[17px] font-bold text-ink">{groupStage(group)}</h2>
                {standing && <p className={myTurn ? 'font-semibold text-primary-700' : 'text-ink-soft'}>{standing}</p>}
              </div>
              <RotationCard group={group} user={user} />
            </section>

            <section>
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <Tabs
                    label="Group records"
                    value={activeTab}
                    onChange={setActiveTab}
                    tabs={[
                      { id: 'members', label: `Members (${group.membersList.length})` },
                      { id: 'history', label: 'Payments' },
                    ]}
                  />
                </div>
                {activeTab === 'history' && (
                  <IconButton icon={RefreshCw} label="Refresh payments" onClick={fetchTransactions} disabled={loadingTx} />
                )}
              </div>

              {activeTab === 'members' && (
                <ul>
                  {group.membersList.map((member, index) => (
                    <MemberRow
                      key={member.userId?._id || member.userId}
                      member={member}
                      index={index}
                      isMe={(member.userId?._id || member.userId)?.toString() === user?._id?.toString()}
                      started={group.status !== 'pending'}
                    />
                  ))}
                </ul>
              )}

              {activeTab === 'history' && (
                loadingTx ? <div className="-mt-px"><RowsSkeleton /></div>
                : txError ? (
                  <p className="py-5 text-bad">{txError} <TextLink onClick={fetchTransactions} className="ml-1 text-[15px]">Try again</TextLink></p>
                )
                : transactions.length === 0 ? (
                  <p className="py-5 text-ink-soft">No payments yet. Contributions and payouts for this group will show here.</p>
                )
                : <TransactionList transactions={transactions} byMonth titleFor={txTitle} />
              )}
            </section>
          </>
        }
        side={
          <>
            {seats > 0 && ['active', 'pending'].includes(group.status) && (
              <Section title="Invite members">
                <p className="mb-3 text-ink-soft">{plural(seats, 'place')} left. Share this code with people you trust.</p>
                <InviteCode group={group} />
              </Section>
            )}

            <Section title="Details">
              <Facts rows={[
                ['Each person pays', `${naira(group.contributionAmount)}`],
                ['How often', frequencyText(group.frequency).replace(/^./, (c) => c.toUpperCase())],
                ['Full payout', naira(pot)],
                ['Paid in this round', active && `${naira(group.totalPool)}`],
                ['Next contribution', active && group.nextContribution && shortDate(group.nextContribution)],
                ['Next payout', active && group.nextPayout && shortDate(group.nextPayout)],
                ['Payout order', payoutOrderText(group.payoutOrder)],
                ['Started', group.startDate && shortDate(group.startDate, true)],
                ['Duration', plural(group.duration, 'month')],
                ['Admin', `${group.admin.firstName} ${group.admin.lastName}`],
                ['Credibility score', `${group.credibilityScore}%`],
                ['Invitation code', seats === 0 && <span className="tracking-wider">{group.invitationCode}</span>],
              ].filter(([, value]) => value)} />
            </Section>
          </>
        }
      />
    </Page>
  )
}

export default GroupDetail
