// frontend/src/pages/Groups.jsx

import React, { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import groupService from '../services/groupServices'
import Button from '../components/ui/Button'
import { Page, PageHeader, Section } from '../components/ui/Page'
import { PageSkeleton, ErrorState, EmptyState } from '../components/ui/States'
import { SquarePen, UserPlus } from 'lucide-react'
import { byUrgency } from '../utils/rotation'
import { GroupList } from '../components/groups/GroupRow'

const SECTIONS = [
  { title: 'Active', match: (g) => g.status === 'active' },
  { title: 'Not started yet', match: (g) => g.status === 'pending' },
  { title: 'Past groups', match: (g) => !['active', 'pending'].includes(g.status) },
]

const Groups = () => {
  const { user } = useAuth()
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchGroups()
  }, [])

  const fetchGroups = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await groupService.getUserGroups()
      setGroups((response.data.groups || []).sort(byUrgency(user)))
    } catch (err) {
      console.error('Failed to fetch groups:', err)
      setError(err.message || 'Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <PageSkeleton label="Loading your groups" />
  if (error) return <ErrorState title="Your groups didn’t load" message={error} onRetry={fetchGroups} />

  return (
    <Page>
      <PageHeader
        title="Groups"
        actions={groups.length > 0 && (
          <>
            <Button to="/groups/create" icon={SquarePen}>Create group</Button>
            <Button to="/groups/join" variant="secondary" icon={UserPlus}>Join group</Button>
          </>
        )}
      />

      {groups.length === 0 ? (
        <EmptyState
          title="You’re not in a group yet"
          actions={
            <>
              <Button to="/groups/create">Create a group</Button>
              <Button to="/groups/join" variant="secondary">Join with a code</Button>
            </>
          }
        >
          Create a group and invite people you trust, or enter the code an admin gave you.
        </EmptyState>
      ) : (
        <div className="space-y-8">
          {SECTIONS.map(({ title, match }) => {
            const matching = groups.filter(match)
            return matching.length > 0 && (
              <Section key={title} title={title}>
                <GroupList groups={matching} user={user} columns="sm:grid-cols-2 xl:grid-cols-3" />
              </Section>
            )
          })}
        </div>
      )}
    </Page>
  )
}

export default Groups
