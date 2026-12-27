// frontend/src/pages/Wallet.jsx

import React, { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download, Lock } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/common/Toast'
import walletService from '../services/walletServices'
import { api } from '../services/api'
import BankAccountModal from '../components/Wallet/BankAccountModal'
import TransactionList from '../components/Wallet/TransactionList'
import Button from '../components/ui/Button'
import Input, { Select, RadioList } from '../components/ui/Input'
import Modal from '../components/ui/Modal'
import Tabs from '../components/ui/Tabs'
import { Page, PageHeader, Section, Split, Stats, TextLink } from '../components/ui/Page'
import { PageSkeleton, ErrorState, EmptyState, Notice } from '../components/ui/States'
import { naira, shortDate } from '../utils/format'

const PAYSTACK_KEY = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || ''

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'contribution', label: 'Contributions' },
  { id: 'payout', label: 'Payouts' },
  { id: 'withdrawal', label: 'Withdrawals' },
]

const bankOption = (acc) => `${acc.bankName}, ending ${acc.accountNumber.slice(-4)}`

export default function Wallet() {
  const { user } = useAuth()
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  // ── Data state ──────────────────────────────────────────────────────────────
  const [walletData, setWalletData] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [bankAccounts, setBankAccounts] = useState([])
  const [locks, setLocks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // ── UI state ────────────────────────────────────────────────────────────────
  const [activeFilter, setActiveFilter] = useState('all')
  const [showWithdrawModal, setShowWithdrawModal] = useState(false)
  const [showAutoWithdrawalModal, setShowAutoWithdrawalModal] = useState(false)
  const [showFundModal, setShowFundModal] = useState(false)
  const [showLockModal, setShowLockModal] = useState(false)
  const [showAddBankModal, setShowAddBankModal] = useState(false)

  // ── Form state ──────────────────────────────────────────────────────────────
  const [withdrawForm, setWithdrawForm] = useState({ bankAccountId: '', amount: '' })
  const [withdrawError, setWithdrawError] = useState(null)
  const [withdrawing, setWithdrawing] = useState(false)

  const [autoWithdrawalSettings, setAutoWithdrawalSettings] = useState({
    enabled: false, bankAccount: '', percentage: 100, minAmount: 1000
  })
  const [savingAutoWithdrawal, setSavingAutoWithdrawal] = useState(false)
  const [autoWithdrawalError, setAutoWithdrawalError] = useState(null)

  const [fundAmount, setFundAmount] = useState('')
  const [funding, setFunding] = useState(false)
  const [fundError, setFundError] = useState(null)

  const [lockForm, setLockForm] = useState({ amount: '', label: '', releaseType: 'manual', releaseDate: '' })
  const [lockError, setLockError] = useState(null)
  const [locking, setLocking] = useState(false)
  const [unlockingId, setUnlockingId] = useState(null)

  // ── Data fetching ───────────────────────────────────────────────────────────
  const loadAll = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const [walletRes, txRes, bankRes, locksRes] = await Promise.all([
        walletService.getMyWallet(),
        walletService.getWalletTransactions(),
        walletService.getBankAccounts(),
        walletService.getLocks()
      ])
      setWalletData(walletRes.data.wallet)
      setTransactions(txRes.data.transactions || [])
      setBankAccounts(bankRes.data.bankAccounts || [])
      setLocks(locksRes.data.locks || [])
      // Pre-populate auto-withdrawal form
      if (walletRes.data.wallet?.autoWithdrawal) {
        setAutoWithdrawalSettings(walletRes.data.wallet.autoWithdrawal)
      }
    } catch (err) {
      setError(err.message || 'Failed to load wallet data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadAll() }, [loadAll])

  // Links such as /wallet?open=add go straight to that form
  useEffect(() => {
    const target = searchParams.get('open')
    if (!target) return
    if (target === 'add') setShowFundModal(true)
    if (target === 'withdraw') setShowWithdrawModal(true)
    setSearchParams({}, { replace: true })
  }, [searchParams, setSearchParams])

  // ── Filtered transactions ───────────────────────────────────────────────────
  const filteredTx = transactions.filter(
    t => activeFilter === 'all' || t.type === activeFilter
  )

  // ── Withdraw ────────────────────────────────────────────────────────────────
  const handleWithdraw = async () => {
    setWithdrawError(null)
    const amount = parseFloat(withdrawForm.amount)
    if (!withdrawForm.bankAccountId) { setWithdrawError('Select a bank account'); return }
    if (!amount || amount <= 0) { setWithdrawError('Enter a valid amount'); return }
    if (walletData && amount > walletData.availableBalance) {
      setWithdrawError(`You have ${naira(walletData.availableBalance)} available. Enter that amount or less.`)
      return
    }
    try {
      setWithdrawing(true)
      await walletService.withdraw(withdrawForm.bankAccountId, amount)
      setShowWithdrawModal(false)
      setWithdrawForm({ bankAccountId: '', amount: '' })
      await loadAll()
    } catch (err) {
      setWithdrawError(err.message || 'Withdrawal failed')
    } finally {
      setWithdrawing(false)
    }
  }

  // ── Export ──────────────────────────────────────────────────────────────────
  const handleExport = async () => {
    try {
      const response = await api.getBlob('/transactions/export')
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const dateStr = new Date().toISOString().split('T')[0]
      const name = user ? `${user.firstName}_${user.lastName}` : 'user'
      a.href = url
      a.download = `transactions_${name}_${dateStr}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (err) {
      toast.error(err.message || 'Export failed')
    }
  }

  // ── Auto-withdrawal ─────────────────────────────────────────────────────────
  const handleSaveAutoWithdrawal = async () => {
    setAutoWithdrawalError(null)
    try {
      setSavingAutoWithdrawal(true)
      await walletService.saveAutoWithdrawal(autoWithdrawalSettings)
      setShowAutoWithdrawalModal(false)
      await loadAll()
    } catch (err) {
      setAutoWithdrawalError(err.message || 'Failed to save settings')
    } finally {
      setSavingAutoWithdrawal(false)
    }
  }

  // ── Fund wallet ─────────────────────────────────────────────────────────────
  const handleFundWallet = () => {
    const amount = parseFloat(fundAmount)
    if (!amount || amount < 100) { setFundError('Minimum amount is ₦100'); return }
    if (!user?.email) { setFundError('User email not found'); return }
    setFundError(null)
    setShowFundModal(false)
    setFunding(true)
    const ref = `FUND-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
    const handler = window.PaystackPop.setup({
      key: PAYSTACK_KEY,
      email: user.email,
      amount: Math.round(amount * 100),
      currency: 'NGN',
      ref,
      onClose: () => { setFunding(false) },
      callback: async (response) => {
        try {
          await walletService.verifyFunding(response.reference || ref)
          await loadAll()
          setFundAmount('')
        } catch (err) {
          toast.error(err.message || 'Verification failed. Reference: ' + (response.reference || ref))
        } finally {
          setFunding(false)
        }
      }
    })
    handler.openIframe()
  }

  // ── Lock funds ──────────────────────────────────────────────────────────────
  const handleCreateLock = async () => {
    setLockError(null)
    const amount = parseFloat(lockForm.amount)
    if (!amount || amount <= 0) { setLockError('Enter a valid amount'); return }
    if (lockForm.releaseType === 'date' && !lockForm.releaseDate) {
      setLockError('Select a release date'); return
    }
    try {
      setLocking(true)
      await walletService.createLock(amount, lockForm.label, lockForm.releaseType, lockForm.releaseDate || undefined)
      setShowLockModal(false)
      setLockForm({ amount: '', label: '', releaseType: 'manual', releaseDate: '' })
      await loadAll()
    } catch (err) {
      setLockError(err.message || 'Failed to lock funds')
    } finally {
      setLocking(false)
    }
  }

  const handleUnlock = async (lockId) => {
    try {
      setUnlockingId(lockId)
      await walletService.unlock(lockId)
      await loadAll()
    } catch (err) {
      toast.error(err.message || 'Failed to unlock')
    } finally {
      setUnlockingId(null)
    }
  }

  const handleSetPrimary = async (accountId) => {
    try {
      await walletService.setPrimaryBankAccount(accountId)
      await loadAll()
    } catch (err) {
      toast.error(err.message || 'Failed to change the primary account')
    }
  }

  if (loading && !walletData) return <PageSkeleton label="Loading your wallet" />
  if (error) return <ErrorState title="Your wallet didn’t load" message={error} onRetry={loadAll} />

  const available = walletData?.availableBalance ?? 0
  const today = new Date().toISOString().split('T')[0]

  return (
    <Page>
      <PageHeader title="Wallet" />

      <Split
        main={
          <>
            <section aria-label="Balance">
              <p className="text-ink-soft">Available to use</p>
              <p className="text-[40px] leading-tight font-bold text-ink">{naira(available)}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button onClick={() => setShowFundModal(true)} busy={funding}>{funding ? 'Waiting for payment' : 'Add money'}</Button>
                <Button variant="secondary" onClick={() => setShowWithdrawModal(true)}>Withdraw</Button>
                <Button variant="secondary" onClick={() => setShowLockModal(true)}>Lock money</Button>
              </div>
              <Stats className="mt-7" items={[
                ['Total balance', naira(walletData?.totalBalance)],
                ['Locked', naira(walletData?.lockedBalance)],
                ['Contributed so far', naira(walletData?.totalContributions)],
                ['Collected so far', naira(walletData?.totalPayouts)],
              ]} />
            </section>

            <Section
              title="Transactions"
              action={transactions.length > 0 && <Button size="sm" variant="quiet" icon={Download} onClick={handleExport} className="-mr-3">Export CSV</Button>}
            >
              {transactions.length === 0 ? (
                <EmptyState title="No transactions yet" actions={<Button onClick={() => setShowFundModal(true)}>Add money</Button>}>
                  Add money to your wallet so your contributions are ready when they fall due.
                </EmptyState>
              ) : (
                <>
                  <Tabs label="Filter transactions" tabs={FILTERS} value={activeFilter} onChange={setActiveFilter} />
                  {filteredTx.length === 0
                    ? <p className="py-5 text-ink-soft">No {FILTERS.find((f) => f.id === activeFilter).label.toLowerCase()} yet.</p>
                    : <TransactionList transactions={filteredTx} byMonth />}
                </>
              )}
            </Section>
          </>
        }
        side={
          <>
            <Section title="Bank accounts" action={<TextLink onClick={() => setShowAddBankModal(true)}>Add account</TextLink>}>
              {bankAccounts.length === 0 ? (
                <p className="py-3 border-t border-line text-ink-soft">Add a bank account so you can withdraw your money.</p>
              ) : (
                <ul className="border-t border-line">
                  {bankAccounts.map((acc) => (
                    <li key={acc._id} className="py-3 border-b border-line">
                      <p className="font-semibold text-ink">{acc.bankName}</p>
                      <p className="text-sm text-ink-soft">{acc.accountName}, ending {acc.accountNumber.slice(-4)}</p>
                      {acc.isPrimary
                        ? <p className="mt-0.5 text-sm font-semibold text-ink">Primary account</p>
                        : <TextLink className="mt-0.5" onClick={() => handleSetPrimary(acc._id)}>Make primary</TextLink>}
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title="Locked money" action={locks.length > 0 && <TextLink onClick={() => setShowLockModal(true)}>Lock more</TextLink>}>
              {locks.length === 0 ? (
                <p className="py-3 border-t border-line text-ink-soft">Set money aside so you don’t spend it before you need it.</p>
              ) : (
                <ul className="border-t border-line">
                  {locks.map((lock) => (
                    <li key={lock._id} className="py-3 border-b border-line flex items-baseline justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-semibold text-ink break-words">{lock.label || 'Locked money'}</p>
                        {lock.releaseType === 'date'
                          ? <p className="text-sm text-ink-soft">Unlocks {shortDate(lock.releaseDate)}</p>
                          : (
                            <button
                              type="button"
                              onClick={() => handleUnlock(lock._id)}
                              disabled={unlockingId === lock._id}
                              className="text-sm font-semibold text-primary-600 hover:underline underline-offset-4 disabled:opacity-50"
                            >
                              {unlockingId === lock._id ? 'Unlocking…' : 'Unlock now'}
                            </button>
                          )}
                      </div>
                      <p className="font-bold text-ink whitespace-nowrap">{naira(lock.amount)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section
              title="Auto-withdrawal"
              action={<TextLink onClick={() => setShowAutoWithdrawalModal(true)}>{walletData?.autoWithdrawal?.enabled ? 'Change' : 'Set up'}</TextLink>}
            >
              <p className="py-3 border-t border-line text-ink-soft">
                {walletData?.autoWithdrawal?.enabled
                  ? <><span className="font-semibold text-good">On.</span> {walletData.autoWithdrawal.percentage}% of each payout goes to your bank.</>
                  : 'Off. Turn it on to send payouts straight to your bank.'}
              </p>
            </Section>
          </>
        }
      />

      <BankAccountModal
        isOpen={showAddBankModal}
        onClose={() => setShowAddBankModal(false)}
        onSuccess={() => { setShowAddBankModal(false); loadAll() }}
      />

      {/* ── Withdraw ─────────────────────────────────────────────────────── */}
      <Modal
        open={showWithdrawModal}
        title="Withdraw"
        description={`${naira(available)} available`}
        onClose={() => setShowWithdrawModal(false)}
        onSubmit={bankAccounts.length > 0 ? handleWithdraw : undefined}
        footer={bankAccounts.length > 0 ? (
          <>
            <Button variant="secondary" onClick={() => setShowWithdrawModal(false)}>Cancel</Button>
            <Button type="submit" busy={withdrawing}>{withdrawing ? 'Withdrawing' : 'Withdraw'}</Button>
          </>
        ) : (
          <Button onClick={() => { setShowWithdrawModal(false); setShowAddBankModal(true) }}>Add bank account</Button>
        )}
      >
        {bankAccounts.length === 0 ? (
          <p className="text-ink-soft">Add a bank account first, so we know where to send the money.</p>
        ) : (
          <>
            {withdrawError && <Notice>{withdrawError}</Notice>}
            <Input
              label="Amount" type="number" inputMode="decimal" min="1" prefix="₦"
              value={withdrawForm.amount}
              onChange={(e) => setWithdrawForm((p) => ({ ...p, amount: e.target.value }))}
            />
            <Select
              label="To"
              value={withdrawForm.bankAccountId}
              onChange={(e) => setWithdrawForm((p) => ({ ...p, bankAccountId: e.target.value }))}
            >
              <option value="">Choose an account</option>
              {bankAccounts.map((acc) => (
                <option key={acc._id} value={acc._id}>{bankOption(acc)}{acc.isPrimary ? ' (primary)' : ''}</option>
              ))}
            </Select>
          </>
        )}
      </Modal>

      {/* ── Add money ────────────────────────────────────────────────────── */}
      <Modal
        open={showFundModal}
        title="Add money"
        description="You’ll pay by card through Paystack."
        onClose={() => setShowFundModal(false)}
        onSubmit={handleFundWallet}
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowFundModal(false)}>Cancel</Button>
            <Button type="submit" disabled={!fundAmount || parseFloat(fundAmount) < 100}>Continue to payment</Button>
          </>
        }
      >
        {fundError && <Notice>{fundError}</Notice>}
        <Input
          label="Amount" type="number" inputMode="decimal" min="100" prefix="₦" hint="₦100 or more"
          value={fundAmount}
          onChange={(e) => setFundAmount(e.target.value)}
        />
        <div className="grid grid-cols-4 gap-2">
          {[1000, 2000, 5000, 10000].map((amt) => (
            <Button key={amt} size="sm" variant="secondary" className="!px-1" onClick={() => setFundAmount(String(amt))}>{naira(amt)}</Button>
          ))}
        </div>
      </Modal>

      {/* ── Auto-withdrawal ──────────────────────────────────────────────── */}
      <Modal
        open={showAutoWithdrawalModal}
        title="Auto-withdrawal"
        description="Send payouts to your bank as soon as they arrive."
        onClose={() => setShowAutoWithdrawalModal(false)}
        onSubmit={handleSaveAutoWithdrawal}
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowAutoWithdrawalModal(false)}>Cancel</Button>
            <Button type="submit" busy={savingAutoWithdrawal}>{savingAutoWithdrawal ? 'Saving' : 'Save changes'}</Button>
          </>
        }
      >
        {autoWithdrawalError && <Notice>{autoWithdrawalError}</Notice>}
        <label className="flex items-center gap-3 cursor-pointer font-semibold text-ink">
          <input
            type="checkbox" checked={autoWithdrawalSettings.enabled}
            onChange={(e) => setAutoWithdrawalSettings((p) => ({ ...p, enabled: e.target.checked }))}
            className="w-[18px] h-[18px] accent-primary-600"
          />
          Turn on auto-withdrawal
        </label>
        <Select
          label="Send to" required={autoWithdrawalSettings.enabled}
          value={autoWithdrawalSettings.bankAccount || ''}
          onChange={(e) => setAutoWithdrawalSettings((p) => ({ ...p, bankAccount: e.target.value }))}
        >
          <option value="">Choose an account</option>
          {bankAccounts.map((acc) => <option key={acc._id} value={acc._id}>{bankOption(acc)}</option>)}
        </Select>
        <div>
          <label htmlFor="auto-share" className="flex justify-between text-sm font-semibold text-ink mb-1.5">
            Share of each payout <span>{autoWithdrawalSettings.percentage}%</span>
          </label>
          <input
            id="auto-share" type="range" min="10" max="100" step="10"
            value={autoWithdrawalSettings.percentage}
            onChange={(e) => setAutoWithdrawalSettings((p) => ({ ...p, percentage: parseInt(e.target.value) }))}
            className="w-full accent-primary-600"
          />
        </div>
        <Input
          label="Only for payouts of at least" type="number" inputMode="numeric" min="100" prefix="₦"
          value={Number.isNaN(autoWithdrawalSettings.minAmount) ? '' : autoWithdrawalSettings.minAmount}
          onChange={(e) => setAutoWithdrawalSettings((p) => ({ ...p, minAmount: parseInt(e.target.value) }))}
        />
      </Modal>

      {/* ── Lock money ───────────────────────────────────────────────────── */}
      <Modal
        open={showLockModal}
        title="Lock money"
        description={`${naira(available)} available`}
        onClose={() => setShowLockModal(false)}
        onSubmit={handleCreateLock}
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowLockModal(false)}>Cancel</Button>
            <Button type="submit" busy={locking} icon={Lock}>{locking ? 'Locking' : 'Lock money'}</Button>
          </>
        }
      >
        {lockError && <Notice>{lockError}</Notice>}
        <Input
          label="Amount" type="number" inputMode="decimal" min="1" prefix="₦"
          value={lockForm.amount}
          onChange={(e) => setLockForm((p) => ({ ...p, amount: e.target.value }))}
        />
        <Input
          label="What is it for? (optional)" type="text" maxLength={100} placeholder="School fees"
          value={lockForm.label}
          onChange={(e) => setLockForm((p) => ({ ...p, label: e.target.value }))}
        />
        <RadioList
          legend="Unlock it"
          name="releaseType"
          value={lockForm.releaseType}
          onChange={(value) => setLockForm((p) => ({ ...p, releaseType: value }))}
          options={[
            { value: 'manual', label: 'When I choose' },
            { value: 'date', label: 'On a date', note: 'You can’t unlock it before then.' },
          ]}
        />
        {lockForm.releaseType === 'date' && (
          <Input
            label="Unlock date" type="date" min={today}
            value={lockForm.releaseDate}
            onChange={(e) => setLockForm((p) => ({ ...p, releaseDate: e.target.value }))}
          />
        )}
      </Modal>
    </Page>
  )
}
