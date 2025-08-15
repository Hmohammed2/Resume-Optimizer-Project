import { useState, useEffect, useRef } from 'react'
import { useAlert } from '../contexts/AlertContext'
import { DownloadCloud, FileArchive, FileText, UploadCloud, Wand2 } from 'lucide-react'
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
    const [rightTab, setRightTab] = useState('builder') // 'builder' | 'output'
    const [leftTab, setLeftTab] = useState('New') // 'New' | 'Existing'
    const [flashOutput, setFlashOutput] = useState(false);

    useEffect(() => {
        if (output) {
            setFlashOutput(true); // start flashing when new output is available
        }
    }, [output]);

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

    // 1) Upload .docx and parse into text
    const handleFileUpload = async (e) => {
        setError(null);
        const file = e.target.files[0];
        if (!file) return;

        // Check file type
        if (file.type !== "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
            showAlert("Invalid file type. Please upload a .docx file.", "error");
            setError("Invalid file type. Please upload a .docx file.");
            return;
        }

        // Check file size (example: 5MB limit)
        if (file.size > 5 * 1024 * 1024) {
            showAlert("File too large. Please upload a file smaller than 5MB.", "error");
            setError("File too large. Please upload a file smaller than 5MB.");
            return;
        }

        const form = new FormData();
        form.append("resume", file);

        try {
            setLoading(true);
            const res = await fetch(`${BACKEND}/api/resume/import`, {
                credentials: "include",
                method: "POST",
                body: form,
            });
            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.error || "Upload failed");
            }
            const { text } = await res.json();

            // Basic sanity check (too short to be a resume)
            if (text.length < 100) {
                throw new Error("The uploaded file doesn't seem to contain a valid resume.");
            }

            setResume(text);
            g.awardXp(10, "Imported resume");
        } catch (err) {
            console.error(err);
            showAlert(`${err.message}`, "error")
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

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
        <div className="py-8 bg-white">
            <div className="mx-auto max-w-8xl px-4 grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                {/* Left column: marketing copy + inputs (closely mirrors landing mock) */}
                <div className="lg:order-1">
                    <h2 className="text-2xl sm:text-3xl font-bold">Tailor in minutes, not hours</h2>
                    <p className="mt-3 text-gray-600">
                        Paste a job, add your experience, and get quantified, role‑specific bullets and a matching cover letter.
                        Our suggestions are ATS‑friendly and easy to edit. Export to PDF or DOCX when you’re happy.
                    </p>
                    <div className="inline-flex items-center gap-1 bg-gray-50 border border-gray-200 rounded-lg p-1 mt-3">
                        <button
                            onClick={() => setLeftTab('New')}
                            className={`flex items-center gap-2 px-3 py-1.5 text-xs rounded-md transition
            ${leftTab === 'New'
                                    ? 'bg-gray-900 text-white'
                                    : 'bg-white text-gray-700 hover:bg-gray-100'}`}
                        >
                            <UploadCloud size={14} />
                            <span className="hidden sm:inline">Upload New</span>
                        </button>
                        <button
                            onClick={() => setLeftTab('Existing')}
                            className={`flex items-center gap-2 px-3 py-1.5 text-xs rounded-md transition
            ${leftTab === 'Existing'
                                    ? 'bg-gray-900 text-white'
                                    : 'bg-white text-gray-700 hover:bg-gray-100'}`}
                        >
                            <FileText size={14} />
                            <span className="hidden sm:inline">Use an Existing Template</span>
                        </button>
                    </div>

                    {leftTab === 'New' ? (
                        <>
                            {/* Alerts */}
                            {error && (
                                <div className="mt-4 p-3 bg-red-100 text-red-800 rounded">
                                    ⚠️ {error.message || error}
                                </div>
                            )}

                            {/* Inputs */}
                            <div className="mt-6 grid grid-cols-1 gap-4">
                                {/* Job description */}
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

                                {/* Resume */}
                                <div>
                                    <label className="text-xs font-medium text-gray-700">Your Resume</label>
                                    <textarea
                                        value={resume}
                                        onChange={(e) => setResume(e.target.value)}
                                        className="w-full h-36 rounded-lg border border-gray-300 p-3 text-sm"
                                        placeholder="Paste key achievements…"
                                    />
                                    <p className="text-xs text-gray-400 mt-1">{resume.length}/4000 characters</p>
                                </div>

                                {/* Buttons */}
                                <div className="flex items-center gap-3">
                                    {/* Import Resume */}
                                    <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-gray-900 hover:bg-black rounded-lg text-white">
                                        <FileText size={14} /> Import Resume (DOCX)
                                        <input type="file" accept=".docx" onChange={handleFileUpload} className="hidden" />
                                    </label>

                                    {/* Analyze Job Description */}
                                    {!analysis && !output && (
                                        <button
                                            onClick={handleExtractKeywords}
                                            disabled={loading}
                                            className="rounded-lg bg-emerald-600 text-white text-sm font-semibold px-4 py-2 
                 hover:bg-emerald-700 disabled:opacity-50 transition"
                                        >
                                            {loading ? 'Analyzing…' : 'Analyze Job Description'}
                                        </button>
                                    )}

                                    {/* Tailor Resume (only appears after analysis) */}
                                    {analysis && (
                                        <button
                                            onClick={orchestrateTailor}
                                            disabled={loading || !resume || !jobDescription}
                                            className={`rounded-lg text-white text-sm font-semibold px-4 py-2 
                  ${loading ? 'bg-gray-600 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'} 
                  ${!loading ? 'animate-pulse' : ''}`}
                                        >
                                            {loading ? (
                                                <span className="inline-flex items-center gap-2"><Spinner /> Working…</span>
                                            ) : (
                                                'Tailor Resume'
                                            )}
                                        </button>
                                    )}
                                </div>

                                {/* Guidance */}
                                <p className="text-xs text-gray-500 mt-1">
                                    * For best results, keep resume under <strong>4000</strong> chars and the job description under <strong>2500</strong> chars.
                                </p>
                            </div>
                        </>
                    ) : (
                        <p className='py-4'>Feature coming soon....</p>
                    )}
                </div>

                {/* Right column: tabs -> Builder OR Output */}
                <div className="lg:order-2">
                    <div className="rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                        {/* Header + Tabs */}
                        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-2">
                            <div className="text-xs text-gray-500">
                                AiElevateCV • {rightTab === 'builder' ? 'Builder' : 'Output'}
                            </div>

                            <div className="inline-flex items-center gap-1 bg-gray-50 border border-gray-200 rounded-lg p-1">
                                <button
                                    onClick={() => setRightTab('builder')}
                                    className={`flex items-center gap-2 px-3 py-1.5 text-xs rounded-md transition
            ${rightTab === 'builder'
                                            ? 'bg-gray-900 text-white'
                                            : 'bg-white text-gray-700 hover:bg-gray-100'}`}
                                >
                                    <Wand2 size={14} />
                                    <span className="hidden sm:inline">Builder</span>
                                </button>
                                <button
                                    onClick={() => {
                                        if (output) {
                                            setRightTab('output');
                                            setFlashOutput(false); // stop flashing once user views Output
                                        }
                                    }}
                                    disabled={!output}
                                    className={`flex items-center gap-2 px-3 py-1.5 text-xs rounded-md transition
    ${rightTab === 'output'
                                            ? 'bg-gray-900 text-white'
                                            : 'bg-white text-gray-700 hover:bg-gray-100'}
    ${!output ? 'opacity-50 cursor-not-allowed' : ''}
    ${flashOutput && rightTab !== 'output' ? 'animate-pulse ring-2 ring-blue-400' : ''}
  `}
                                    title={!output ? 'Generate output first' : 'View generated documents'}
                                >
                                    <FileText size={14} />
                                    <span className="hidden sm:inline">Output</span>
                                </button>

                            </div>
                        </div>

                        {/* Tab content */}
                        {rightTab === 'builder' ? (
                            // === BUILDER (your original card) ===
                            <div className="grid grid-cols-1 md:grid-cols-2">
                                {/* Left side of card — suggested bullets */}
                                <div className="p-4 bg-white border border-gray-100 rounded-2xl shadow-sm flex flex-col">
                                    {/* Sticky header */}
                                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2 sticky top-0 bg-white z-10 py-1">
                                        Suggested Bullets
                                    </div>

                                    {/* Scrollable content */}
                                    <div className="space-y-2 text-sm overflow-auto max-h-64 pr-1">
                                        {output?.Experience?.length ? (
                                            output.Experience.flatMap(exp => exp.bullets).map((b, i) => (
                                                <div
                                                    key={i}
                                                    className="p-3 rounded-lg border border-gray-200 hover:shadow-sm transition-shadow"
                                                >
                                                    {highlightNewKeywords(b, analysis?.newlyAddedKeywords)}
                                                </div>
                                            ))
                                        ) : suggestions ? (
                                            String(suggestions)
                                                .split(/\n+/)
                                                .filter(Boolean)
                                                .map((s, i) => (
                                                    <div
                                                        key={i}
                                                        className="p-3 rounded-lg border border-gray-200 hover:shadow-sm transition-shadow"
                                                    >
                                                        {s}
                                                    </div>
                                                ))
                                        ) : analysis?.topKeywords?.length ? (
                                            analysis.topKeywords.map((k, i) => (
                                                <div
                                                    key={i}
                                                    className="p-3 rounded-lg border border-gray-200 hover:shadow-sm transition-shadow"
                                                >
                                                    Include “{k}” with measurable impact.
                                                </div>
                                            ))
                                        ) : (
                                            <div className="text-gray-400 italic">No suggestions yet. Analyze a job description to get started.</div>
                                        )}
                                    </div>

                                    {/* Export buttons */}
                                    <div className="mt-6 rounded-xl border border-gray-200 bg-gray-50 p-4 shadow-sm">
                                        <h3 className="text-sm font-medium text-gray-700 mb-3">Download</h3>

                                        <div className="grid grid-cols-2 gap-3">
                                            <button
                                                className="flex items-center justify-center gap-2 py-2.5 text-sm font-medium 
                 rounded-lg bg-amber-500 hover:bg-amber-600 text-white shadow-sm
                 disabled:opacity-50 transition"
                                                onClick={downloadResumePDF}
                                                disabled={!output}
                                            >
                                                Resume (PDF)
                                            </button>

                                            <button
                                                className="flex items-center justify-center gap-2 py-2.5 text-sm font-medium 
                 rounded-lg bg-blue-500 hover:bg-blue-600 text-white shadow-sm
                 disabled:opacity-50 transition"
                                                onClick={downloadCoverPDF}
                                                disabled={!output}
                                            >
                                                Cover Letter (PDF)
                                            </button>
                                        </div>

                                        <button
                                            className="mt-3 w-full flex items-center justify-center gap-2 py-3 text-sm font-medium 
               rounded-lg bg-green-600 hover:bg-green-700 text-white shadow-md
               disabled:opacity-50 transition"
                                            onClick={downloadDOCX}
                                            disabled={!output}
                                        >
                                            Resume + Cover Letter (DOCX)
                                        </button>
                                    </div>

                                </div>

                                {/* Right side of card — XP, streak, level, keyword chips */}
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
                                                    <div
                                                        className="bg-blue-600 h-2 rounded-full"
                                                        style={{ width: `${analysis.matchScore}%` }}
                                                    />
                                                </div>
                                            </div>
                                            <div className="text-sm">
                                                <div className="flex items-center justify-between">
                                                    <span>Keyword Presence</span>
                                                    <span className="font-semibold">{analysis.keywordPresenceScore}%</span>
                                                </div>
                                                <div className="w-full bg-gray-200 rounded-full h-2">
                                                    <div
                                                        className="bg-emerald-500 h-2 rounded-full"
                                                        style={{ width: `${analysis.keywordPresenceScore}%` }}
                                                    />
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
                                                    <span
                                                        key={k}
                                                        className={`px-2 py-1 rounded-full text-xs ${analysis.keywordsFound?.includes(k)
                                                            ? 'bg-green-100 text-green-800'
                                                            : 'bg-red-100 text-red-800'
                                                            }`}
                                                    >
                                                        {k} {analysis.keywordsFound?.includes(k) ? '✓' : '✗'}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    ) : null}
                                </div>
                            </div>
                        ) : (
                            // === OUTPUT (moved here from below) ===
                            <div className="p-4 sm:p-6">
                                <button
                                    className="w-full mb-3 py-3 text-sm sm:text-base font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow transition"
                                    disabled
                                // onClick={handleAddToTracker} // Your function to handle adding to tracker
                                >
                                    Add to Application Tracker
                                </button>
                                <button
                                    className="w-full mb-6 py-3 text-sm sm:text-base font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg shadow transition"
                                    disabled
                                // onClick={handleAddToTracker} // Your function to handle adding to tracker
                                >
                                    Save Optimized Resume
                                </button>
                                {output ? (
                                    <div className="space-y-8">
                                        <div className="bg-white p-4 sm:p-6 rounded-lg shadow-sm text-sm sm:text-base">
                                            <h1 className="text-xl sm:text-2xl font-bold">{output.Contact?.Name}</h1>
                                            <p className="mt-2 flex flex-col sm:flex-row sm:space-x-4 text-sm sm:text-base">
                                                {output.Contact?.Email && (
                                                    <a href={`mailto:${output.Contact.Email}`} className="text-blue-600 hover:underline">
                                                        {output.Contact.Email}
                                                    </a>
                                                )}
                                                {output.Contact?.Phone && <span>{output.Contact.Phone}</span>}
                                            </p>
                                            {output.Contact?.Links?.length > 0 && (
                                                <div className="mt-2 overflow-x-auto">
                                                    <div className="flex space-x-2">
                                                        {output.Contact.Links.map((link, index) => (
                                                            <a
                                                                key={index}
                                                                href={link}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="inline-block max-w-full break-words text-blue-600 hover:underline bg-gray-100 px-2 py-1 rounded text-xs sm:text-sm"
                                                            >
                                                                {link}
                                                            </a>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                            <p className="mt-4">
                                                {highlightNewKeywords(output.ProfessionalSummary, analysis?.newlyAddedKeywords)}
                                            </p>
                                        </div>

                                        <section>
                                            <h2 className="text-xl font-bold mb-2">Experience</h2>
                                            {output.Experience.map((exp, i) => (
                                                <div key={i} className="mb-4">
                                                    <p className="font-semibold">
                                                        {exp.title} @ {exp.company}{' '}
                                                        <span className="text-gray-500">({exp.dates})</span>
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
                                                    <strong>{edu.degree}</strong>, {edu.institution}{' '}
                                                    <span className="text-gray-500">({edu.dates})</span>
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
                                                    {output.Certifications.length
                                                        ? output.Certifications.map((c, i) => <li key={i}>{c}</li>)
                                                        : <li>None</li>}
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

                                        <p className="text-xs text-gray-500 mt-2">
                                            *No guarantees of employment or interview outcomes. Resume optimization is provided for informational purposes only.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="p-6 text-sm text-gray-500">Generate output in the Builder tab to view it here.</div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

            </div>
        </div >
    )
}
