import { useState, useEffect } from 'react'
import { usePage } from '@inertiajs/react'
import { sanitizeHtml } from '@/lib/sanitize-html';

interface AlertConfig {
    iconColor: string
    bgColor: string
    textColor: string
    iconPath: string
}

interface AlertState {
    visible: boolean
    type: string
    title: string
    message: string
    iconColor: string
    bgColor: string
    textColor: string
    iconPath: string
}

const alertConfigs: Record<string, AlertConfig> = {
    success: {
        iconColor: 'text-green-500 bg-green-100',
        bgColor: 'bg-green-100',
        textColor: 'text-green-700',
        iconPath: 'M10 .5a9.5 9.5 0 1 0 9.5 9.5A9.51 9.51 0 0 0 10 .5Zm3.707 8.207-4 4a1 1 0 0 1-1.414 0l-2-2a1 1 0 0 1 1.414-1.414L9 10.586l3.293-3.293a1 1 0 0 1 1.414 1.414Z'
    },
    danger: {
        iconColor: 'text-red-500 bg-red-100',
        bgColor: 'bg-red-100',
        textColor: 'text-red-700',
        iconPath: 'M10 .5a9.5 9.5 0 1 0 9.5 9.5A9.51 9.51 0 0 0 10 .5Zm3.707 11.793a1 1 0 1 1-1.414 1.414L10 11.414l-2.293 2.293a1 1 0 0 1-1.414-1.414L8.586 10 6.293 7.707a1 1 0 0 1 1.414-1.414L10 8.586l2.293-2.293a1 1 0 0 1 1.414 1.414L11.414 10l2.293 2.293Z'
    },
    warning: {
        iconColor: 'text-orange-500 bg-orange-100',
        bgColor: 'bg-orange-100',
        textColor: 'text-orange-700',
        iconPath: 'M10 .5a9.5 9.5 0 1 0 9.5 9.5A9.51 9.51 0 0 0 10 .5ZM10 15a1 1 0 1 1 0-2 1 1 0 0 1 0 2Zm1-4a1 1 0 0 1-2 0V6a1 1 0 0 1 2 0v5Z'
    },
    info: {
        iconColor: 'text-blue-500 bg-blue-100',
        bgColor: 'bg-blue-100',
        textColor: 'text-blue-700',
        iconPath: 'M10 .5a9.5 9.5 0 1 0 9.5 9.5A9.51 9.51 0 0 0 10 .5ZM9.5 4a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3ZM12 15H8a1 1 0 0 1 0-2h1v-3H8a1 1 0 0 1 0-2h2a1 1 0 0 1 1 1v4h1a1 1 0 0 1 0 2Z'
    }
}

const flashMessageTypes = [
    {
        check: (flash: any) => flash.status === 'two-factor-authentication-enabled',
        title: 'Two-Factor Authentication',
        getMessage: () => 'Two-factor authentication has been enabled.',
        type: 'success'
    },
    {
        check: (flash: any) => flash.status === 'two-factor-authentication-disabled',
        title: 'Two-Factor Authentication',
        getMessage: () => 'Two-factor authentication has been disabled.',
        type: 'warning'
    },
    {
        check: (flash: any) => flash.status === 'recovery-codes-generated',
        title: 'Recovery Codes',
        getMessage: () => 'Recovery codes have been successfully generated.',
        type: 'info'
    },
    {
        check: (flash: any) => flash.status === 'profile-information-updated',
        title: 'Profile Updated',
        getMessage: () => 'Your profile information has been updated successfully.',
        type: 'success'
    },
    {
        check: (flash: any) => flash.status === 'password-updated',
        title: 'Password Updated',
        getMessage: () => 'Your password has been updated successfully.',
        type: 'success'
    },
    {
        check: (flash: any) => flash.message,
        title: 'Notice',
        getMessage: (flash: any) => flash.message,
        type: 'info'
    },
    {
        check: (flash: any) => flash.success,
        title: 'Success',
        getMessage: (flash: any) => flash.success,
        type: 'success'
    },
    {
        check: (flash: any) => flash.error,
        title: 'Error',
        getMessage: (flash: any) => flash.error,
        type: 'danger'
    },
    {
        check: (flash: any) => flash.warning,
        title: 'Warning',
        getMessage: (flash: any) => flash.warning,
        type: 'warning'
    }
]

export default function FlashMessage() {
    const { props } = usePage()
    const [alert, setAlert] = useState<AlertState>({
        visible: false,
        type: 'success',
        title: '',
        message: '',
        iconColor: '',
        bgColor: '',
        textColor: '',
        iconPath: ''
    })

    const getAlertConfig = (type: string): AlertConfig => {
        return alertConfigs[type] || alertConfigs.success
    }

    const showAlert = (title: string, message: string, type: string = 'success', timeout: number = 10000) => {
        const config = getAlertConfig(type)

        setAlert({
            visible: true,
            type,
            title,
            message,
            ...config
        })

        setTimeout(() => {
            setAlert(prev => ({ ...prev, visible: false }))
        }, timeout)
    }

    const closeAlert = () => {
        setAlert(prev => ({ ...prev, visible: false }))
    }

    useEffect(() => {
        const flash = (props as any).flash
        if (!flash) return

        console.log('Flash data:', flash)

        const errors = (props as any).errors || {}
        if (Object.keys(errors).length > 0) {
            showAlert('Form Error', 'Please review the highlighted fields.', 'warning')
            return
        }

        for (const flashType of flashMessageTypes) {
            if (flashType.check(flash)) {
                const message = typeof flashType.getMessage === 'function'
                    ? flashType.getMessage(flash)
                    : flashType.getMessage

                showAlert(flashType.title, message, flashType.type)
                return
            }
        }
    }, [(props as any).flash])

    if (!alert.visible) {
        return null
    }

    return (
        <div
            id={`toast-${alert.type}`}
            role="alert"
            aria-live="polite"
            className={`fixed z-50 flex items-center justify-center px-5 py-3 rounded-lg top-4 right-4 shadow-md ${alert.bgColor} ${alert.textColor}`}
        >
            <div className={`inline-flex items-center justify-center flex-shrink-0 w-8 h-8 ${alert.iconColor} rounded-lg`}>
                <svg
                    className="w-5 h-5"
                    aria-hidden="true"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                >
                    <path d={alert.iconPath} />
                </svg>
                <span className="sr-only">{alert.type} icon</span>
            </div>

            <div className="ml-3 text-sm font-normal">
                <h2 className="block font-medium uppercase">{alert.title}</h2>
                <p className="text-gray-700 mt-1" dangerouslySetInnerHTML={{ __html: sanitizeHtml(alert.message) }} />
            </div>

            <button
                onClick={closeAlert}
                type="button"
                className="relative -top-4 -right-2 ml-auto -mx-1.5 -my-1.5 bg-white text-gray-400 hover:text-gray-900 rounded-lg focus:ring-2 focus:ring-gray-300 p-1 hover:bg-gray-100 hover:cursor-pointer inline-flex items-center justify-center h-6 w-6"
                aria-label={`Close ${alert.type} message`}
            >
                <svg
                    className="w-3 h-3"
                    aria-hidden="true"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 14 14"
                >
                    <path
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="m1 1 6 6m0 0 6 6M7 7l6-6M7 7l-6 6"
                    />
                </svg>
            </button>
        </div>
    )
}
