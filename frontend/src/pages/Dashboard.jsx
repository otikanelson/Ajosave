// frontend/src/pages/Dashboard.jsx

import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CreditCard, Landmark, Plus, ReceiptText, SquarePen, UserPlus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import groupService from '../services/groupServices'
import walletService from '../services/walletServices'
import Button from '../components/ui/Button'
import Tiles from '../components/ui/Tiles'
import { Page, Section, TextLink } from '../components/ui/Page'
import { PageSkeleton, ErrorState, EmptyState } from '../components/ui/States'
import { RotationCard } from '../components/groups/Rotation'
import { GroupList } from '../components/groups/GroupRow'
import BalanceCard from '../components/Wallet/BalanceCard'
import TransactionList from '../components/Wallet/TransactionList'
import { naira, dueText, frequencyText, longDate } from '../utils/format'
import { byUrgency, isMyTurn, potSize, groupStage, myStanding, nextPayout } from '../utils/rotation'

const getGreeting = () => {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

/** The one group that needs attention first, as a thrift card. */
const FeaturedGroup = ({ group, user }) => {
  const myTurn = isMyTurn(group, user)
  const pot = potSize(group)
  const stillToCome = Math.max(0, pot - (group.totalPool || 0))

  return (
    <section className="border border-primary-200 rounded-[14px] overflow-hidden" aria-label={group.name}>
      <div className="bg-primary-600 text-white px-5 h-[50px] flex items-center justify-between gap-4">
        <Link to={`/groups/${group._id}`} className="font-semibold text-base truncate hover:underline underline-offset-4 focus-visible:outline-white">{group.name}</Link>
        <span className="font-medium whitespace-nowrap">{groupStage(group)}</span>
      </div>

      <div className="p-5">
        {myTurn ? (
          <>
            <h2 className="text-[22px] leading-[31px] font-semibold text-ink">It’s your turn to collect {naira(pot)}</h2>
            <p className="mt-1.5 text-ink-soft">
              {stillToCome === 0
                ? 'Everyone has paid in. You can collect now.'
                : `${naira(group.totalPool)} is in so far. You can collect when the last ${naira(stillToCome)} arrives.`}
            </p>
          </>
        ) : (
          <>
            <h2 className="text-[22px] leading-[31px] font-semibold text-ink">
              {group.nextContribution
                ? `${naira(group.contributionAmount)} is due ${dueText(group.nextContribution)}`
                : `${naira(group.contributionAmount)} ${frequencyText(group.frequency)}`}
            </h2>
            <p className="mt-1.5 text-ink-soft">{myStanding(group, user)}. The full payout is {naira(pot)}.</p>
          </>
        )}

        <div className="my-5"><RotationCard group={group} user={user} /></div>

        <div className="flex flex-wrap items-center gap-2">
          {myTurn
            ? <Button to="/payment">{stillToCome === 0 ? `Collect ${naira(pot)}` : `Pay ${naira(group.contributionAmount)}`}</Button>
            : <Button to={`/groups/${group._id}`}>View group</Button>}
          <Button to={`/groups/${group._id}/chat`} variant="secondary">Open chat</Button>
          {myTurn && group.nextContribution && (
            <p className="sm:ml-auto text-ink-soft">Your {naira(group.contributionAmount)} is due {dueText(group.nextContribution)}</p>
          )}
        </div>
      </div>
    </section>
  )
}

const ACTIONS = [
  { icon: SquarePen, label: 'Create group', to: '/groups/create' },
  { icon: UserPlus, label: 'Join group', to: '/groups/join' },
  { icon: CreditCard, label: 'Make payment', to: '/payment' },
  { icon: ReceiptText, label: 'View transactions', to: '/wallet?open=transactions' },
  { icon: Plus, label: 'Add money', to: '/wallet?open=add' },
  { icon: Landmark, label: 'Withdraw money', to: '/wallet?open=withdraw' },
]

const Dashboard = () => {
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [wallet, setWallet] = useState(null)
  const [groups, setGroups] = useState([])
  const [recentTransactions, setRecentTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (isAuthenticated && user) fetchDashboardData()
  }, [isAuthenticated, user])

  const fetchDashboardData = async () => {
    try {
      setLoading(true); setError(null)
      const [walletRes, groupsRes, txRes] = await Promise.all([
        walletService.getMyWallet(),
        groupService.getUserGroups(),
        walletService.getWalletTransactions({ limit: 5 })
      ])
      setWallet(walletRes.data.wallet)
      setGroups(groupsRes.data.groups || [])
      setRecentTransactions(txRes.data.transactions?.slice(0, 5) || [])
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!authLoading && !isAuthenticated) navigate('/auth/signin')
  }, [isAuthenticated, authLoading, navigate])

  if (authLoading || loading) return <PageSkeleton label="Loading your dashboard" />
  if (error) return <ErrorState title="Your dashboard didn’t load" message={error} onRetry={fetchDashboardData} />
  if (!user) return null

  const sorted = [...groups].sort(byUrgency(user))
  const featured = sorted[0]?.status === 'active' ? sorted[0] : undefined
  const otherGroups = sorted.filter((g) => g !== featured).slice(0, 3)
  const payout = nextPayout(groups)

  return (
    <Page>
      <h1 className="mb-3 md:mb-5 text-base md:text-2xl font-semibold text-ink">{getGreeting()}, {user.firstName}</h1>

      {/* The balance and the quick actions come first, side by side on desktop and stacked on phones, as in the app. */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-5">
        <BalanceCard wallet={wallet} note={payout && { text: `Next payout: ${longDate(payout.nextPayout)}`, to: `/groups/${payout._id}` }} />
        <Tiles items={ACTIONS} />
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-x-10 gap-y-8 items-start">
        <div className="min-w-0">
          {featured && <FeaturedGroup group={featured} user={user} />}
          {groups.length === 0 && (
            <EmptyState title="Start with a savings group" actions={<Button to="/groups/join">Join with a code</Button>}>
              Members pay in the same amount each round, and one person collects the full pot. Create your own group, or join one with a code from its admin.
            </EmptyState>
          )}
          {!featured && otherGroups.length > 0 && <OtherGroups title="Your groups" groups={otherGroups} user={user} />}
        </div>

        <Section title="Transactions" className="lg:row-span-2" action={recentTransactions.length > 0 && <TextLink to="/wallet?open=transactions">View all</TextLink>}>
          {recentTransactions.length === 0
            ? <p className="py-2 text-ink-soft">Payments and payouts will show here.</p>
            : <TransactionList transactions={recentTransactions} />}
        </Section>

        {featured && otherGroups.length > 0 && <OtherGroups title="Your other groups" groups={otherGroups} user={user} />}
      </div>
    </Page>
  )
}

const OtherGroups = ({ title, groups, user }) => (
  <Section title={title} action={<TextLink to="/groups">View all</TextLink>}>
    <GroupList groups={groups} user={user} columns="" />
  </Section>
)

export default Dashboard
