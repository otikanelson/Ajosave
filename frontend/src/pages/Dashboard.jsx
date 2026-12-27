// frontend/src/pages/Dashboard.jsx

import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import groupService from '../services/groupServices'
import walletService from '../services/walletServices'
import Button, { IconButton } from '../components/ui/Button'
import { Page, PageHeader, Section, TextLink, Facts } from '../components/ui/Page'
import { PageSkeleton, ErrorState, EmptyState } from '../components/ui/States'
import { RotationCard } from '../components/groups/Rotation'
import GroupRow from '../components/groups/GroupRow'
import TransactionList from '../components/Wallet/TransactionList'
import { naira, dueText, frequencyText } from '../utils/format'
import { isMyTurn, potSize, groupStage, myStanding } from '../utils/rotation'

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
    <section className="border border-primary-600 rounded-xl overflow-hidden" aria-label={group.name}>
      <div className="bg-primary-600 text-white px-5 h-12 flex items-center justify-between gap-4">
        <Link to={`/groups/${group._id}`} className="font-bold text-[17px] truncate hover:underline underline-offset-4 focus-visible:outline-white">{group.name}</Link>
        <span className="font-semibold whitespace-nowrap">{groupStage(group)}</span>
      </div>

      <div className="p-5">
        {myTurn ? (
          <>
            <h2 className="text-[26px] leading-tight font-bold text-ink">It’s your turn to collect {naira(pot)}</h2>
            <p className="mt-1.5 text-ink-soft">
              {stillToCome === 0
                ? 'Everyone has paid in. You can collect now.'
                : `${naira(group.totalPool)} is in so far. You can collect when the last ${naira(stillToCome)} arrives.`}
            </p>
          </>
        ) : (
          <>
            <h2 className="text-[26px] leading-tight font-bold text-ink">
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

const Dashboard = () => {
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [showBalance, setShowBalance] = useState(true)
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
    if (!authLoading && !isAuthenticated) navigate('/auth')
  }, [isAuthenticated, authLoading, navigate])

  if (authLoading || loading) return <PageSkeleton label="Loading your dashboard" />
  if (error) return <ErrorState title="Your dashboard didn’t load" message={error} onRetry={fetchDashboardData} />
  if (!user) return null

  // My turn first, then whichever contribution is due soonest
  const activeGroups = groups
    .filter((g) => g.status === 'active')
    .sort((a, b) =>
      isMyTurn(b, user) - isMyTurn(a, user) ||
      new Date(a.nextContribution || 8.64e15) - new Date(b.nextContribution || 8.64e15))
  const featured = activeGroups[0]
  const pendingGroups = groups.filter((g) => g.status === 'pending')
  const otherGroups = [...activeGroups.slice(1), ...pendingGroups, ...groups.filter((g) => !['active', 'pending'].includes(g.status))].slice(0, 4)

  const money = (value) => (showBalance ? naira(value) : '₦••••••')

  const groupList = (
    <Section title={featured ? 'Your other groups' : 'Your groups'} action={<TextLink to="/groups">See all</TextLink>}>
      <ul className="border-t border-line">
        {otherGroups.map((group) => <GroupRow key={group._id} group={group} user={user} />)}
      </ul>
    </Section>
  )

  return (
    <Page>
      <PageHeader
        title={`${getGreeting()}, ${user.firstName}`}
        actions={groups.length > 0 && (
          <>
            <Button to="/groups/join" variant="secondary">Join a group</Button>
            <Button to="/groups/create" variant="secondary">Create a group</Button>
          </>
        )}
      />

      {/* On phones: what needs doing, then money, then the rest. On desktop the same four sit two by two. */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-x-14 gap-y-10 items-start">
        {featured && <FeaturedGroup group={featured} user={user} />}

        {groups.length === 0 && (
          <EmptyState
            title="Start with a savings group"
            actions={
              <>
                <Button to="/groups/create">Create a group</Button>
                <Button to="/groups/join" variant="secondary">Join with a code</Button>
              </>
            }
          >
            Members pay in the same amount each round, and one person collects the full pot. Create your own group, or join one with a code from its admin.
          </EmptyState>
        )}

        {groups.length > 0 && !featured && groupList}

        <Section
          title="Wallet"
          className="lg:col-start-2"
          action={
            <IconButton
              icon={showBalance ? EyeOff : Eye}
              label={showBalance ? 'Hide amounts' : 'Show amounts'}
              onClick={() => setShowBalance(!showBalance)}
              className="-mr-2.5"
            />
          }
        >
          <p className="text-ink-soft">Available to use</p>
          <p className="text-[30px] leading-tight font-bold text-ink">{money(wallet?.availableBalance)}</p>
          <Facts className="mt-4" rows={[
            ['Locked', money(wallet?.lockedBalance)],
            ['Total balance', money(wallet?.totalBalance)],
          ]} />
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button to="/wallet?open=add" size="sm" variant="secondary">Add money</Button>
            <Button to="/wallet?open=withdraw" size="sm" variant="secondary">Withdraw</Button>
          </div>
        </Section>

        {featured && otherGroups.length > 0 && groupList}

        <Section title="Recent activity" className="lg:col-start-2" action={recentTransactions.length > 0 && <TextLink to="/wallet">See all</TextLink>}>
          {recentTransactions.length === 0
            ? <p className="py-3 border-t border-line text-ink-soft">Payments and payouts will show here.</p>
            : <TransactionList transactions={recentTransactions} />}
        </Section>
      </div>
    </Page>
  )
}

export default Dashboard
