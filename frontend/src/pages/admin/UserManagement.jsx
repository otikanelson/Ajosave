import React, { useState, useEffect } from 'react'
import { RefreshCw } from 'lucide-react'
import adminServices from '../../services/adminServices'
import { IconButton } from '../../components/ui/Button'
import { Page, PageHeader } from '../../components/ui/Page'
import { PageSkeleton, ErrorState, Notice } from '../../components/ui/States'
import Table, { SearchBox, Pager } from '../../components/ui/Table'
import { shortDate } from '../../utils/format'

const TONE = {
  verified: 'text-good',
  pending: 'text-due',
  rejected: 'text-bad',
  active: 'text-ink',
  suspended: 'text-bad',
}

const StatusText = ({ status }) => (
  <span className={`font-semibold capitalize ${TONE[status] || 'text-ink-soft'}`}>{status}</span>
)

export default function UserManagement() {
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [pagination, setPagination] = useState({ total: 0, page: 1, pageSize: 20 })

  // Fetch users from backend
  const fetchUsers = async () => {
    try {
      setLoading(true)
      setError(null)

      const params = {
        limit: pagination.pageSize,
        offset: (pagination.page - 1) * pagination.pageSize,
        search: searchTerm || undefined,
        kycStatus: filterStatus !== 'all' ? filterStatus : undefined,
      }

      const response = await adminServices.getUsers(params)
      
      if (response.success) {
        setUsers(response.data.items || [])
        setPagination(prev => ({
          ...prev,
          total: response.data.total || 0,
        }))
      }
    } catch (err) {
      console.error('Error fetching users:', err)
      setError(err.message || 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [pagination.page, filterStatus])

  // Handle search with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (pagination.page === 1) {
        fetchUsers()
      } else {
        setPagination(prev => ({ ...prev, page: 1 }))
      }
    }, 500)

    return () => clearTimeout(timer)
  }, [searchTerm])

  const handleUserAction = async (userId, action) => {
    try {
      switch (action) {
        case 'suspend':
          await adminServices.suspendUser(userId, 'Suspended by admin')
          break
        case 'activate':
          await adminServices.activateUser(userId)
          break
        case 'approveKyc':
          await adminServices.approveKyc(userId)
          break
        case 'rejectKyc':
          await adminServices.rejectKyc(userId, 'Rejected by admin')
          break
        default:
          return
      }
      fetchUsers() // Refresh list
    } catch (err) {
      console.error('Error performing user action:', err)
      alert(err.message || 'Failed to perform action')
    }
  }

  // Helper to determine KYC status display
  const getKycStatus = (user) => {
    if (user.isVerified) return 'verified'
    if (user.isPhoneVerified) return 'pending'
    return 'rejected'
  }

  // Helper to determine account status display
  const getAccountStatus = (user) => {
    if (user.isSuspended) return 'suspended'
    if (user.isDeactivated) return 'deactivated'
    if (user.isActive) return 'active'
    return 'inactive'
  }

  const columns = [
    {
      key: 'name',
      label: 'Name',
      render: (user) => (
        <>
          <p className="font-semibold text-ink">{user.firstName} {user.lastName}</p>
          <p className="text-sm text-ink-soft break-all">{user.email || 'No email'}</p>
          <p className="sm:hidden text-sm text-ink-soft">{user.phoneNumber}</p>
        </>
      ),
    },
    { key: 'phone', label: 'Phone', className: 'hidden sm:table-cell whitespace-nowrap', render: (user) => user.phoneNumber || 'None' },
    { key: 'kyc', label: 'KYC', render: (user) => <StatusText status={getKycStatus(user)} /> },
    { key: 'account', label: 'Account', render: (user) => <StatusText status={getAccountStatus(user)} /> },
    { key: 'joined', label: 'Joined', className: 'hidden md:table-cell whitespace-nowrap', render: (user) => (user.createdAt ? shortDate(user.createdAt, true) : 'Unknown') },
  ]

  if (loading && users.length === 0 && !searchTerm && filterStatus === 'all') return <PageSkeleton label="Loading users" />
  if (error && users.length === 0) return <ErrorState title="Users didn’t load" message={error} onRetry={fetchUsers} />

  return (
    <Page>
      <PageHeader
        title="Users"
        subtitle={pagination.total > 0 ? `${pagination.total.toLocaleString()} ${filterStatus !== 'all' || searchTerm ? 'matching' : 'in total'}` : undefined}
        actions={
          <IconButton
            icon={RefreshCw} label="Refresh" onClick={fetchUsers} disabled={loading}
            className={`-mr-2.5 ${loading ? '[&>svg]:animate-spin' : ''}`}
          />
        }
      />

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <SearchBox label="Search by name, phone or email" value={searchTerm} onChange={setSearchTerm} />
        <select
          aria-label="KYC status"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="h-11 px-3 rounded-lg border border-line-strong bg-white text-[15px] text-ink focus:outline-none focus:border-primary-600 focus:ring-1 focus:ring-primary-600"
        >
          <option value="all">Any KYC status</option>
          <option value="verified">Verified</option>
          <option value="unverified">Unverified</option>
        </select>
      </div>

      {error && <div className="mb-5"><Notice>{error}</Notice></div>}

      {users.length === 0 && !loading
        ? <p className="py-6 border-y border-line text-ink-soft">No users match. Try a different name or filter.</p>
        : <Table label="Users" columns={columns} rows={users} busy={loading} />}

      <Pager {...pagination} busy={loading} onPage={(page) => setPagination((prev) => ({ ...prev, page }))} />
    </Page>
  )
}
