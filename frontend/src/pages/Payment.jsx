// frontend/src/pages/Payment.jsx

import React, { useState, useEffect } from 'react'
import { Check, ChevronLeft } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import groupService from '../services/groupServices'
import { api } from '../services/api'
import walletService from '../services/walletServices'
import Button from '../components/ui/Button'
import { RadioList } from '../components/ui/Input'
import { Page, PageHeader, Section, Split, Facts } from '../components/ui/Page'
import { PageSkeleton, ErrorState, EmptyState, Notice } from '../components/ui/States'
import GroupRow from '../components/groups/GroupRow'
import { naira, dueText, daysUntil } from '../utils/format'
import { isMyTurn as isTurnOf, potSize, groupStage } from '../utils/rotation'

const Payment = () => {
  const { user } = useAuth()

  const [groups, setGroups] = useState([])
  const [walletData, setWalletData] = useState(null)
  const [selectedGroup, setSelectedGroup] = useState(null)
  const [paymentMethod, setPaymentMethod] = useState('wallet')
  const [paymentStep, setPaymentStep] = useState('selectGroup')
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState(null)
  const [successData, setSuccessData] = useState(null)

  useEffect(() => {
    fetchData()
  }, [])

  // Each step starts at the top of the page
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [paymentStep])

  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)
      const [groupRes, walletRes] = await Promise.all([
        groupService.getUserGroups(),
        walletService.getMyWallet()
      ])
      const activeGroups = (groupRes.data.groups || []).filter(
        g => g.status === 'active' || g.status === 'pending'
      )
      setGroups(activeGroups)
      setWalletData(walletRes.data.wallet)
    } catch (err) {
      setError('Failed to load payment options')
    } finally {
      setLoading(false)
    }
  }

  const handleGroupSelect = (group) => {
    setSelectedGroup(group)
    setPaymentStep('paymentDetails')
    setError(null)
  }

  // The API accepts a contribution or a payout claim only from the member whose turn it is
  const isMyTurn = (group) => isTurnOf(group, user)

  const handleClaimPayout = async (group) => {
    if (!group) return
    setProcessing(true)
    setError(null)
    try {
      const response = await api.post('/transactions/payout', { groupId: group._id })
      setSelectedGroup(group)
      setSuccessData({
        transaction: response.data.transaction,
        updatedWallet: response.data.wallet,
        isPayout: true
      })
      setPaymentStep('paymentSuccess')
      await fetchData()
    } catch (err) {
      setError(err.message || 'Failed to claim payout')
    } finally {
      setProcessing(false)
    }
  }

  const handleWalletPayment = async () => {
    if (!selectedGroup) return
    setProcessing(true)
    setError(null)
    try {
      const response = await api.post('/transactions/contribution/wallet', {
        groupId: selectedGroup._id,
        amount: selectedGroup.contributionAmount
      })
      setSuccessData({
        transaction: response.data.transaction,
        updatedWallet: response.data.wallet,
        updatedGroup: response.data.group
      })
      setPaymentStep('paymentSuccess')
    } catch (err) {
      setError(err.message || 'Wallet payment failed')
    } finally {
      setProcessing(false)
    }
  }

  const initiateCardPayment = () => {
    if (!selectedGroup || !user) return
    setProcessing(true)
    setError(null)
    const reference = `AJO-${Date.now()}-${Math.floor(Math.random() * 10000)}`
    const handler = window.PaystackPop.setup({
      key: import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || '',
      email: user.email,
      amount: selectedGroup.contributionAmount * 100,
      currency: 'NGN',
      ref: reference,
      onClose: () => { setProcessing(false) },
      callback: (response) => { verifyCardPayment(response.reference) }
    })
    handler.openIframe()
  }

  const verifyCardPayment = async (reference) => {
    try {
      setProcessing(true)
      const response = await api.post('/transactions/contribution', {
        groupId: selectedGroup._id,
        reference,
        amount: selectedGroup.contributionAmount
      })
      setSuccessData({
        transaction: response.data.transaction,
        updatedWallet: response.data.wallet,
        updatedGroup: response.data.group
      })
      setPaymentStep('paymentSuccess')
    } catch (err) {
      setError(err.message || 'Payment verification failed')
    } finally {
      setProcessing(false)
    }
  }

  const handlePay = () => {
    if (paymentMethod === 'wallet') {
      handleWalletPayment()
    } else {
      initiateCardPayment()
    }
  }

  const availableBalance = walletData?.availableBalance ?? 0
  const contributionAmount = selectedGroup?.contributionAmount ?? 0
  const hasEnoughBalance = availableBalance >= contributionAmount
  const myTurn = selectedGroup ? isMyTurn(selectedGroup) : true
  const canPay = !!selectedGroup && !processing && myTurn &&
    (paymentMethod === 'wallet' ? hasEnoughBalance : true)

  if (loading && groups.length === 0) return <PageSkeleton label="Loading payment options" />
  if (error && !walletData) return <ErrorState title="Payments didn’t load" message="Check your connection and try again." onRetry={fetchData} />

  // ── Choose a group ──────────────────────────────────────────────────────────
  if (paymentStep === 'selectGroup') {
    const ready = groups.filter(isMyTurn)
    const waiting = groups.filter((g) => !isMyTurn(g))

    return (
      <Page>
        <PageHeader title="Pay" subtitle="Pay your contribution, or collect when it’s your turn." />
        <Split
          main={
            <>
              {error && <Notice>{error}</Notice>}

              {groups.length === 0 && (
                <EmptyState
                  title="Nothing to pay"
                  actions={
                    <>
                      <Button to="/groups/create">Create a group</Button>
                      <Button to="/groups/join" variant="secondary">Join with a code</Button>
                    </>
                  }
                >
                  Contributions show here once you’re in a savings group.
                </EmptyState>
              )}

              {ready.map((group) => {
                const pot = potSize(group)
                const stillToCome = Math.max(0, pot - (group.totalPool || 0))
                const overdue = group.nextContribution && daysUntil(group.nextContribution) < 0
                return (
                  <section key={group._id} aria-label={group.name} className="border border-line-strong rounded-xl">
                    <div className="px-5 pt-4 pb-3 border-b border-line">
                      <h2 className="text-[17px] font-bold text-ink">{group.name}</h2>
                      <p className="text-ink-soft">{groupStage(group)}, your turn to collect</p>
                    </div>
                    <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-line">
                      <div className="p-5 flex flex-col">
                        <p className="text-ink-soft">Your contribution</p>
                        <p className="text-2xl font-bold text-ink">{naira(group.contributionAmount)}</p>
                        <p className={`mt-1 mb-5 ${overdue ? 'text-bad font-semibold' : 'text-ink-soft'}`}>
                          {group.nextContribution ? `${overdue ? 'Was due' : 'Due'} ${dueText(group.nextContribution)}` : 'No due date set'}
                        </p>
                        <Button className="mt-auto self-start" onClick={() => handleGroupSelect(group)}>Pay {naira(group.contributionAmount)}</Button>
                      </div>
                      <div className="p-5 flex flex-col">
                        <p className="text-ink-soft">Your payout</p>
                        <p className="text-2xl font-bold text-ink">{naira(pot)}</p>
                        <p className="mt-1 mb-5 text-ink-soft">
                          {stillToCome === 0 ? 'Everyone has paid in' : `Waiting for ${naira(stillToCome)} more`}
                        </p>
                        <Button
                          className="mt-auto self-start"
                          variant={stillToCome === 0 ? 'primary' : 'secondary'}
                          disabled={processing || stillToCome > 0}
                          onClick={() => handleClaimPayout(group)}
                        >
                          Collect {naira(pot)}
                        </Button>
                      </div>
                    </div>
                  </section>
                )
              })}

              {waiting.length > 0 && (
                <Section title="Not your turn yet">
                  <ul className="border-t border-line">
                    {waiting.map((group) => <GroupRow key={group._id} group={group} user={user} />)}
                  </ul>
                </Section>
              )}
            </>
          }
          side={
            <Section title="Wallet">
              <p className="text-ink-soft">Available to use</p>
              <p className="text-[26px] leading-tight font-bold text-ink">{naira(availableBalance)}</p>
              <Button to="/wallet?open=add" size="sm" variant="secondary" className="mt-3">Add money</Button>
            </Section>
          }
        />
      </Page>
    )
  }

  // ── Confirm the payment ─────────────────────────────────────────────────────
  if (paymentStep === 'paymentDetails') {
    return (
      <Page>
        <div className="max-w-lg">
          <button
            type="button"
            onClick={() => setPaymentStep('selectGroup')}
            disabled={processing}
            className="inline-flex items-center gap-1 -ml-1 mb-3 text-sm font-semibold text-ink-soft hover:text-ink disabled:opacity-50"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            Pay
          </button>
          <h1 className="text-[26px] leading-tight font-bold text-ink">Pay {naira(contributionAmount)}</h1>
          <p className="mt-1 text-ink-soft">Your contribution to {selectedGroup?.name}</p>

          <div className="mt-7 space-y-6">
            {error && <Notice>{error}</Notice>}
            {!myTurn && <Notice tone="warn">It’s not your turn to contribute to this group yet.</Notice>}

            <RadioList
              legend="Pay from"
              name="paymentMethod"
              value={paymentMethod}
              onChange={setPaymentMethod}
              options={[
                { value: 'wallet', label: 'Wallet', note: `${naira(availableBalance)} available` },
                { value: 'card', label: 'Card', note: 'Secured by Paystack' },
              ]}
            />

            {paymentMethod === 'wallet' && (
              hasEnoughBalance
                ? <Facts rows={[
                    ['Wallet now', naira(availableBalance)],
                    ['This contribution', `−${naira(contributionAmount)}`],
                    ['Wallet after', naira(availableBalance - contributionAmount)],
                  ]} />
                : (
                  <Notice tone="warn">
                    You need {naira(contributionAmount - availableBalance)} more in your wallet. Add money, or pay by card.
                  </Notice>
                )
            )}

            <div className="flex flex-wrap gap-2">
              <Button onClick={handlePay} disabled={!canPay} busy={processing}>
                {processing ? 'Paying' : `Pay ${naira(contributionAmount)}`}
              </Button>
              {paymentMethod === 'wallet' && !hasEnoughBalance && <Button to="/wallet?open=add" variant="secondary">Add money</Button>}
            </div>
          </div>
        </div>
      </Page>
    )
  }

  // ── Receipt ─────────────────────────────────────────────────────────────────
  const amount = successData?.transaction?.amount
  return (
    <Page>
      <div className="max-w-lg">
        <span className="flex items-center justify-center w-11 h-11 rounded-full bg-good text-white mb-4">
          <Check className="w-6 h-6" strokeWidth={3} aria-hidden="true" />
        </span>
        <h1 className="text-[26px] leading-tight font-bold text-ink">
          {successData?.isPayout ? `You collected ${naira(amount)}` : `You paid ${naira(amount)}`}
        </h1>
        <p className="mt-1 text-ink-soft">
          {successData?.isPayout
            ? `The payout from ${selectedGroup?.name} is in your wallet.`
            : `Your contribution to ${selectedGroup?.name} is in.`}
        </p>
        {successData?.transaction && (
          <Facts className="mt-7" rows={[
            ['Group', selectedGroup?.name],
            ['Amount', naira(amount)],
            ['Transaction ID', successData.transaction.transactionId],
            ['Wallet balance', successData.updatedWallet?.availableBalance !== undefined && naira(successData.updatedWallet.availableBalance)],
          ].filter(([, value]) => value)} />
        )}
        <div className="mt-6 flex flex-wrap gap-2">
          <Button to={`/groups/${selectedGroup?._id}`}>View group</Button>
          <Button
            variant="secondary"
            onClick={() => { setSelectedGroup(null); setPaymentStep('selectGroup'); setSuccessData(null); setError(null); fetchData() }}
          >
            Back to Pay
          </Button>
        </div>
      </div>
    </Page>
  )
}

export default Payment
