import { useState, useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Bell, Bug, CalendarDays, ChevronRight, MessageSquareText, Send } from 'lucide-react'
import { api, cache, send, show, notify, message, useSpace, reviewing, confirmAction } from '../core'
import { Modal } from '../components/ui'
import './inbox.css'

type Topic = 'feedback' | 'problem'
const labels = { feedback: 'Feedback', problem: 'Problem report', notification: 'Notification' }
type Entry = {
  id: string
  kind: keyof typeof labels
  subject: string
  preview: string
  unread: boolean
  updatedAt: string
}
type Thread = Entry & {
  allowReplies: boolean
  count: number
  messages: { body: string; at: string; from: 'admin' | 'user' }[]
}
type Page = { rows: Entry[]; total: number; limit: number }
const when = (v: string) =>
  new Date(v).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
function refresh() {
  void cache.invalidateQueries({ queryKey: ['inbox'] })
}
function useInboxQuery<T>(path: string, enabled = true) {
  return useQuery({
    queryKey: ['inbox', path],
    queryFn: () => api<T>(path),
    enabled: enabled && !reviewing,
    refetchInterval: 20000,
    staleTime: 0,
  })
}
export function Notifications({ due, reminders }: { due: number; reminders: boolean }) {
  const count = useInboxQuery<{ unread: number }>('inbox/unread').data?.unread
  const previous = useRef<number | undefined>(undefined)
  useEffect(() => {
    if (count === undefined) return
    if (previous.current !== undefined && count > previous.current)
      notify('You have a new message in your inbox', 'info')
    previous.current = count
  }, [count])
  if (reviewing && !reminders) return null
  const label = reviewing ? 'Upcoming targets' : 'Notifications'
  return (
    <button
      className="icon bell"
      aria-label={label}
      title={count ? count + ' unread conversations' : label}
      onClick={() => show(reviewing ? { type: 'alerts' } : { type: 'inbox' })}
    >
      <Bell />
      {count ? (
        <b className="mail-count">{count > 99 ? '99+' : count}</b>
      ) : reminders && due > 0 ? (
        <i />
      ) : null}
    </button>
  )
}
export function ContactButtons({ choose }: { choose?: (kind: Topic) => void }) {
  const start = (section: Topic) => (choose ? choose(section) : show({ type: 'inbox', section }))
  return (
    <div className="mail-actions">
      <button className="filter" onClick={() => start('feedback')}>
        <MessageSquareText />
        Give feedback
      </button>
      <button className="filter" onClick={() => start('problem')}>
        <Bug />
        Report a problem
      </button>
    </div>
  )
}

