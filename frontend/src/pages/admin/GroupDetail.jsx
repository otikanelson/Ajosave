import React, { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import adminServices from '../../services/adminServices'
import Button, { IconButton } from '../../components/ui/Button'
import Tabs from '../../components/ui/Tabs'
import Table from '../../components/ui/Table'
import { Page, PageHeader, Section, Split, Facts } from '../../components/ui/Page'
import { PageSkeleton, ErrorState } from '../../components/ui/States'
import { RotationCard } from '../../components/groups/Rotation'
import { groupStage, potSize } from '../../utils/rotation'
import { naira, shortDate, frequencyText, payoutOrderText, plural, txLabel } from '../../utils/format'

const MEMBER_STATUS = {
  completed: { text: 'Collected', tone: 'text-good' },
  current: { text: 'Collecting this round', tone: 'text-primary-700' },
  pending: { text: 'Waiting', tone: 'text-ink-soft' },
  missed: { text: 'Missed', tone: 'text-bad' },
}

const TX_TONE = { completed: 'text-ink-soft', pending: 'text-due', failed: 'text-bad', cancelled: 'text-bad' }

const memberName = (member) =>
  (member.userId?.firstName ? `${member.userId.firstName} ${member.userId.lastName}` : member.name || 'Unknown user')

const memberColumns = [
  {
    key: 'name',
    label: 'Name',
    render: (member) => (
      <>
        <p className="font-semibold text-ink">
          {memberName(member)}
          {member.role?.toLowerCase() === 'admin' && <span className="font-normal text-ink-soft"> (admin)</span>}
        </p>
        <p className="text-sm text-ink-soft whitespace-nowrap">{member.userId?.phoneNumber || 'No phone number'}</p>
      </>
    ),
  },
  { key: 'joined', label: 'Joined', className: 'hidden sm:table-cell whitespace-nowrap', render: (member) => (member.joinDate ? shortDate(member.joinDate) : 'Unknown') },
  {
    key: 'contributions',
    label: 'Contributions',
    className: 'text-right',
    render: (member) => (
      <>
        {member.contributionsMade ?? 0}
        {member.missedContributions > 0 && <span className="font-semibold text-bad">, {member.missedContributions} missed</span>}
      </>
    ),
  },
  {
    key: 'status',
    label: 'Turn',
    className: 'text-right',
    render: (member) => {
      const status = MEMBER_STATUS[member.status] || MEMBER_STATUS.pending
      return <span className={`font-semibold ${status.tone}`}>{status.text}</span>
    },
  },
]

const transactionColumns = [
  {
    key: 'type',
    label: 'Type',
    render: (tx) => (
      <>
        <p className="font-semibold text-ink">{txLabel(tx.type)}</p>
        <p className="text-sm text-ink-soft break-all">{tx.transactionId || tx._id?.slice(-8)}</p>
      </>
    ),
  },
  { key: 'date', label: 'Date', className: 'whitespace-nowrap', render: (tx) => (tx.createdAt ? shortDate(tx.createdAt) : 'Unknown') },
  { key: 'status', label: 'Status', render: (tx) => <span className={`font-semibold capitalize ${TX_TONE[tx.status] || 'text-ink-soft'}`}>{tx.status}</span> },
  { key: 'amount', label: 'Amount', className: 'text-right', render: (tx) => <span className="font-bold">{naira(tx.amount)}</span> },
]

export default function GroupDetail() {
  const { id } = useParams()
  const [group, setGroup] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('members')

  // Fetch group details
  const fetchGroupDetails = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await adminServices.getGroupById(id)
      
      if (response.success) {
        setGroup(response.data)
      }
    } catch (err) {
      console.error('Error fetching group details:', err)
      setError(err.message || 'Failed to load group details')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (id) {
      fetchGroupDetails()
    }
  }, [id])

  if (loading && !group) return <PageSkeleton label="Loading group" />
  if (error || !group) {
    return (
      <ErrorState title="This group didn’t load" message={error || 'Group not found'} onRetry={fetchGroupDetails}>
        <Button to="/admin/groups" variant="secondary">Back to groups</Button>
      </ErrorState>
    )
  }

  const members = group.membersList || []
  const transactions = group.recentTransactions || []
  const active = group.status === 'active'

  return (
    <Page>
      <PageHeader
        back={{ to: '/admin/groups', label: 'Groups' }}
        title={group.name}
        subtitle={group.description}
        actions={
          <IconButton
            icon={RefreshCw} label="Refresh" onClick={fetchGroupDetails} disabled={loading}
            className={`-mr-2.5 ${loading ? '[&>svg]:animate-spin' : ''}`}
          />
        }
      />

      <Split
        main={
          <>
            <Section title={groupStage(group)}><RotationCard group={group} /></Section>
            <section>
              <Tabs
                label="Group records"
                value={activeTab}
                onChange={setActiveTab}
                tabs={[
                  { id: 'members', label: `Members (${members.length})` },
                  { id: 'transactions', label: 'Latest transactions' },
                ]}
              />
              {activeTab === 'members' && (
                members.length === 0
                  ? <p className="py-5 text-ink-soft">No members yet.</p>
                  : <Table label="Members" columns={memberColumns} rows={members} rowKey={(m) => m.userId?._id || m.userId} />
              )}
              {activeTab === 'transactions' && (
                transactions.length === 0
                  ? <p className="py-5 text-ink-soft">No transactions yet.</p>
                  : <Table label="Latest transactions" columns={transactionColumns} rows={transactions} />
              )}
            </section>
          </>
        }
        side={
          <Section title="Details">
            <Facts rows={[
              ['Each person pays', naira(group.contributionAmount)],
              ['How often', frequencyText(group.frequency).replace(/^./, (c) => c.toUpperCase())],
              ['Full payout', naira(potSize(group))],
              ['In the pool', naira(group.totalPool)],
              ['Next payout', active && group.nextPayout && shortDate(group.nextPayout)],
              ['Payout order', payoutOrderText(group.payoutOrder)],
              ['Duration', group.duration && plural(group.duration, 'month')],
              ['Admin', group.admin && `${group.admin.firstName} ${group.admin.lastName}`],
              ['Created', group.createdAt && shortDate(group.createdAt, true)],
            ].filter(([, value]) => value)} />
          </Section>
        }
      />
    </Page>
  )
}
