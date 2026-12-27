// frontend/src/pages/GroupChat.jsx

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronLeft, Send, Check, CheckCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import groupService from '../services/groupServices'
import Button from '../components/ui/Button'
import { RowsSkeleton } from '../components/ui/States'
import ChatList, { ChatFrame } from '../components/groups/ChatList'
import { initials, plural } from '../utils/format'

// ─── Mock data (replace with real API / WebSocket) ────────────────────────────

const MOCK_ME = 'u1' // the sample message sent by the signed-in member

const MOCK_MESSAGES = [
  {
    _id: 'm1',
    content: 'Welcome to the group chat! 🎉',
    sender: { _id: 'system', firstName: 'System', lastName: '' },
    senderName: 'System',
    messageType: 'system',
    createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
    readBy: [],
    reactions: [],
    isEdited: false,
  },
  {
    _id: 'm2',
    content: 'Hey everyone! Excited to start saving together 💪',
    sender: { _id: 'u2', firstName: 'Amaka', lastName: 'Obi' },
    senderName: 'Amaka Obi',
    messageType: 'text',
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    readBy: [{ userId: 'u1', readAt: new Date().toISOString() }],
    reactions: [{ emoji: '🔥', users: ['u1'] }],
    isEdited: false,
  },
  {
    _id: 'm3',
    content: 'When is the first contribution due?',
    sender: { _id: 'u3', firstName: 'Chidi', lastName: 'Nwosu' },
    senderName: 'Chidi Nwosu',
    messageType: 'text',
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    readBy: [],
    reactions: [],
    isEdited: false,
  },
  {
    _id: 'm4',
    content: 'First contribution is due next Monday. Make sure your wallet is funded!',
    sender: { _id: 'u1', firstName: 'You', lastName: '' },
    senderName: 'You',
    messageType: 'text',
    createdAt: new Date(Date.now() - 1800000).toISOString(),
    readBy: [
      { userId: 'u2', readAt: new Date().toISOString() },
      { userId: 'u3', readAt: new Date().toISOString() },
    ],
    reactions: [{ emoji: '👍', users: ['u2', 'u3'] }],
    isEdited: false,
  },
  {
    _id: 'm5',
    content: 'Amaka Obi made a contribution of ₦25,000',
    sender: { _id: 'system', firstName: 'System', lastName: '' },
    senderName: 'System',
    messageType: 'system',
    createdAt: new Date(Date.now() - 600000).toISOString(),
    readBy: [],
    reactions: [],
    isEdited: false,
  },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString('en-NG', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

function formatDateDivider(iso) {
  const d = new Date(iso)
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)

  if (d.toDateString() === today.toDateString()) return 'Today'
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })
}

function shouldShowDateDivider(messages, index) {
  if (index === 0) return true
  return (
    new Date(messages[index].createdAt).toDateString() !==
    new Date(messages[index - 1].createdAt).toDateString()
  )
}

// ─── Sub-components ───────────────────────────────────────────────────────────

const DateDivider = ({ label }) => (
  <p className="my-5 text-center text-sm font-semibold text-ink-soft">{label}</p>
)

const SystemMessage = ({ content }) => (
  <p className="my-3 text-center text-sm text-ink-soft">{content}</p>
)

