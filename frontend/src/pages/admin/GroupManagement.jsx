import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import adminServices from '../../services/adminServices'
import { IconButton } from '../../components/ui/Button'
import { Page, PageHeader } from '../../components/ui/Page'
import { PageSkeleton, ErrorState, Notice } from '../../components/ui/States'
import Table, { SearchBox, Pager } from '../../components/ui/Table'
import { RotationStrip } from '../../components/groups/Rotation'
import { groupStage } from '../../utils/rotation'
import { naira, shortDate } from '../../utils/format'

const columns = [
  {
    key: 'name',
    label: 'Group',
    render: (group) => (
      <>
        <Link to={`/admin/groups/${group._id}`} className="font-semibold text-ink hover:text-primary-700 hover:underline underline-offset-4">{group.name}</Link>
        <p className="text-sm text-ink-soft">{groupStage(group)}</p>
      </>
    ),
  },
  { key: 'rotation', label: 'Rotation', className: 'hidden lg:table-cell w-44', render: (group) => <RotationStrip group={group} className="relative top-1" /> },
  { key: 'members', label: 'Members', className: 'hidden sm:table-cell text-right', render: (group) => `${group.memberCount || group.members?.length || 0} of ${group.maxMembers}` },
  { key: 'pool', label: 'In the pool', className: 'text-right max-md:pr-0', render: (group) => <span className="font-semibold">{naira(group.totalPool)}</span> },
  { key: 'payout', label: 'Next payout', className: 'hidden md:table-cell text-right whitespace-nowrap', render: (group) => (group.status === 'active' && group.nextPayout ? shortDate(group.nextPayout) : 'None') },
]

export default function GroupManagement() {
  const [searchTerm, setSearchTerm] = useState('')
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [pagination, setPagination] = useState({ total: 0, page: 1, pageSize: 20 })

  // Fetch groups from backend
  const fetchGroups = async () => {
    try {
      setLoading(true)
      setError(null)

      const params = {
        limit: pagination.pageSize,
        offset: (pagination.page - 1) * pagination.pageSize,
        search: searchTerm || undefined,
      }

      const response = await adminServices.getGroups(params)
      
      if (response.success) {
        setGroups(response.data.items || [])
        setPagination(prev => ({
          ...prev,
          total: response.data.total || 0,
        }))
      }
    } catch (err) {
      console.error('Error fetching groups:', err)
      setError(err.message || 'Failed to load groups')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchGroups()
  }, [pagination.page])

  // Handle search with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (pagination.page === 1) {
        fetchGroups()
      } else {
        setPagination(prev => ({ ...prev, page: 1 }))
      }
    }, 500)

    return () => clearTimeout(timer)
  }, [searchTerm])

  if (loading && groups.length === 0 && !searchTerm) return <PageSkeleton label="Loading groups" />
  if (error && groups.length === 0) return <ErrorState title="Groups didn’t load" message={error} onRetry={fetchGroups} />

  return (
    <Page>
      <PageHeader
        title="Groups"
        subtitle={pagination.total > 0 ? `${pagination.total.toLocaleString()} ${searchTerm ? 'matching' : 'in total'}` : undefined}
        actions={
          <IconButton
            icon={RefreshCw} label="Refresh" onClick={fetchGroups} disabled={loading}
            className={`-mr-2.5 ${loading ? '[&>svg]:animate-spin' : ''}`}
          />
        }
      />

      <div className="flex mb-5">
        <SearchBox label="Search groups" value={searchTerm} onChange={setSearchTerm} />
      </div>

      {error && <div className="mb-5"><Notice>{error}</Notice></div>}

      {groups.length === 0 && !loading
        ? <p className="py-6 border-y border-line text-ink-soft">{searchTerm ? 'No groups match. Try a different name.' : 'No groups have been created yet.'}</p>
        : <Table label="Groups" columns={columns} rows={groups} busy={loading} />}

      <Pager {...pagination} busy={loading} onPage={(page) => setPagination((prev) => ({ ...prev, page }))} />
    </Page>
  )
}
