// frontend/src/pages/Payment.jsx

import React, { useState, useEffect } from 'react'
import { Check } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import groupService from '../services/groupServices'
import { api } from '../services/api'
import walletService from '../services/walletServices'
import Button, { ActionButton } from '../components/ui/Button'
import BalanceCard from '../components/Wallet/BalanceCard'
import UnconfirmedPayment from '../components/Wallet/UnconfirmedPayment'
import { useToast } from '../components/common/Toast'
import { useCardPayment } from '../hooks/useCardPayment'
import { RadioList } from '../components/ui/Input'
import { Page, PageHeader, Section, Split, Facts, TextLink } from '../components/ui/Page'
import { PageSkeleton, ErrorState, EmptyState, Notice } from '../components/ui/States'
import { GroupList } from '../components/groups/GroupRow'
import { naira, dueText, daysUntil } from '../utils/format'
import { byUrgency, isMyTurn as isTurnOf, potSize, groupStage } from '../utils/rotation'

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
  const toast = useToast()
  const card = useCardPayment(user, selectedGroup?._id)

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
      setGroups(activeGroups.sort(byUrgency(user)))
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
    card.setBusy(true)
    card.setProblem(null)
    setError(null)
    const amount = selectedGroup.contributionAmount
    const ref = `AJO-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
    let paid = false
    const handler = window.PaystackPop.setup({
      key: import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || '',
      email: user.email,
      amount: Math.round(amount * 100),
      currency: 'NGN',
      ref,
      // Closing after a payment must not interrupt the check that is running
      onClose: () => { if (!paid) card.setBusy(false) },
      callback: (response) => { paid = true; confirmCardPayment({ reference: response.reference || ref, amount }) }
    })
    handler.openIframe()
  }

  const confirmCardPayment = async (payment) => {
    const response = await card.confirm(payment, (reference) => api.post('/transactions/contribution', {
      groupId: selectedGroup._id,
      reference,
      amount: payment.amount
    }))
    if (!response) return
    setSuccessData({
      transaction: response.data.transaction,
      updatedWallet: response.data.wallet,
      updatedGroup: response.data.group
    })
    setPaymentStep('paymentSuccess')
  }

  // For a payment the group can't take, for example because the turn moved on in the meantime
  const moveToWallet = async (payment) => {
    if (!await card.confirm(payment, walletService.verifyFunding)) return
    toast.success(`${naira(payment.amount)} added to your wallet`)
    await fetchData()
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
  const paying = processing || card.busy
  const canPay = !!selectedGroup && !paying && !card.waiting && myTurn &&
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
                  <section key={group._id} aria-label={group.name} className="border border-primary-200 rounded-[14px] overflow-hidden">
                    <div className="bg-primary-600 text-white px-5 h-[50px] flex items-center justify-between gap-4">
                      <h2 className="font-semibold text-base truncate">{group.name}</h2>
                      <p className="font-medium whitespace-nowrap">{groupStage(group)}</p>
                    </div>
                    <div className="grid grid-cols-2 divide-x divide-line">
                      <div className="p-4 sm:p-5">
                        <p className="text-[13px] text-ink-soft">Your contribution</p>
                        <p className="text-[22px] leading-[31px] font-semibold text-ink">{naira(group.contributionAmount)}</p>
                        <p className={`text-xs ${overdue ? 'text-bad font-medium' : 'text-ink-soft'}`}>
                          {group.nextContribution ? `${overdue ? 'Was due' : 'Due'} ${dueText(group.nextContribution)}` : 'No due date set'}
                        </p>
                      </div>
                      <div className="p-4 sm:p-5">
                        <p className="text-[13px] text-ink-soft">Your payout</p>
                        <p className="text-[22px] leading-[31px] font-semibold text-ink">{naira(pot)}</p>
                        <p className="text-xs text-ink-soft">{stillToCome === 0 ? 'Everyone has paid in' : `Waiting for ${naira(stillToCome)} more`}</p>
                      </div>
                    </div>
                    <div className="px-4 sm:px-5 pb-5 space-y-2">
                      {stillToCome === 0 ? (
                        <ActionButton compact busy={processing} onClick={() => handleClaimPayout(group)}>Collect {naira(pot)}</ActionButton>
                      ) : (
                        <>
                          <ActionButton compact onClick={() => handleGroupSelect(group)}>Pay {naira(group.contributionAmount)}</ActionButton>
                          <Button block variant="secondary" disabled>Collect {naira(pot)}</Button>
                        </>
                      )}
                    </div>
                  </section>
                )
              })}

              {waiting.length > 0 && (
                <Section title="Not your turn yet">
                  <GroupList groups={waiting} user={user} columns="" />
                </Section>
              )}
            </>
          }
          side={
            <Section title="Pay from your wallet" action={<TextLink to="/wallet?open=add">Add money</TextLink>}>
              <BalanceCard wallet={walletData} />
            </Section>
          }
        />
      </Page>
    )
  }

  // ── Confirm the payment ─────────────────────────────────────────────────────
  if (paymentStep === 'paymentDetails') {
    return (
      <Page form>
        <PageHeader
          back={{ label: 'Pay', onClick: () => setPaymentStep('selectGroup'), disabled: paying }}
          title={`Pay ${naira(contributionAmount)}`} subtitle={`Your contribution to ${selectedGroup?.name}`}
        />
        <div className="mx-auto max-w-lg">
          <div className="space-y-6">
            {card.waiting && (
              <UnconfirmedPayment
                card={card} goesTo={selectedGroup.name} onCheck={() => confirmCardPayment(card.waiting)}
                other={{ label: 'Add it to my wallet instead', onClick: () => moveToWallet(card.waiting) }}
              />
            )}
            {!card.waiting && (error || card.problem) && <Notice>{error || card.problem.text}</Notice>}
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

            <div className="space-y-2">
              <ActionButton onClick={handlePay} disabled={!canPay && !paying} busy={paying}>
                {paying ? 'Paying' : `Pay ${naira(contributionAmount)}`}
              </ActionButton>
              {paymentMethod === 'wallet' && !hasEnoughBalance && <Button block to="/wallet?open=add" variant="secondary">Add money</Button>}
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
      <div className="mx-auto max-w-lg pt-6">
        <div className="text-center">
          <span className="inline-flex items-center justify-center w-[116px] h-[116px] rounded-full bg-good-fill text-white mb-6">
            <Check className="w-16 h-16" strokeWidth={3.2} aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-semibold text-primary-600">
            {successData?.isPayout ? `You collected ${naira(amount)}` : `You paid ${naira(amount)}`}
          </h1>
          <p className="mt-0.5 text-ink-soft">
            {successData?.isPayout
              ? `The payout from ${selectedGroup?.name} is in your wallet.`
              : `Your contribution to ${selectedGroup?.name} is in.`}
          </p>
        </div>
        {successData?.transaction && (
          <Facts className="mt-7" rows={[
            ['Group', selectedGroup?.name],
            ['Amount', naira(amount)],
            ['Transaction ID', successData.transaction.transactionId],
            ['Wallet balance', successData.updatedWallet?.availableBalance !== undefined && naira(successData.updatedWallet.availableBalance)],
          ].filter(([, value]) => value)} />
        )}
        <div className="mt-6 flex flex-col gap-2">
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