const Message = ({ message, isOwn, startsRun }) => (
  <div className={`flex gap-2.5 ${startsRun ? 'mt-4' : 'mt-1'} ${isOwn ? 'justify-end' : ''}`}>
    {!isOwn && (
      <span className="w-8 flex-shrink-0">
        {startsRun && (
          <span className="flex items-center justify-center w-8 h-8 rounded-full bg-primary-100 text-primary-800 text-xs font-bold" aria-hidden="true">
            {initials(message.senderName)}
          </span>
        )}
      </span>
    )}
    <div className={`max-w-[80%] sm:max-w-[65%] flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
      {!isOwn && startsRun && <p className="mb-1 text-sm font-semibold text-ink">{message.senderName}</p>}
      <div className={`px-3.5 py-2 rounded-2xl ${isOwn ? 'bg-primary-600 text-white rounded-br-md' : 'bg-wash text-ink rounded-bl-md'}`}>
        <p className="text-[15px] leading-relaxed whitespace-pre-wrap break-words">{message.content}</p>
      </div>
      <p className="mt-1 flex items-center gap-1.5 text-[13px] text-ink-soft">
        {message.reactions.map((r) => (
          <span key={r.emoji}>{r.emoji} {r.users.length}</span>
        ))}
        {message.isEdited && <span>Edited</span>}
        <span>{formatTime(message.createdAt)}</span>
        {isOwn && (
          message.readBy.length > 0
            ? <CheckCheck className="w-3.5 h-3.5 text-primary-600" aria-label="Read" />
            : <Check className="w-3.5 h-3.5" aria-label="Sent" />
        )}
      </p>
    </div>
  </div>
)

// ─── Main Component ───────────────────────────────────────────────────────────

const GroupChat = () => {
  const { id } = useParams()
  const { user } = useAuth()

  const currentUserId = user?._id || MOCK_ME // fallback for mock

  const [groups, setGroups] = useState(null)
  const [messages, setMessages] = useState(MOCK_MESSAGES)
  const [inputText, setInputText] = useState('')
  const [isSending, setIsSending] = useState(false)

  useEffect(() => {
    groupService.getUserGroups()
      .then((response) => setGroups(response.data.groups || []))
      .catch(() => setGroups([]))
  }, [])

  const group = groups?.find((g) => g._id === id)

  // Switching between chats keeps this page mounted, so start each one fresh
  useEffect(() => {
    setMessages(MOCK_MESSAGES)
    setInputText('')
  }, [id])

  const listRef = useRef(null)
  const inputRef = useRef(null)

  // Scroll to bottom on new messages
  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages])

  const handleSend = useCallback(async () => {
    const text = inputText.trim()
    if (!text || isSending) return

    const newMsg = {
      _id: `m_${Date.now()}`,
      content: text,
      sender: { _id: currentUserId, firstName: user?.firstName || 'You', lastName: user?.lastName || '' },
      senderName: user ? `${user.firstName} ${user.lastName}` : 'You',
      messageType: 'text',
      createdAt: new Date().toISOString(),
      readBy: [],
      reactions: [],
      isEdited: false,
    }

    setInputText('')
    setMessages(prev => [...prev, newMsg])
    inputRef.current?.focus()

    // TODO: replace with real API / WebSocket emit
    // setIsSending(true)
    // try { await chatService.sendMessage(id, text) }
    // catch (e) { console.error(e) }
    // finally { setIsSending(false) }
  }, [inputText, isSending, currentUserId, user, id])

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const senderId = (message) => (message.sender._id === MOCK_ME ? currentUserId : message.sender._id)

  return (
    <ChatFrame list={groups === null ? <div className="px-4"><RowsSkeleton /></div> : groups.length > 0 && <ChatList groups={groups} activeId={id} />}>
      <header className="flex items-center gap-2 h-16 pl-2 pr-4 lg:px-6 border-b border-line flex-shrink-0">
        <Link to="/chats" aria-label="All chats" className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-ink-soft hover:bg-wash">
          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
        </Link>
        <div className="flex-1 min-w-0">
          <h2 className="text-[17px] leading-tight font-bold text-ink truncate">{group?.name || 'Group chat'}</h2>
          {group && <p className="text-sm text-ink-soft">{plural(group.members?.length ?? 0, 'member')}</p>}
        </div>
        <Button to={`/groups/${id}`} size="sm" variant="secondary">View group</Button>
      </header>

      <div ref={listRef} className="flex-1 min-h-0 overflow-y-auto" role="log" aria-label="Messages">
        <div className="max-w-3xl mx-auto px-4 lg:px-6 py-2 pb-6">
          {messages.map((msg, index) => {
            const previous = messages[index - 1]
            return (
              <React.Fragment key={msg._id}>
                {shouldShowDateDivider(messages, index) && <DateDivider label={formatDateDivider(msg.createdAt)} />}
                {msg.messageType === 'system' ? (
                  <SystemMessage content={msg.content} />
                ) : (
                  <Message
                    message={msg}
                    isOwn={senderId(msg) === currentUserId}
                    startsRun={!previous || previous.messageType === 'system' || senderId(previous) !== senderId(msg)}
                  />
                )}
              </React.Fragment>
            )
          })}
        </div>
      </div>

      <div className="border-t border-line flex-shrink-0">
        <div className="max-w-3xl mx-auto flex items-end gap-2 px-4 lg:px-6 py-3">
          <textarea
            ref={inputRef}
            aria-label="Message"
            placeholder="Write a message"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            className="flex-1 min-h-[44px] max-h-32 px-3 py-2.5 rounded-lg border border-line-strong text-[15px] leading-snug text-ink placeholder:text-ink-soft resize-none [field-sizing:content] focus:outline-none focus:border-primary-600 focus:ring-1 focus:ring-primary-600"
          />
          <Button onClick={handleSend} disabled={!inputText.trim() || isSending} icon={Send}>Send</Button>
        </div>
      </div>
    </ChatFrame>
  )
}

export default GroupChat
