import { useState, useEffect, useRef, useMemo } from 'react'
import { Bell } from 'lucide-react'

interface Notification {
    id: number
    title: string
    description: string
    time: string
    read: boolean
    priority: 'critical' | 'high' | 'normal' | 'low'
}

interface NotificationProps {
    user: {
        id: number
        name: string
        email: string
    }
}

export default function Notification({ user }: NotificationProps) {
    const [notificationsOpen, setNotificationsOpen] = useState(false)
    const [notifications, setNotifications] = useState<Notification[]>([
        {
            id: 1,
            title: 'New Update Available',
            description: 'A new software update is available for installation',
            time: '5 min ago',
            read: false,
            priority: 'high'
        },
        {
            id: 2,
            title: 'Welcome to Platform',
            description: 'Thanks for joining! Take a quick tour of our features',
            time: '1 hour ago',
            read: false,
            priority: 'normal'
        },
        {
            id: 3,
            title: 'System Maintenance',
            description: 'Scheduled maintenance in 2 hours',
            time: '2 hours ago',
            read: true,
            priority: 'low'
        }
    ])

    const unreadCount = useMemo(() => 
        notifications.filter(n => !n.read).length, 
        [notifications]
    )

    const toggleNotifications = () => {
        setNotificationsOpen(!notificationsOpen)
    }

    const markAsRead = (notificationId: number) => {
        setNotifications(prev => 
            prev.map(notification => 
                notification.id === notificationId 
                    ? { ...notification, read: true }
                    : notification
            )
        )
    }

    const handleClickAway = (event: MouseEvent) => {
        const notificationButton = document.querySelector('[data-notification-button]')
        const notificationDropdown = document.querySelector('[data-notification-dropdown]')

        if (!notificationButton?.contains(event.target as Node) &&
            !notificationDropdown?.contains(event.target as Node)) {
            setNotificationsOpen(false)
        }
    }

    const handleEscapeKey = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
            setNotificationsOpen(false)
        }
    }

    useEffect(() => {
        document.addEventListener('click', handleClickAway)
        document.addEventListener('keydown', handleEscapeKey)

        return () => {
            document.removeEventListener('click', handleClickAway)
            document.removeEventListener('keydown', handleEscapeKey)
        }
    }, [])

    const getPriorityBorderClass = (priority: string) => {
        switch (priority) {
            case 'critical': return 'border-red-500'
            case 'high': return 'border-yellow-500'
            case 'normal': return 'border-blue-500'
            case 'low': return 'border-gray-500'
            default: return 'border-gray-500'
        }
    }

    return (
        <div className="relative">
            {/* Notification Bell Button */}
            <button
                type="button"
                data-notification-button
                className="relative p-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white focus:outline-none rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                onClick={toggleNotifications}
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
            >
                <Bell className="w-6 h-6" />

                {/* Notification Counter Badge */}
                {unreadCount > 0 && (
                    <span
                        className="absolute top-0 right-0 inline-flex items-center justify-center px-1.5 py-1 text-xs font-medium leading-none text-white transform translate-x-1/2 -translate-y-1/2 bg-red-500 rounded-full"
                        role="status"
                    >
                        {unreadCount}
                    </span>
                )}
            </button>

            {/* Notification Dropdown */}
            {notificationsOpen && (
                <div
                    data-notification-dropdown
                    className="absolute right-0 z-50 mt-2 w-80 origin-top-right rounded-xl bg-white dark:bg-gray-800 py-2 shadow-lg ring-1 ring-gray-300 dark:ring-gray-700 ring-opacity-5"
                >
                    {/* Dropdown Header */}
                    <div className="px-4 py-2 border-b border-gray-100 dark:border-gray-700">
                        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Notifications</h3>
                    </div>

                    {/* Notification List */}
                    <div className="max-h-96 overflow-y-auto">
                        {notifications.length === 0 ? (
                            <div className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                                No notifications
                            </div>
                        ) : (
                            <ul>
                                {notifications.map((notification) => (
                                    <li
                                        key={notification.id}
                                        onClick={() => markAsRead(notification.id)}
                                        className={`px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors border-l-4 ${
                                            !notification.read ? 'bg-blue-50/50 dark:bg-blue-900/20' : ''
                                        } ${getPriorityBorderClass(notification.priority)}`}
                                    >
                                        <div className="flex gap-3">
                                            <div className="flex-1 min-w-0">
                                                <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                                                    {notification.title}
                                                </h4>
                                                <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                                                    {notification.description}
                                                </p>
                                                <time className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                                    {notification.time}
                                                </time>
                                            </div>
                                            {!notification.read && (
                                                <div className="w-2 h-2 mt-2 bg-blue-500 rounded-full" aria-hidden="true"></div>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
