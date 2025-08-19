import React, { useState } from 'react'
import RegisterModal from '../components/RegisterModal.jsx'
import { Link } from 'react-router-dom'

// High‑converting, gamified landing page for a bootstrapped AI resume + cover letter tool
// - Clear benefit‑driven copy
// - Gamification (XP, levels, streaks) as motivation + differentiation
// - No testimonials yet → lean on transparency, privacy, and early‑access social proof
// - Multiple CTAs wired to RegisterModal

export default function LandingPage() {
    const [isRegisterOpen, setIsRegisterOpen] = useState(false)

    const openRegister = (e) => {
        e?.preventDefault?.()
        setIsRegisterOpen(true)
    }

    return (
        <>
            <RegisterModal isOpen={isRegisterOpen} onClose={() => setIsRegisterOpen(false)} />
            {/* Hero */}
            <section className="relative pt-24 pb-16 bg-gradient-to-r from-indigo-700 to-cyan-400 text-white">
                <div className="absolute inset-0 opacity-10 pointer-events-none" aria-hidden="true">
                    <div className="h-full w-full bg-[radial-gradient(circle_at_20%_10%,white,transparent_30%),radial-gradient(circle_at_80%_30%,white,transparent_30%)]" />
                </div>
                <div className="relative mx-auto max-w-6xl px-4 text-center">
                    <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
                        <span className="inline-block h-2 w-2 rounded-full bg-emerald-300" />
                        New: Launched last week — early access
                    </div>
                    <h1 className="mt-4 text-3xl sm:text-4xl md:text-5xl font-extrabold leading-tight">
                        Gamified AI Resume Optimizer & Cover Letters
                    </h1>
                    <p className="mt-4 text-lg sm:text-xl max-w-3xl mx-auto">
                        Beat ATS filters and stay motivated. Earn XP for tailoring resumes, keep a streak, unlock badges—
                        while our AI turns job descriptions into role‑specific, ATS‑friendly bullets and matching cover letters.
                    </p>
                    <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">

                        <Link
                            to="/demo"
                            className="rounded-xl bg-emerald-500 text-white font-semibold px-6 py-3 shadow hover:bg-emerald-600 transition"
                        >
                            Try Free Demo
                        </Link>
                        <button
                            onClick={openRegister}
                            className="rounded-xl bg-white text-indigo-700 font-semibold px-6 py-3 shadow hover:bg-gray-100"
                        >
                            Start free
                        </button>
                        <a
                            href="#how"
                            className="rounded-xl bg-white/10 text-white font-semibold px-6 py-3 ring-1 ring-white/30 hover:bg-white/15"
                        >
                            See how it works
                        </a>
                    </div>
                    <p className="mt-3 text-xs opacity-90">No credit card required • Cancel anytime • Your first download is free</p>

                    {/* Gamified teaser cards */}
                    <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl mx-auto">
                        {[{ t: 'Daily Streak', d: 'Build momentum with small wins' }, { t: 'XP & Levels', d: 'Level up as you tailor more roles' }, { t: 'Badges', d: 'Unlock milestones & share progress' }].map((x) => (
                            <div key={x.t} className="rounded-2xl bg-white/10 backdrop-blur border border-white/20 p-4 text-left">
                                <div className="text-sm font-semibold">{x.t}</div>
                                <div className="text-xs opacity-90">{x.d}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>


            {/* How it works */}
            <section id="how" className="py-12 border-t border-gray-100 bg-gray-50">
                <div className="mx-auto max-w-6xl px-4">
                    <h2 className="text-2xl sm:text-3xl font-bold text-center">How it works</h2>
                    <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                        {[
                            { step: '1', title: 'Paste the job', text: 'Drop in the job description or URL. We extract skills, keywords, and responsibilities.' },
                            { step: '2', title: 'Add your experience', text: 'Paste your achievements. We rewrite bullets with metrics and match the role.' },
                            { step: '3', title: 'Get resume + cover letter', text: 'Fine‑tune, keep your streak, earn XP—then export PDF/DOCX and apply.' },
                        ].map((s) => (
                            <div key={s.step} className="relative rounded-2xl bg-white border border-gray-200 p-6">
                                <div className="absolute -top-3 left-6 h-7 w-7 rounded-full bg-gray-900 text-white grid place-items-center text-xs font-bold">{s.step}</div>
                                <h3 className="mt-2 font-semibold">{s.title}</h3>
                                <p className="mt-2 text-sm text-gray-600">{s.text}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Product Mock — shows the loop */}
            <section className="py-12 bg-white">
                <div className="mx-auto max-w-6xl px-4 grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                    <div className="order-2 lg:order-1">
                        <h2 className="text-2xl sm:text-3xl font-bold">Tailor in minutes, not hours</h2>
                        <p className="mt-3 text-gray-600">
                            Paste a job, add your experience, and get quantified, role‑specific bullets and a matching cover letter.
                            Our suggestions are ATS‑friendly and easy to edit. Export to PDF or DOCX when you’re happy.
                        </p>
                        <ul className="mt-6 space-y-3 text-sm text-gray-700">
                            {[
                                'Keyword highlighting & gap detection',
                                'Impact‑first bullet rewrites with metrics',
                                'Cover letter drafted to mirror your tailored resume',
                                'Versioning for different roles (save & switch fast)',
                                'Privacy‑first: your documents are yours — delete anytime',
                            ].map((li) => (
                                <li key={li} className="flex items-start gap-3">
                                    <span className="mt-1 inline-block h-2 w-2 rounded-full bg-emerald-500" />
                                    <span>{li}</span>
                                </li>
                            ))}
                        </ul>
                        <div className="mt-6 flex gap-3">
                            <button onClick={openRegister} className="rounded-xl bg-gray-900 text-white font-semibold px-5 py-3 hover:bg-black">Generate my tailored resume</button>
                            <a href="#pricing" className="rounded-xl border border-gray-300 px-5 py-3 font-semibold">See pricing</a>
                        </div>
                        <p className="mt-3 text-xs text-gray-500">* Results vary. AI suggestions don’t guarantee interviews or employment.</p>
                    </div>

                    {/* Mock UI card */}
                    <div className="order-1 lg:order-2">
                        <div className="rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                            <div className="border-b border-gray-100 px-4 py-2 text-xs text-gray-500">AiElevateCV • Builder</div>
                            <div className="grid grid-cols-1 md:grid-cols-2">
                                <div className="p-4 space-y-3">
                                    <label className="text-xs font-medium text-gray-700">Job description</label>
                                    <textarea className="w-full h-32 rounded-lg border border-gray-300 p-3 text-sm" placeholder="Paste the role description…" />
                                    <label className="text-xs font-medium text-gray-700">Your experience</label>
                                    <textarea className="w-full h-24 rounded-lg border border-gray-300 p-3 text-sm" placeholder="Paste key achievements…" />
                                    <button className="w-full rounded-lg bg-gray-900 py-2.5 text-sm font-semibold text-white">Tailor resume</button>
                                </div>
                                <div className="border-t md:border-t-0 md:border-l border-gray-100 p-4">
                                    <div className="text-xs text-gray-500 mb-2">Suggested bullets</div>
                                    <div className="space-y-2 text-sm">
                                        {[
                                            'Reduced processing time by 35% by automating data flows using Python.',
                                            'Led cross‑functional team of 6 to deliver project 3 weeks early.',
                                            'Improved NPS from 42 → 62 by redesigning onboarding.',
                                        ].map((b, i) => (
                                            <div key={i} className="rounded-lg border border-gray-200 p-3">{b}</div>
                                        ))}
                                    </div>
                                    <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                                        <div className="rounded-lg border border-gray-200 p-3">
                                            <div className="font-semibold">XP</div>
                                            <div>+40</div>
                                        </div>
                                        <div className="rounded-lg border border-gray-200 p-3">
                                            <div className="font-semibold">Streak</div>
                                            <div>3 days</div>
                                        </div>
                                        <div className="rounded-lg border border-gray-200 p-3">
                                            <div className="font-semibold">Level</div>
                                            <div>2</div>
                                        </div>
                                    </div>
                                    <div className="mt-4 flex gap-2">
                                        <button className="flex-1 rounded-lg border border-gray-300 py-2 text-sm font-semibold">Export PDF</button>
                                        <button className="flex-1 rounded-lg border border-gray-300 py-2 text-sm font-semibold">Export DOCX</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>


            {/* Benefits / Features */}
            <section id="features" className="py-12 bg-white">
                <div className="mx-auto max-w-6xl px-4">
                    <h2 className="text-2xl sm:text-3xl font-bold text-center">Why jobseekers choose AiElevateCV</h2>
                    <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                        {[
                            { t: 'ATS‑friendly by design', d: 'Clean structure and relevant keywords so your resume parses correctly.' },
                            { t: 'Role‑specific bullets', d: 'Map your impact to the job requirements in clear, quantified language.' },
                            { t: 'Matching cover letters', d: 'One click to generate a cover letter aligned to your tailored resume.' },
                            { t: 'Version control', d: 'Save versions for different roles and switch fast.' },
                            { t: 'Privacy‑first', d: 'Your documents stay private to your account. Delete any time.' },
                            { t: 'Bootstrapped & focused', d: 'We ship features you ask for—no bloat, no distractions.' },
                        ].map((f) => (
                            <div key={f.t} className="rounded-2xl border border-gray-200 p-6">
                                <h3 className="font-semibold">{f.t}</h3>
                                <p className="mt-2 text-sm text-gray-600">{f.d}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Early‑access social proof (no testimonials yet) */}
            <section className="py-12 border-t border-gray-100 bg-gray-50">
                <div className="mx-auto max-w-6xl px-4 text-center">
                    <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold border border-gray-200">
                        Early access · Bootstrapped · Listening to users
                    </div>
                    <p className="mt-4 text-gray-700 max-w-2xl mx-auto text-sm">
                        We launched last week and are iterating fast. No testimonials yet—just a clear goal: help you land interviews sooner with less effort.
                        Join early, share feedback, and help shape the roadmap.
                    </p>
                    <div className="mt-6">
                        <button onClick={openRegister} className="rounded-xl bg-gray-900 text-white font-semibold px-6 py-3 hover:bg-black">Get early access</button>
                    </div>
                </div>
            </section>

            {/* Pricing */}
            <section id="pricing" className="py-12 bg-white">
                <div className="mx-auto max-w-6xl px-4">
                    <h2 className="text-2xl sm:text-3xl font-bold text-center">Simple pricing</h2>
                    <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                        {[
                            { name: 'Free', price: '£0', desc: ['3 Optimizations', 'Basic PDF export', 'Top 5 Keywords, Optimization Score up to 75%'] },
                            { name: 'Pro', price: '£5.99 / month', desc: ['50 Optimizations', 'DOCX & PDF exports', 'Top 10 Keywords', 'Version control', 'Optimization Score 90%+'], highlighted: true },
                        ].map((p) => (
                            <div key={p.name} className={`rounded-2xl border ${p.highlighted ? 'border-gray-900' : 'border-gray-200'} p-6`}>
                                <div className="flex items-baseline justify-between">
                                    <h3 className="text-lg font-semibold">{p.name}</h3>
                                    <div className="text-xl font-extrabold">{p.price}</div>
                                </div>
                                <ul className="mt-3 space-y-2 text-sm text-gray-700">
                                    {p.desc.map((d) => (<li key={d} className="flex items-start gap-3"><span className="mt-1 h-2 w-2 rounded-full bg-emerald-500" />{d}</li>))}
                                </ul>
                                <button onClick={openRegister} className={`mt-6 w-full rounded-xl px-4 py-2 text-sm font-semibold ${p.highlighted ? 'bg-gray-900 text-white hover:bg-black' : 'border border-gray-300'}`}>
                                    {p.highlighted ? 'Get Pro' : 'Choose plan'}
                                </button>
                            </div>
                        ))}
                    </div>
                    <p className="mt-4 text-center text-xs text-gray-500">No credit card required for Free. Cancel anytime.</p>
                </div>
            </section>

            {/* FAQ */}
            <section id="faq" className="py-12 border-t border-gray-100 bg-gray-50">
                <div className="mx-auto max-w-4xl px-4">
                    <h2 className="text-2xl sm:text-3xl font-bold text-center">FAQ</h2>
                    <div className="mt-8 divide-y divide-gray-200">
                        {[
                            { q: 'Will this pass ATS?', a: 'We keep formatting clean and include role‑specific keywords so your resume parses correctly.' },
                            { q: 'Does it work for non‑tech roles?', a: 'Yes—our prompts and templates cover a wide range of industries (healthcare, finance, operations, and more).' },
                            { q: 'Is my data private?', a: 'Yes. Your documents are private to your account and you can delete them any time.' },
                            { q: 'Can I export to Word?', a: 'Yes—export to PDF and DOCX with one click.' },
                            { q: 'What about testimonials?', a: 'We launched last week and are collecting feedback now. Join early to influence the roadmap!' },
                        ].map((f) => (
                            <details key={f.q} className="group py-4">
                                <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold">
                                    {f.q}
                                    <span className="transition group-open:rotate-45">+</span>
                                </summary>
                                <p className="mt-2 text-sm text-gray-600">{f.a}</p>
                            </details>
                        ))}
                    </div>
                </div>
            </section>

            {/* Final CTA */}
            <section className="py-16 bg-white">
                <div className="mx-auto max-w-6xl px-4 text-center">
                    <h2 className="text-3xl font-extrabold">Ready to level up your job search?</h2>
                    <p className="mt-3 text-gray-600">Keep your streak, earn XP, unlock badges—and send a tailored resume with matching cover letter today.</p>
                    <button onClick={openRegister} className="mt-6 inline-flex items-center rounded-xl bg-gray-900 px-6 py-3 text-base font-semibold text-white hover:bg-black">Start free</button>
                    <p className="mt-3 text-xs text-gray-500">No credit card required</p>
                </div>
            </section>

        </>
    )
}
