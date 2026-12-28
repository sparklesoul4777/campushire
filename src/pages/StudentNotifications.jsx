import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Bell,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  FileText,
  Info,
  Trash2,
  Check,
  CheckCheck,
  LoaderCircle,
  RefreshCw,
  Inbox,
} from 'lucide-react'

import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

const filters = ['All', 'Unread', 'Read']

function getNotificationIcon(type) {
  switch (type) {
    case 'application':
    case 'application_update':
      return FileText
    case 'job':
    case 'job_alert':
      return BriefcaseBusiness
    case 'success':
    case 'selected':
      return CheckCircle2
    case 'reminder':
      return Clock3
    default:
      return Info
  }
}

function formatDate(date) {
  if (!date) return 'Recently'

  const value = new Date(date)

  if (Number.isNaN(value.getTime())) return 'Recently'

  return value.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function StudentNotifications() {
  const { user } = useAuth()

  const [notifications, setNotifications] = useState([])
  const [activeFilter, setActiveFilter] = useState('All')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const loadNotifications = useCallback(async (showLoader = true) => {
    if (!user) {
      setNotifications([])
      setLoading(false)
      return
    }

    if (showLoader) setLoading(true)

    setError('')

    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Notification loading error:', error.message)
      setError(error.message)
      setNotifications([])
    } else {
      setNotifications(data || [])
    }

    setLoading(false)
    setRefreshing(false)
  }, [user])

  useEffect(() => {
    loadNotifications()

    if (!user) return

    const channel = supabase
      .channel(`student-notifications-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        () => loadNotifications(false)
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user, loadNotifications])

  const unreadCount = useMemo(
    () => notifications.filter(item => !item.is_read).length,
    [notifications]
  )

  const filteredNotifications = useMemo(() => {
    if (activeFilter === 'Unread') {
      return notifications.filter(item => !item.is_read)
    }

    if (activeFilter === 'Read') {
      return notifications.filter(item => item.is_read)
    }

    return notifications
  }, [notifications, activeFilter])

  const markAsRead = async (notificationId) => {
    const previous = notifications

    setNotifications(items =>
      items.map(item =>
        item.id === notificationId
          ? { ...item, is_read: true }
          : item
      )
    )

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId)
      .eq('user_id', user.id)

    if (error) {
      setNotifications(previous)
      setError(error.message)
    }
  }

  const markAllAsRead = async () => {
    if (!unreadCount) return

    const previous = notifications

    setNotifications(items =>
      items.map(item => ({ ...item, is_read: true }))
    )

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false)

    if (error) {
      setNotifications(previous)
      setError(error.message)
    }
  }

  const deleteNotification = async (notificationId) => {
    const previous = notifications

    setNotifications(items =>
      items.filter(item => item.id !== notificationId)
    )

    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', notificationId)
      .eq('user_id', user.id)

    if (error) {
      setNotifications(previous)
      setError(error.message)
    }
  }

  const refresh = () => {
    setRefreshing(true)
    loadNotifications(false)
  }

  return (
    <div className="mx-auto max-w-6xl space-y-7">

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-blue-600">
            Student Workspace
          </p>

          <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            Notifications
          </h1>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Stay updated with your placement activities.
          </p>
        </div>

        <button
          onClick={refresh}
          disabled={refreshing}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <RefreshCw
            size={16}
            className={refreshing ? 'animate-spin' : ''}
          />
          Refresh
        </button>
      </div>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Total Notifications
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                {notifications.length}
              </p>
            </div>

            <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-950/40">
              <Bell size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Unread Notifications
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                {unreadCount}
              </p>
            </div>

            <div className="rounded-xl bg-amber-50 p-3 text-amber-600 dark:bg-amber-950/40">
              <Inbox size={22} />
            </div>
          </div>
        </div>
      </div>

      {/* Notification List */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">

        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {filters.map(filter => (
              <button
                key={filter}
                onClick={() => setActiveFilter(filter)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                  activeFilter === filter
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {filter}
                {filter === 'Unread' && unreadCount > 0 && (
                  <span className="ml-2 rounded-full bg-white/20 px-2 py-0.5 text-xs">
                    {unreadCount}
                  </span>
                )}
              </button>
            ))}
          </div>

          <button
            onClick={markAllAsRead}
            disabled={unreadCount === 0}
            className="flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <CheckCheck size={17} />
            Mark all as read
          </button>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <LoaderCircle className="h-8 w-8 animate-spin text-blue-600" />
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-red-600">
              {error}
            </p>
            <button
              onClick={refresh}
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Try Again
            </button>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
            <div className="rounded-2xl bg-slate-100 p-5 text-slate-400 dark:bg-slate-800">
              <Inbox size={32} />
            </div>

            <h3 className="mt-5 text-lg font-bold text-slate-800 dark:text-white">
              {activeFilter === 'All'
                ? 'No notifications yet'
                : `No ${activeFilter.toLowerCase()} notifications`}
            </h3>

            <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
              Important placement updates and application activity will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredNotifications.map(notification => {
              const Icon = getNotificationIcon(notification.type)

              return (
                <article
                  key={notification.id}
                  className={`flex gap-4 p-5 transition hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                    !notification.is_read
                      ? 'bg-blue-50/40 dark:bg-blue-950/10'
                      : ''
                  }`}
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                    <Icon size={21} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        {notification.title || 'CampusHire Update'}
                      </h3>

                      {!notification.is_read && (
                        <span className="h-2 w-2 rounded-full bg-blue-600" />
                      )}
                    </div>

                    <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
                      {notification.message}
                    </p>

                    <p className="mt-2 text-xs text-slate-400">
                      {formatDate(notification.created_at)}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-3">
                    {!notification.is_read && (
                      <button
                        title="Mark as read"
                        onClick={() => markAsRead(notification.id)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-slate-700"
                      >
                        <Check size={17} />
                      </button>
                    )}

                    <button
                      title="Delete notification"
                      onClick={() => deleteNotification(notification.id)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-slate-700"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {!loading && !error && notifications.length > 0 && (
          <div className="border-t border-slate-100 px-5 py-4 dark:border-slate-800">
            <p className="text-xs text-slate-400">
              Showing {filteredNotifications.length} of {notifications.length} notifications
            </p>
          </div>
        )}
      </section>
    </div>
  )
}