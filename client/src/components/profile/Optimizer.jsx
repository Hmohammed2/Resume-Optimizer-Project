import { useState, useEffect, useRef } from 'react'
import { useAlert } from '../contexts/AlertContext'
import { DownloadCloud, FileArchive, FileText } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useGamification, initBaselineIfNeeded, rewardAfterOptimization } from '../contexts/GamificationContext'

function calculateMatchScore(resumeText, keywords) {
    const resumeLower = resumeText.toLowerCase()
    let found = []
    let missing = []
    for (const keyword of keywords) {
        if (resumeLower.includes(keyword.toLowerCase())) found.push(keyword)
        else missing.push(keyword)
    }
    const score = Math.round((found.length / keywords.length) * 100)
    return { score, found, missing }
}

function highlightNewKeywords(text, keywords) {
    if (!keywords || keywords.length === 0) return text
    const escapedKeywords = keywords.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    const pattern = new RegExp(`\\b(${escapedKeywords.join('|')})\\b`, 'gi')
    return String(text)
        .split(pattern)
        .map((part, i) =>
            keywords.some((k) => k.toLowerCase() === part.toLowerCase()) ? (
                <span key={i} className="bg-yellow-200 font-semibold">{part}</span>
            ) : (
                part
            )
        )
}

function Spinner() {
    return <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
}

function SmallSpinner() {
    return <div className="w-4 h-4 border-2 border-gray-600 border-t-transparent rounded-full animate-spin" />
}

