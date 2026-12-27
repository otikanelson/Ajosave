// frontend/src/pages/GroupChats.jsx

import React, { useState, useEffect } from 'react'
import groupService from '../services/groupServices'
import Button from '../components/ui/Button'
import { Page, PageHeader } from '../components/ui/Page'
import { ErrorState, EmptyState, RowsSkeleton } from '../components/ui/States'
import ChatList, { ChatFrame } from '../components/groups/ChatList'

const GroupChats = () => {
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
      setGroups(response.data.groups || [])
    } catch (err) {
      setError(err.message || 'Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  if (error) return <ErrorState title="Your chats didn’t load" message={error} onRetry={fetchGroups} />

  if (!loading && groups.length === 0) {
    return (
      <Page>
        <PageHeader title="Chats" />
        <EmptyState
          title="No chats yet"
          actions={
            <>
              <Button to="/groups/create">Create a group</Button>
              <Button to="/groups/join" variant="secondary">Join with a code</Button>
            </>
          }
        >
          Every savings group has its own chat. Yours will show here once you’re in a group.
        </EmptyState>
      </Page>
    )
  }

  return (
    <ChatFrame
      showListOnPhone
      list={loading ? <div className="px-4"><RowsSkeleton /></div> : <ChatList groups={groups} />}
    >
      <p className="m-auto text-ink-soft">Choose a group to open its chat.</p>
    </ChatFrame>
  )
}

export default GroupChats
