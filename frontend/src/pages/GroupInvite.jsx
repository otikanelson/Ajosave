// frontend/src/pages/GroupInvite.jsx

import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import groupService from '../services/groupServices'
import { Page, PageHeader } from '../components/ui/Page'
import { PageSkeleton, ErrorState } from '../components/ui/States'
import InviteMembers from '../components/groups/InviteMembers'

const GroupInvite = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [group, setGroup] = useState(null)
  const [error, setError] = useState(null)

  const load = () => {
    setError(null)
    groupService.getGroupById(id).then((r) => setGroup(r.data.group)).catch((e) => setError(e.message || 'Check your connection and try again.'))
  }
  useEffect(load, [id])

  if (error) return <ErrorState title="This group didn’t load" message={error} onRetry={load} />
  if (!group) return <PageSkeleton label="Loading group" />
  return (
    <Page form>
      <PageHeader back={{ to: `/groups/${id}`, label: group.name }} title="Invite members" subtitle={`Bring people you trust into ${group.name}`} />
      <InviteMembers group={group} later="Back to the group" onDone={() => navigate(`/groups/${id}`)} />
    </Page>
  )
}

export default GroupInvite