export function Inbox({ section }: { section?: Topic }) {
  const { p, summary } = useSpace()
  const [kind, compose] = useState(section)
  const [id, open] = useState('')
  const [page, move] = useState(1)
  const [subject, title] = useState('')
  const [body, write] = useState('')
  const [busy, wait] = useState(false)
  const [error, fail] = useState('')
  const list = useInboxQuery<Page>('inbox?page=' + page, !kind && !id)
  const selected = useInboxQuery<Thread>('inbox/' + id, !!id)
  const thread = selected.data
  const history = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (history.current) history.current.scrollTop = history.current.scrollHeight
  }, [thread?.count, id])
  useEffect(() => {
    if (!thread?.unread || document.hidden) return
    void send('inbox/' + thread.id + '/read', { count: thread.count })
      .then(refresh)
      .catch(() => {})
  }, [thread, selected.dataUpdatedAt])
  async function leave(close: boolean) {
    if (busy) return
    if (
      (body.trim() || subject.trim()) &&
      !(await confirmAction('Discard this draft?', 'Your unsent message will be lost.', 'Discard', true))
    )
      return
    if (close) return show(null)
    compose(undefined)
    open('')
    fail('')
    write('')
    title('')
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy || !body.trim() || (kind && !subject.trim())) return
    wait(true)
    fail('')
    try {
      if (kind) {
        const t = await send<{ id: string }>('inbox', { kind, subject, body })
        notify(kind === 'feedback' ? 'Feedback sent' : 'Problem reported')
        open(t.id)
        compose(undefined)
        title('')
        move(1)
      } else {
        await send('inbox/' + id + '/replies', { body })
        notify('Reply sent')
      }
      write('')
      refresh()
    } catch (e) {
      fail(message(e))
    } finally {
      wait(false)
    }
  }
  const heading =
    kind === 'feedback'
      ? 'Give feedback'
      : kind
        ? 'Report a problem'
        : id
          ? 'Conversation'
          : 'Notifications'
  const loading = id ? selected : list
  return (
    <Modal title={heading} close={() => void leave(true)} wide>
      <div className="mailbox">
        {(id || kind) && (
          <button className="mail-back" onClick={() => void leave(false)} disabled={busy}>
            <ArrowLeft />
            Inbox
          </button>
        )}
        {!kind && !id && (
          <>
            <ContactButtons choose={compose} />
            {p.reminders && (
              <button className="mail-targets" onClick={() => show({ type: 'alerts' })}>
                <CalendarDays /> Upcoming targets <span>{summary.due}</span>
                <ChevronRight />
              </button>
            )}
            <h3>Inbox</h3>
            {list.data?.rows.map((t) => (
              <button className="mail-row" key={t.id} onClick={() => open(t.id)}>
                <span>
                  {t.kind === 'notification' ? (
                    <Bell />
                  ) : t.kind === 'problem' ? (
                    <Bug />
                  ) : (
                    <MessageSquareText />
                  )}
                </span>
                <span>
                  <small>
                    {labels[t.kind]} · {when(t.updatedAt)}
                  </small>
                  <strong>{t.subject}</strong>
                  <span>{t.preview}</span>
                </span>
                {t.unread && <i aria-label="Unread" />}
                <ChevronRight />
              </button>
            ))}
            {list.data && !list.data.total && (
              <p className="desc">Your reports, feedback and messages from Aurel will appear here.</p>
            )}
            {list.data && list.data.total > list.data.limit && (
              <div className="line">
                <button className="filter" disabled={page === 1} onClick={() => move(page - 1)}>
                  Previous
                </button>
                <small>Page {page}</small>
                <button
                  className="filter"
                  disabled={page * list.data.limit >= list.data.total}
                  onClick={() => move(page + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
        {!kind && loading.isPending && <p role="status">Loading messages…</p>}
        {!kind && loading.isError && (
          <button className="filter" onClick={() => void loading.refetch()}>
            Couldn’t load messages. Retry
          </button>
        )}
        {id && thread && (
          <>
            <div>
              <small>{labels[thread.kind]}</small>
              <h3>{thread.subject}</h3>
            </div>
            <div className="mail-history" ref={history} role="log">
              {thread.messages.map((m, i) => (
                <div key={i} className={m.from === 'user' ? 'mine' : ''}>
                  <small>
                    {m.from === 'user' ? 'You' : 'Aurel Admin'} · {when(m.at)}
                  </small>
                  <p>{m.body}</p>
                </div>
              ))}
            </div>
            {!thread.allowReplies && (
              <p className="desc">Replies are turned off for this notification.</p>
            )}
          </>
        )}
        {(kind || thread?.allowReplies) && (
          <form onSubmit={submit}>
            {kind && (
              <label>
                Subject
                <input
                  autoFocus
                  required
                  value={subject}
                  maxLength={120}
                  onChange={(e) => title(e.target.value)}
                  placeholder={kind === 'problem' ? 'What went wrong?' : 'What’s on your mind?'}
                />
              </label>
            )}
            <label>
              {kind ? 'Message' : 'Reply'}
              <textarea
                required
                value={body}
                maxLength={3000}
                onChange={(e) => write(e.target.value)}
                rows={kind ? 5 : 2}
                placeholder={
                  kind === 'problem'
                    ? 'What did you do, and what happened instead?'
                    : kind
                      ? 'Tell us what you’d like to see…'
                      : 'Write a reply…'
                }
              />
            </label>
            <small>
              {kind
                ? 'Aurel admins can read this message and reply here. Leave out passwords and app locks.'
                : body.length + ' / 3000'}
            </small>
            {error && <p role="alert">{error}</p>}
            <button className="primary" disabled={busy || !body.trim() || (!!kind && !subject.trim())}>
              <Send />
              {busy
                ? 'Sending…'
                : kind === 'feedback'
                  ? 'Send feedback'
                  : kind
                    ? 'Send report'
                    : 'Send reply'}
            </button>
          </form>
        )}
      </div>
    </Modal>
  )
}
