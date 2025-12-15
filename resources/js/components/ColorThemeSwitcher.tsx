import { useState, useEffect } from 'react'

interface Color {
    name: string
    value: string
    gradientFrom: string
    gradientTo: string
    primary: string
    hover: string
    rgb: string
}

const colors: Color[] = [
    {
        name: 'Purple',
        value: 'purple',
        gradientFrom: '#a855f7',
        gradientTo: '#c084fc',
        primary: '#a855f7',
        hover: '#9333ea',
        rgb: '168, 85, 247'
    },
    {
        name: 'Blue',
        value: 'blue',
        gradientFrom: '#3b82f6',
        gradientTo: '#60a5fa',
        primary: '#3b82f6',
        hover: '#2563eb',
        rgb: '59, 130, 246'
    },
    {
        name: 'Green',
        value: 'green',
        gradientFrom: '#22c55e',
        gradientTo: '#4ade80',
        primary: '#22c55e',
        hover: '#16a34a',
        rgb: '34, 197, 94'
    },
    {
        name: 'Orange',
        value: 'orange',
        gradientFrom: '#f97316',
        gradientTo: '#fb923c',
        primary: '#f97316',
        hover: '#ea580c',
        rgb: '249, 115, 22'
    },
    {
        name: 'Yellow',
        value: 'yellow',
        gradientFrom: '#eab308',
        gradientTo: '#facc15',
        primary: '#eab308',
        hover: '#ca8a04',
        rgb: '234, 179, 8'
    },
    {
        name: 'Teal',
        value: 'teal',
        gradientFrom: '#0d9488',
        gradientTo: '#14b8a6',
        primary: '#0d9488',
        hover: '#0f766e',
        rgb: '13, 148, 136'
    },
    {
        name: 'Black',
        value: 'black',
        gradientFrom: '#1f2937',
        gradientTo: '#111827',
        primary: '#1f2937',
        hover: '#111827',
        rgb: '31, 41, 55'
    },
    {
        name: 'Cyan',
        value: 'cyan',
        gradientFrom: '#06b6d4',
        gradientTo: '#22d3ee',
        primary: '#06b6d4',
        hover: '#0891b2',
        rgb: '6, 182, 212'
    }
]

export default function ColorThemeSwitcher() {
    const [selectedColor, setSelectedColor] = useState(() => 
        localStorage.getItem('theme-color') || 'teal'
    )
    const [isOpen, setIsOpen] = useState(false)

    const updateTheme = (color: string) => {
        setSelectedColor(color)
        localStorage.setItem('theme-color', color)
        setIsOpen(false)

        const root = document.documentElement
        const selectedColorObj = colors.find(c => c.value === color)

        if (selectedColorObj) {
            root.style.setProperty('--primary-gradient-from', selectedColorObj.gradientFrom)
            root.style.setProperty('--primary-gradient-to', selectedColorObj.gradientTo)
            root.style.setProperty('--primary-color', selectedColorObj.primary)
            root.style.setProperty('--primary-hover', selectedColorObj.hover)
            root.style.setProperty('--primary-color-rgb', selectedColorObj.rgb)
        }
    }

    const toggleDropdown = () => {
        setIsOpen(!isOpen)
    }

    const closeDropdown = (event: MouseEvent) => {
        if (!(event.target as Element)?.closest('.theme-dropdown')) {
            setIsOpen(false)
        }
    }

    useEffect(() => {
        const savedColor = localStorage.getItem('theme-color') || 'teal'
        updateTheme(savedColor)
        
        document.addEventListener('click', closeDropdown)
        return () => {
            document.removeEventListener('click', closeDropdown)
        }
    }, [])

    return (
        <div className="relative theme-dropdown hidden lg:block">
            <button
                onClick={toggleDropdown}
                className="inline-flex items-center text-sm text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white cursor-pointer"
            >
                <span>Theme</span>
                <svg
                    className={`w-3.5 h-3.5 ml-1 text-gray-500 dark:text-gray-400 ${isOpen ? 'transform rotate-180' : ''}`}
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                >
                    <path
                        fillRule="evenodd"
                        d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                        clipRule="evenodd"
                    />
                </svg>
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-1 w-44 rounded-lg shadow-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 py-1 z-50">
                    {colors.map((color) => (
                        <button
                            key={color.value}
                            onClick={() => updateTheme(color.value)}
                            className={`w-full flex items-center px-3 py-1.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/70 cursor-pointer ${
                                selectedColor === color.value ? 'bg-gray-50 dark:bg-gray-700' : ''
                            }`}
                        >
                            <div className="flex items-center flex-1 min-w-0">
                                <div
                                    className="w-4 h-4 rounded-full mr-2.5"
                                    style={{
                                        background: `linear-gradient(to right, ${color.gradientFrom}, ${color.gradientTo})`
                                    }}
                                />
                                <span>{color.name}</span>
                            </div>
                            {selectedColor === color.value && (
                                <svg
                                    className="w-4 h-4 shrink-0"
                                    style={{ color: color.primary }}
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                                    />
                                </svg>
                            )}
                        </button>
                    ))}
                </div>
            )}
        </div>
    )
}