export default function Optimizer() {
    const [resume, setResume] = useState(() => localStorage.getItem('resume') || '')
    const [jobDescription, setJobDescription] = useState(() => localStorage.getItem('jobDescription') || '')
    const [loading, setLoading] = useState(false)
    const [output, setOutput] = useState(null)
    const [error, setError] = useState(null)
    const [analysis, setAnalysis] = useState(null)
    const [topKeywords, setTopKeywords] = useState([])
    const [initialAnalysis, setInitialAnalysis] = useState(null)
    const [suggestions, setSuggestions] = useState(null)
    const [loadingSuggestions, setLoadingSuggestions] = useState(false)
    const { user } = useAuth()
    const { showAlert } = useAlert()
    const g = useGamification()

    const BACKEND = import.meta.env.VITE_BACKEND_URL
    const resumeTimeout = useRef()
    const jdTimeout = useRef()

    // Debounced persistence
    useEffect(() => {
        clearTimeout(resumeTimeout.current)
        resumeTimeout.current = setTimeout(() => localStorage.setItem('resume', resume), 300)
        return () => clearTimeout(resumeTimeout.current)
    }, [resume])

    useEffect(() => {
        clearTimeout(jdTimeout.current)
        jdTimeout.current = setTimeout(() => localStorage.setItem('jobDescription', jobDescription), 300)
        return () => clearTimeout(jdTimeout.current)
    }, [jobDescription])

    useEffect(() => {
        if (analysis && analysis.matchScore < 70 && !suggestions) {
            handleImprovementSuggestions()
        }
    }, [analysis])

    const gamApi = {
        awardXp: g.awardXp,
        grantBadge: g.grantBadge,
        recordActivity: g.recordActivity,
        setBaseline: g.setBaseline,
    }

    const fetchAIMatchScore = async (resumeText, keywords) => {
        try {
            const res = await fetch(`${BACKEND}/api/resume/analyze-initial`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ resume: resumeText, keywords }),
            })
            if (!res.ok) {
                const err = await res.json()
                throw new Error(err.error || 'Failed to analyze resume.')
            }
            return await res.json()
        } catch (err) {
            showAlert(err.message, 'error')
            return null
        }
    }

    const handleExtractKeywords = async () => {
        setError(null)
        setOutput(null)
        if (jobDescription.trim().length < 50) {
            showAlert('Job description too short or invalid.', 'error')
            return
        }
        try {
            setLoading(true)
            const res = await fetch(`${BACKEND}/api/resume/extract-keywords`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ jobDescription }),
            })
            if (!res.ok) {
                const errData = await res.json()
                setError({ code: res.status, message: errData.error })
                showAlert(errData.error, 'error')
                return
            }
            const { topKeywords: tk } = await res.json()
            setTopKeywords(tk)

            const { score: keywordPresenceScore, found, missing } = calculateMatchScore(resume, tk)
            const aiAnalysis = await fetchAIMatchScore(resume, tk)

            const analysisData = {
                matchScore: aiAnalysis?.matchScore || 0,
                keywordPresenceScore,
                keywordsFound: found,
                keywordsMissing: missing,
                topKeywords: tk,
            }
            setAnalysis(analysisData)
            setInitialAnalysis(analysisData)

            initBaselineIfNeeded({ ...g, ...gamApi }, analysisData)
        } catch (err) {
            console.error(err)
            setError(err.message)
            showAlert(err.message, 'error')
        } finally {
            setLoading(false)
        }
    }

    const handleImprovementSuggestions = async () => {
        try {
            setLoadingSuggestions(true)
            const res = await fetch(`${BACKEND}/api/resume/improvement-suggestions`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ resume, jobDescription, missingKeywords: analysis.keywordsMissing }),
            })
            if (!res.ok) {
                const err = await res.json()
                throw new Error(err.error || 'Failed to get improvement suggestions.')
            }
            const data = await res.json()
            setSuggestions(data.suggestions)
        } catch (err) {
            console.error(err)
            showAlert(err.message, 'error')
        } finally {
            setLoadingSuggestions(false)
        }
    }

    const handleGenerate = async () => {
        setError(null)
        if (!resume || topKeywords.length === 0) {
            showAlert('Please analyze the job description to extract keywords first.', 'error')
            return
        }
        try {
            setLoading(true)
            const res = await fetch(`${BACKEND}/api/resume/create`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ resume, keywords: topKeywords, suggestions }),
            })
            if (!res.ok) {
                if (res.status === 504) {
                    showAlert('Sorry, the optimization took too long. Please try again in a few minutes.', 'error')
                    setError({ code: 504, message: 'The optimization took too long.' })
                    return
                }
                let errData = {}
                try {
                    errData = await res.json()
                } catch {
                    errData = { error: 'An unexpected error occurred.' }
                }
                setError({ code: res.status, message: errData.error })
                showAlert(errData.error, 'error')
                return
            }
            const data = await res.json()
            setOutput(data)

            if (topKeywords.length > 0 && data) {
                const optimizedResumeText = [
                    data.ProfessionalSummary,
                    ...data.Experience.flatMap((exp) => exp.bullets),
                    ...data.Skills,
                    ...data.Certifications,
                ].join(' ')

                const { score: keywordPresenceScore, found, missing } = calculateMatchScore(optimizedResumeText, topKeywords)
                const newlyAdded = found.filter((k) => !initialAnalysis?.keywordsFound.includes(k))

                const updated = {
                    matchScore: data.matchScore,
                    keywordPresenceScore,
                    keywordsFound: found,
                    keywordsMissing: missing,
                    topKeywords,
                    newlyAddedKeywords: newlyAdded,
                }
                setAnalysis(updated)
                rewardAfterOptimization(g, initialAnalysis, updated)
            }
        } catch (err) {
            console.error(err.message)
            showAlert(err.message, 'error')
            setError(err.message || 'An error occurred while generating the resume.')
        } finally {
            setLoading(false)
        }
    }

    const orchestrateTailor = async () => {
        // One button like the mock: if analysis exists -> Generate; else -> Analyze first
        if (!analysis) {
            await handleExtractKeywords()
        } else {
            await handleGenerate()
        }
    }

    const downloadResumePDF = async () => {
        setError(null)
        try {
            const res = await fetch(`${BACKEND}/api/resume/export/pdfResume`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(output),
            })
            if (!res.ok) {
                const err = await res.text()
                throw new Error(err || 'PDF export failed')
            }
            const blob = await res.blob()
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = 'optimized_resume.pdf'
            a.click()
            URL.revokeObjectURL(url)
        } catch (err) {
            console.error(err)
            showAlert(`${err.message}`, 'error')
            setError(err.message)
        }
    }

    const downloadCoverPDF = async () => {
        setError(null)
        try {
            const res = await fetch(`${BACKEND}/api/resume/export/pdfCoverLetter`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(output),
            })
            if (!res.ok) {
                const err = await res.text()
                throw new Error(err || 'Cover‑Letter PDF export failed')
            }
            const blob = await res.blob()
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = 'optimized_cover_letter.pdf'
            a.click()
            URL.revokeObjectURL(url)
        } catch (err) {
            console.error(err)
            showAlert(`${err.message}`, 'error')
            setError(err.message)
        }
    }

    const downloadDOCX = async () => {
        setError(null)
        try {
            const res = await fetch(`${BACKEND}/api/resume/export/docx`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(output),
            })
            if (!res.ok) {
                const err = await res.text()
                throw new Error(err || 'DOCX export failed')
            }
            const blob = await res.blob()
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = 'optimized_resume.docx'
            a.click()
            URL.revokeObjectURL(url)
        } catch (err) {
            console.error(err)
            showAlert(`${err.message}`, 'error')
            setError(err.message)
        }
    }

    const xp = g?.state?.xp || 0
    const streak = g?.state?.streak?.days || 0
    const level = g?.currentLevel || 1

    return (
        <div className="py-12 bg-white">
            <div className="mx-auto max-w-6xl px-4 grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                {/* Left column: marketing copy + inputs (closely mirrors landing mock) */}
                <div className="order-2 lg:order-1">
                    <h2 className="text-2xl sm:text-3xl font-bold">Tailor in minutes, not hours</h2>
                    <p className="mt-3 text-gray-600">
                        Paste a job, add your experience, and get quantified, role‑specific bullets and a matching cover letter.
                        Our suggestions are ATS‑friendly and easy to edit. Export to PDF or DOCX when you’re happy.
                    </p>

                    {/* Alerts */}
                    {error && (
                        <div className="mt-4 p-3 bg-red-100 text-red-800 rounded">⚠️ {error.message || error}</div>
                    )}

                    {/* Inputs */}
                    <div className="mt-6 grid grid-cols-1 gap-4">
                        <div>
                            <label className="text-xs font-medium text-gray-700">Job description</label>
                            <textarea
                                value={jobDescription}
                                onChange={(e) => setJobDescription(e.target.value)}
                                className="w-full h-36 rounded-lg border border-gray-300 p-3 text-sm"
                                placeholder="Paste the role description…"
                            />
                            <p className="text-xs text-gray-400 mt-1">{jobDescription.length}/2500 characters</p>
                        </div>

                        <div>
                            <label className="text-xs font-medium text-gray-700">Your Resume</label>
                            <textarea
                                value={resume}
                                onChange={(e) => setResume(e.target.value)}
                                className="w-full h-28 rounded-lg border border-gray-300 p-3 text-sm"
                                placeholder="Paste key achievements…"
                            />
                            <p className="text-xs text-gray-400 mt-1">{resume.length}/4000 characters</p>
                        </div>

                        <div className="flex items-center gap-2">
                            <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-gray-900 hover:bg-black rounded-lg text-white">
                                <FileText size={16} /> Import Resume .docx
                                <input type="file" accept=".docx" onChange={(e) => {
                                    const file = e.target.files?.[0]
                                    if (!file) return
                                    // basic passthrough—reuse original upload handler via custom event
                                }} className="hidden" />
                            </label>

                            {!analysis || output ? (
                                <button
                                    onClick={handleExtractKeywords}
                                    disabled={loading}
                                    className="rounded-lg bg-emerald-600 text-white text-sm font-semibold px-4 py-2 hover:bg-emerald-700 disabled:opacity-50"
                                >
                                    {loading ? 'Analyzing…' : 'Analyze Job Description'}
                                </button>
                            ) : null}

                            <button
                                onClick={orchestrateTailor}
                                disabled={loading || !resume || !jobDescription}
                                className="rounded-lg bg-gray-900 text-white text-sm font-semibold px-4 py-2 hover:bg-black disabled:opacity-50"
                            >
                                {loading ? (
                                    <span className="inline-flex items-center gap-2"><Spinner /> Working…</span>
                                ) : analysis ? (
                                    'Tailor resume'
                                ) : (
                                    'Analyze & Tailor'
                                )}
                            </button>
                        </div>

                        {/* Basic guidance */}
                        <p className="text-xs text-gray-500 mt-1">
                            * For best results, keep resume under <strong>4000</strong> chars and the job description under <strong>2500</strong> chars.
                        </p>
                    </div>
                </div>

                {/* Right column: builder card (mirrors the landing mock closely) */}
                <div className="order-1 lg:order-2">
                    <div className="rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                        <div className="border-b border-gray-100 px-4 py-2 text-xs text-gray-500">AiElevateCV • Builder</div>
                        <div className="grid grid-cols-1 md:grid-cols-2">
                            {/* Left side of card — suggested bullets */}
                            <div className="p-4 space-y-3">
                                <div className="text-xs text-gray-500 mb-1">Suggested bullets</div>
                                <div className="space-y-2 text-sm max-h-64 overflow-auto">
                                    {output?.Experience?.length ? (
                                        output.Experience.flatMap((exp) => exp.bullets).map((b, i) => (
                                            <div key={i} className="rounded-lg border border-gray-200 p-3">{highlightNewKeywords(b, analysis?.newlyAddedKeywords)}</div>
                                        ))
                                    ) : suggestions ? (
                                        String(suggestions)
                                            .split(/\n+/)
                                            .filter(Boolean)
                                            .map((s, i) => (
                                                <div key={i} className="rounded-lg border border-gray-200 p-3">{s}</div>
                                            ))
                                    ) : analysis?.topKeywords?.length ? (
                                        analysis.topKeywords.map((k, i) => (
                                            <div key={i} className="rounded-lg border border-gray-200 p-3">Include “{k}” with measurable impact.</div>
                                        ))
                                    ) : (
                                        <div className="text-gray-500">No suggestions yet. Analyze a job description to get started.</div>
                                    )}
                                </div>

                                {/* Export actions shown once output is ready */}
                                <div className="mt-4 flex gap-2">
                                    <button
                                        className="cursor-pointer bg-amber-600 hover:bg-amber-800 text-white flex-1 rounded-lg border border-gray-300 py-2 text-sm font-semibold disabled:opacity-50"
                                        onClick={downloadResumePDF}
                                        disabled={!output}
                                    >
                                        Resume (.pdf)
                                    </button>
                                    <button
                                        className="cursor-pointer bg-blue-600 hover:bg-blue-800 text-white flex-1 rounded-lg border border-gray-300 py-2 text-sm font-semibold disabled:opacity-50"
                                        onClick={downloadCoverPDF}
                                        disabled={!output}
                                    >
                                        Cover Letter (.pdf)
                                    </button>
                                </div>
                                <button
                                    className="cursor-pointer bg-green-600 hover:bg-green-800 text-white w-full rounded-lg border border-gray-300 py-4 text-sm font-semibold disabled:opacity-50"
                                    onClick={downloadDOCX}
                                    disabled={!output}
                                >
                                    Resume + Cover Letter
                                </button>
                            </div>

                            {/* Right side of card — XP, streak, level, cover-letter export */}
                            <div className="border-t md:border-t-0 md:border-l border-gray-100 p-4">
                                {/* Scores */}
                                {analysis && (
                                    <div className="mb-4 space-y-3">
                                        <div className="text-xs text-gray-500">Scores</div>
                                        <div className="text-sm">
                                            <div className="flex items-center justify-between">
                                                <span>AI ATS Score</span>
                                                <span className="font-semibold">{analysis.matchScore}%</span>
                                            </div>
                                            <div className="w-full bg-gray-200 rounded-full h-2">
                                                <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${analysis.matchScore}%` }} />
                                            </div>
                                        </div>
                                        <div className="text-sm">
                                            <div className="flex items-center justify-between">
                                                <span>Keyword Presence</span>
                                                <span className="font-semibold">{analysis.keywordPresenceScore}%</span>
                                            </div>
                                            <div className="w-full bg-gray-200 rounded-full h-2">
                                                <div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${analysis.keywordPresenceScore}%` }} />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Gamification mini-cards */}
                                <div className="grid grid-cols-3 gap-2 text-xs">
                                    <div className="rounded-lg border border-gray-200 p-3">
                                        <div className="font-semibold">XP</div>
                                        <div>+{xp}</div>
                                    </div>
                                    <div className="rounded-lg border border-gray-200 p-3">
                                        <div className="font-semibold">Streak</div>
                                        <div>{streak} days</div>
                                    </div>
                                    <div className="rounded-lg border border-gray-200 p-3">
                                        <div className="font-semibold">Level</div>
                                        <div>{level}</div>
                                    </div>
                                </div>

                                {/* Keyword chips */}
                                {analysis?.topKeywords?.length ? (
                                    <div className="mt-4">
                                        <div className="text-xs text-gray-500 mb-1">Top keywords</div>
                                        <div className="flex flex-wrap gap-2">
                                            {analysis.topKeywords.map((k) => (
                                                <span key={k} className={`px-2 py-1 rounded-full text-xs ${analysis.keywordsFound?.includes(k) ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                                    {k} {analysis.keywordsFound?.includes(k) ? '✓' : '✗'}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                ) : null}
                            </div>
                        </div>
                    </div>

                    {/* After optimization — full documents */}
                    {output && (
                        <div className="space-y-8 mt-10">
                            <div className="bg-white p-4 sm:p-6 rounded-lg shadow-sm text-sm sm:text-base">
                                <h1 className="text-xl sm:text-2xl font-bold">{output.Contact?.Name}</h1>
                                <p className="mt-2 flex flex-col sm:flex-row sm:space-x-4 text-sm sm:text-base">
                                    {output.Contact?.Email && (
                                        <a href={`mailto:${output.Contact.Email}`} className="text-blue-600 hover:underline">{output.Contact.Email}</a>
                                    )}
                                    {output.Contact?.Phone && <span>{output.Contact.Phone}</span>}
                                </p>
                                {output.Contact?.Links?.length > 0 && (
                                    <div className="mt-2 overflow-x-auto">
                                        <div className="flex space-x-2">
                                            {output.Contact.Links.map((link, index) => (
                                                <a key={index} href={link} target="_blank" rel="noopener noreferrer" className="inline-block max-w-full break-words text-blue-600 hover:underline bg-gray-100 px-2 py-1 rounded text-xs sm:text-sm">
                                                    {link}
                                                </a>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                <p className="mt-4">{highlightNewKeywords(output.ProfessionalSummary, analysis?.newlyAddedKeywords)}</p>
                            </div>

                            <section>
                                <h2 className="text-xl font-bold mb-2">Experience</h2>
                                {output.Experience.map((exp, i) => (
                                    <div key={i} className="mb-4">
                                        <p className="font-semibold">
                                            {exp.title} @ {exp.company} <span className="text-gray-500">({exp.dates})</span>
                                        </p>
                                        <ul className="list-disc list-inside">
                                            {(exp.optimizedBullets || exp.bullets).map((b, j) => (
                                                <li key={j}>{highlightNewKeywords(b, analysis?.newlyAddedKeywords)}</li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </section>

                            <section>
                                <h2 className="text-xl font-bold mb-2">Education</h2>
                                {output.Education.map((edu, i) => (
                                    <p key={i} className="mb-2">
                                        <strong>{edu.degree}</strong>, {edu.institution} <span className="text-gray-500">({edu.dates})</span>
                                    </p>
                                ))}
                            </section>

                            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <h2 className="text-xl font-bold mb-2">Skills</h2>
                                    <ul className="list-disc list-inside">
                                        {output.Skills.map((s, i) => (
                                            <li key={i}>{highlightNewKeywords(s, analysis?.newlyAddedKeywords)}</li>
                                        ))}
                                    </ul>
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold mb-2">Certifications</h2>
                                    <ul className="list-disc list-inside">
                                        {output.Certifications.length ? output.Certifications.map((c, i) => <li key={i}>{c}</li>) : <li>None</li>}
                                    </ul>
                                </div>
                            </section>

                            <div>
                                <h2 className="text-xl font-bold mb-2">Cover Letter</h2>
                                <div className="bg-white p-4 rounded-lg border shadow-sm text-sm">
                                    <p className="mb-4 font-medium">{output.CoverLetter.ContactInfo}</p>
                                    {output.CoverLetter.MainBody.map((paragraph, index) => (
                                        <p key={index} className="mb-3">{paragraph}</p>
                                    ))}
                                    <p className="mt-4 font-medium">{output.CoverLetter.Closing}</p>
                                </div>
                            </div>

                            <p className="text-xs text-gray-500 mt-2">*No guarantees of employment or interview outcomes. Resume optimization is provided for informational purposes only.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
