// frontend/src/components/Wallet/BankAccountModal.jsx

import React, { useState } from 'react'
import { api } from '../../services/api'
import Button, { ActionButton } from '../ui/Button'
import Input, { Select } from '../ui/Input'
import Modal from '../ui/Modal'
import { Notice } from '../ui/States'

const BankAccountModal = ({ isOpen, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    accountNumber: '',
    bankCode: '',
    accountName: ''
  })
  const [loading, setLoading] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState(null)
  const [verified, setVerified] = useState(false)

  // Nigerian banks
  const banks = [
    { name: 'Access Bank', code: '044' },
    { name: 'Citibank', code: '023' },
    { name: 'Ecobank Nigeria', code: '050' },
    { name: 'Fidelity Bank', code: '070' },
    { name: 'First Bank of Nigeria', code: '011' },
    { name: 'First City Monument Bank', code: '214' },
    { name: 'Globus Bank', code: '00103' },
    { name: 'Guaranty Trust Bank', code: '058' },
    { name: 'Heritage Bank', code: '030' },
    { name: 'Keystone Bank', code: '082' },
    { name: 'Polaris Bank', code: '076' },
    { name: 'Providus Bank', code: '101' },
    { name: 'Stanbic IBTC Bank', code: '221' },
    { name: 'Standard Chartered Bank', code: '068' },
    { name: 'Sterling Bank', code: '232' },
    { name: 'Union Bank of Nigeria', code: '032' },
    { name: 'United Bank for Africa', code: '033' },
    { name: 'Unity Bank', code: '215' },
    { name: 'Wema Bank', code: '035' },
    { name: 'Zenith Bank', code: '057' }
  ]

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    setError(null)
    setVerified(false)
  }

  const verifyAccountNumber = async () => {
    if (!formData.accountNumber || !formData.bankCode) {
      setError('Please select bank and enter account number')
      return
    }

    if (formData.accountNumber.length !== 10) {
      setError('Account number must be 10 digits')
      return
    }

    try {
      setVerifying(true)
      setError(null)

      console.log('🔍 Verifying account:', formData)

      // Call backend to verify with Paystack
      const response = await api.post('/wallets/verify-account', {
        accountNumber: formData.accountNumber,
        bankCode: formData.bankCode
      })

      console.log('✅ Account verified:', response.data)

      setFormData(prev => ({
        ...prev,
        accountName: response.data.data.accountName
      }))
      setVerified(true)

    } catch (err) {
      console.error('❌ Verification failed:', err)
      setError(err.message || 'Failed to verify account. Please check details.')
    } finally {
      setVerifying(false)
    }
  }

  const handleSubmit = async () => {
    if (!verified) {
      verifyAccountNumber()
      return
    }

    try {
      setLoading(true)
      setError(null)

      console.log('💾 Saving bank account...')

      const selectedBank = banks.find(b => b.code === formData.bankCode)

      // Call backend to save and create Paystack recipient
      const response = await api.post('/wallets/add-bank-account', {
        accountNumber: formData.accountNumber,
        accountName: formData.accountName,
        bankCode: formData.bankCode,
        bankName: selectedBank.name
      })

      console.log('✅ Bank account saved:', response.data)

      // Call success callback
      if (onSuccess) {
        onSuccess(response.data.data.bankAccount)
      }

      // Close modal, ready for the next account
      setFormData({ accountNumber: '', bankCode: '', accountName: '' })
      setVerified(false)
      onClose()

    } catch (err) {
      console.error('❌ Failed to save bank account:', err)
      setError(err.message || 'Failed to save bank account')
    } finally {
      setLoading(false)
    }
  }

  const ready = formData.bankCode && formData.accountNumber.length === 10

  return (
    <Modal
      open={isOpen}
      title="Add bank account"
      description="Withdrawals and payouts are sent here."
      onClose={loading ? undefined : onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          {verified
            ? <ActionButton compact type="submit" busy={loading}>{loading ? 'Saving' : 'Save account'}</ActionButton>
            : <ActionButton compact type="submit" busy={verifying} disabled={!ready}>{verifying ? 'Checking' : 'Check account'}</ActionButton>}
          <Button block variant="quiet" onClick={onClose} disabled={loading}>Cancel</Button>
        </>
      }
    >
      {error && <Notice>{error}</Notice>}
      <Select label="Bank" name="bankCode" value={formData.bankCode} onChange={handleChange} disabled={loading || verifying} required>
        <option value="">Choose your bank</option>
        {banks.map((bank) => <option key={bank.code} value={bank.code}>{bank.name}</option>)}
      </Select>
      <Input
        label="Account number" name="accountNumber" type="text" inputMode="numeric" maxLength="10" hint="10 digits"
        value={formData.accountNumber}
        onChange={handleChange}
        disabled={loading || verifying}
        required
      />
      {verified && (
        <div className="border-t border-line pt-4">
          <p className="text-sm text-ink-soft">Account name</p>
          <p className="text-base font-semibold text-ink">{formData.accountName}</p>
          <p className="mt-1 text-sm text-ink-soft">Is this right? Save it to finish.</p>
        </div>
      )}
    </Modal>
  )
}

export default BankAccountModal
