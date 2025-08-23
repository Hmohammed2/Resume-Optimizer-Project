import React, { useEffect, useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { useAuth } from '../components/contexts/AuthContext'
import {
    LayoutDashboard,
    Gauge,
    Trophy,
    Shield,
    CreditCard,
    HelpCircle,
    LogOut,
    Menu,
    ListTodo,
    FileText,
} from 'lucide-react'

// NOTE: adjust these import paths to wherever you saved the extracted components
import BillingCard from '../components/profile/BillingCard'
import SecurityCard from '../components/profile/SecurityCard'
import Optimizer from '../components/profile/Optimizer'
import Achievements from '../components/profile/Achievements'
import OverviewStats from '../components/profile/OverviewStats'
import XpBarRPG from '../components/XpBarRPG'
import { useGamification } from '../components/contexts/GamificationContext'
import { Avatar } from '../utils/Avatar'
import SupportCard from '../components/profile/SupportCard'
import { ResumeCard } from '../components/profile/ResumeCard.jsx'
import ApplicationTracker from '../components/profile/ApplicationTracker.jsx'

const TABS = [
    { key: 'Overview', icon: LayoutDashboard },
    { key: 'Saved Outputs', icon: FileText },
    { key: 'Resume Optimizion', icon: Gauge },
    { key: 'Application Tracker', icon: ListTodo },
    { key: 'Achievements & Progress', icon: Trophy },
    { key: 'Security', icon: Shield },
    { key: 'Billing', icon: CreditCard },
    { key: 'Support', icon: HelpCircle },
    { key: 'Logout', icon: LogOut },
]

export default function Dashboard() {
    const [selectedTab, setSelectedTab] = useState('Overview')
    const [isSidebarOpen, setIsSidebarOpen] = useState(false)
    const { user, logout, loading } = useAuth()
    const { xpProgress, currentLevel, levelName, levelIcon, state } = useGamification()
    const navigate = useNavigate()

    const isPro = (() => {
        const sub = user?.subscription
        if (!sub) return false
        const s = Array.isArray(sub) ? sub[0] : sub
        const type = s?.type ?? s?.subscription_type
        const status = s?.status ?? s?.subscription_status
        const endsAt = s?.current_period_end ? new Date(s.current_period_end) : null
        return type === 'pro' && status === 'active' && (!endsAt || endsAt > new Date())
    })()

    useEffect(() => {
        if (loading) return
        if (!user) {
            navigate('/login', { replace: true })
        }
    }, [user, loading, navigate])

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
            </div>
        )
    }

    if (!user) {
        return <Navigate to="/" replace />
    }

    const handleOnClick = async (value) => {
        if (value === 'Logout') {
            await logout()
            navigate('/')
        } else {
            setSelectedTab(value)
            setIsSidebarOpen(false) // close mobile drawer on selection
        }
    }

    const renderComponent = () => {
        switch (selectedTab) {
            case 'Overview':
                return <OverviewStats />
            case 'Saved Outputs':
                return <ResumeCard setSelectedTab={setSelectedTab} />
            case 'Resume Optimizion':
                return <Optimizer />
            case 'Application Tracker':
                return <ApplicationTracker />
            case 'Achievements & Progress':
                return <Achievements />
            case 'Security':
                return <SecurityCard />
            case 'Billing':
                return <BillingCard />
            case 'Support':
                return <SupportCard />
            default:
                return null
        }
    }

    return (
        <div className="flex flex-col lg:flex-row min-h-screen bg-gray-50">
            {/* Mobile Topbar */}
            <div className="lg:hidden h-16 w-full bg-gray-900 text-white px-4 flex justify-between items-center z-40">
                <h2 className="text-lg font-semibold">Dashboard</h2>
                <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} aria-label="Toggle sidebar">
                    <Menu size={20} />
                </button>
            </div>

            {/* Desktop Sidebar */}
            <nav className="hidden lg:block bg-white lg:border-r flex-shrink-0 lg:w-64">
                <div className="p-6 border-b">
                    <div className="flex items-center gap-3">
                        <div className={`${isPro ? 'ring-2 ring-yellow-400 p-[2px] rounded-full' : ''}`}>
                            <Avatar user={user} size={28} />
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold">Welcome back, {user?.firstName || user?.email}</h2>
                            <p className="text-xs text-gray-500">Choose a tab</p>
                        </div>
                    </div>
                </div>

                {/* Tabs */}
                <ul className="py-2">
                    {TABS.map(({ key, icon: Icon }) => (
                        <li key={key} className="px-3 py-1.5">
                            <button
                                onClick={() => handleOnClick(key)}
                                className={`w-full flex items-center gap-3 rounded-xl px-2 py-2 transition
                  ${selectedTab === key ? 'bg-blue-50 ring-1 ring-blue-200' : 'hover:bg-gray-50'}`}
                            >
                                <Icon className={`h-4 w-4 ${selectedTab === key ? 'text-blue-600' : 'text-gray-500'}`} />
                                <span className="text-sm font-medium">{key}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            </nav>

            {/* Mobile Drawer Overlay */}
            {isSidebarOpen && (
                <div className="fixed inset-0 z-50 lg:hidden">
                    {/* Backdrop */}
                    <button
                        aria-label="Close sidebar overlay"
                        onClick={() => setIsSidebarOpen(false)}
                        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                    />
                    {/* Drawer Panel (below the 64px topbar) */}
                    <div
                        className="absolute top-16 left-0 right-0 rounded-b-2xl bg-white shadow-xl border-t border-gray-200"
                        style={{ animation: 'slideDown .18s ease-out' }}
                    >
                        <div className="max-h-[calc(100vh-4rem)] overflow-y-auto">
                            <div className="p-5 border-b">
                                <div className="flex items-center gap-3">
                                    <div className={`${isPro ? 'ring-2 ring-yellow-400 p-[2px] rounded-full' : ''}`}>
                                        <Avatar user={user} size={28} />
                                    </div>
                                    <div>
                                        <h2 className="text-base font-semibold">
                                            Welcome back, {user?.firstName || user?.email}
                                        </h2>
                                        <p className="text-[11px] text-gray-500">Choose a tab</p>
                                    </div>
                                </div>
                            </div>

                            <ul className="py-2">
                                {TABS.map(({ key, icon: Icon }) => (
                                    <li key={key} className="px-3 py-1.5">
                                        <button
                                            onClick={() => handleOnClick(key)}
                                            className={`w-full flex items-center gap-3 rounded-xl px-2 py-3 transition
                        ${selectedTab === key ? 'bg-blue-50 ring-1 ring-blue-200' : 'hover:bg-gray-50'}`}
                                        >
                                            <Icon className={`h-4 w-4 ${selectedTab === key ? 'text-blue-600' : 'text-gray-500'}`} />
                                            <span className="text-sm font-medium">{key}</span>
                                        </button>
                                    </li>
                                ))}
                            </ul>

                            <div className="h-3" />
                        </div>
                    </div>

                    {/* quick keyframe for subtle slide */}
                    <style>{`
            @keyframes slideDown {
              from { transform: translateY(-8px); opacity: .5; }
              to   { transform: translateY(0); opacity: 1; }
            }
          `}</style>
                </div>
            )}

            {/* Main Content */}
            <main className="flex-1 p-4 lg:p-6 bg-gray-50">
                {/* XP strip above the main header */}
                <div className="mb-4">
                    <div className="bg-white border rounded-xl p-4">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

                            {/* Level + Icon */}
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                                {levelIcon}
                                <span>Level {currentLevel} – {levelName}</span>
                            </div>

                            {/* Streak */}
                            <div className="flex flex-col items-start sm:items-center text-sm text-gray-600">
                                <span className="font-medium text-lg">🔥 Streak: {state.streak.days} day{state.streak.days > 1 ? 's' : ''}</span>
                                <span className="text-xs text-gray-500">Keep optimizing your resumes daily!</span>
                            </div>

                            {/* XP bar */}
                            <div className="flex flex-col items-end sm:items-center gap-1">
                                <span className="text-[11px] text-gray-500">
                                    {Number(xpProgress?.intoLevel ?? 0)} / {Number((xpProgress?.intoLevel ?? 0) + (xpProgress?.toNext ?? 0))} XP
                                </span>
                                <XpBarRPG
                                    ratio={Number(xpProgress?.ratio ?? 0)}
                                    level={currentLevel}
                                    into={Number(xpProgress?.intoLevel ?? 0)}
                                    toNext={Number(xpProgress?.toNext ?? 0)}
                                    isPro={isPro}
                                    compact
                                />
                            </div>

                        </div>
                    </div>
                </div>


                <header className="bg-white border rounded-xl p-4 mb-4">
                    <h2 className="text-xl font-semibold">{selectedTab}</h2>
                    <p className="text-xs text-gray-500">{new Date().toLocaleString()}</p>
                </header>

                <section className="flex-1">{renderComponent()}</section>
            </main>
        </div>
    )
}
