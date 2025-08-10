// App.jsx
import { useState, useEffect, useRef } from "react";
import { useAlert } from "../components/contexts/AlertContext";
import { DownloadCloud, FileArchive, FileText } from "lucide-react";
import RegisterModal from "../components/RegisterModal";
import { useAuth } from "../components/contexts/AuthContext";
import { useGamification, initBaselineIfNeeded, rewardAfterOptimization } from "../components/contexts/GamificationContext";

function calculateMatchScore(resumeText, keywords) {
    const resumeLower = resumeText.toLowerCase();
    let found = [];
    let missing = [];

    for (const keyword of keywords) {
        if (resumeLower.includes(keyword.toLowerCase())) found.push(keyword);
        else missing.push(keyword);
    }

    const score = Math.round((found.length / keywords.length) * 100);
    return { score, found, missing };
}

function highlightNewKeywords(text, keywords) {
    if (!keywords || keywords.length === 0) return text;

    // Create a regex pattern for all keywords (escape special characters)
    const escapedKeywords = keywords.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const pattern = new RegExp(`\\b(${escapedKeywords.join('|')})\\b`, 'gi');

    return text.split(pattern).map((part, index) =>
        keywords.some(k => k.toLowerCase() === part.toLowerCase()) ? (
            <span key={index} className="bg-yellow-200 font-semibold">{part}</span>
        ) : (
            part
        )
    );
}

// Spinner Component
function Spinner() {
    return (
        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
    );
}

function SmallSpinner() {
    return (
        <div className="w-4 h-4 border-2 border-gray-600 border-t-transparent rounded-full animate-spin" />
    );
}

export default function Optimizer() {
    const [resume, setResume] = useState(() => localStorage.getItem("resume") || "");
    const [jobDescription, setJobDescription] = useState(
        () => localStorage.getItem("jobDescription") || ""
    );
    const [loading, setLoading] = useState(false);
    const [output, setOutput] = useState(null);
    const [error, setError] = useState(null)
    const [analysis, setAnalysis] = useState(null);
    const [topKeywords, setTopKeywords] = useState([]);
    const [initialAnalysis, setInitialAnalysis] = useState(null);
    const [isRegisterOpen, setIsRegisterOpen] = useState(false)
    const [suggestions, setSuggestions] = useState(null);
    const [loadingSuggestions, setLoadingSuggestions] = useState(false);
    const { user } = useAuth()
    const { showAlert } = useAlert()
    const g = useGamification();

    // (optional) if you want named helpers:
    const gamApi = {
        awardXp: g.awardXp,
        grantBadge: g.grantBadge,
        recordActivity: g.recordActivity,
        setBaseline: g.setBaseline,
    };

    const BACKEND = import.meta.env.VITE_BACKEND_URL;

    // Keep refs to the timeouts so we can clear them
    const resumeTimeout = useRef();
    const jdTimeout = useRef();

    // Debounce writing `resume` to localStorage
    useEffect(() => {
        clearTimeout(resumeTimeout.current);
        resumeTimeout.current = setTimeout(() => {
            localStorage.setItem("resume", resume);
        }, 300);              // 300ms debounce window

        return () => clearTimeout(resumeTimeout.current);
    }, [resume]);

    // Debounce writing `jobDescription` to localStorage
    useEffect(() => {
        clearTimeout(jdTimeout.current);
        jdTimeout.current = setTimeout(() => {
            localStorage.setItem("jobDescription", jobDescription);
        }, 300);              // 300ms debounce window

        return () => clearTimeout(jdTimeout.current);
    }, [jobDescription]);

    useEffect(() => {
        if (analysis && analysis.matchScore < 70 && !suggestions) {
            handleImprovementSuggestions();
        }
    }, [analysis]);


    const handleImprovementSuggestions = async () => {
        try {
            setLoadingSuggestions(true); // Start spinner
            const res = await fetch(`${BACKEND}/api/resume/improvement-suggestions`, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    resume,
                    jobDescription,
                    missingKeywords: analysis.keywordsMissing
                }),
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.error || "Failed to get improvement suggestions.");
            }

            const data = await res.json();
            setSuggestions(data.suggestions);
        } catch (err) {
            console.error(err);
            showAlert(err.message, "error");
        }
        finally {
            setLoadingSuggestions(false); // Stop spinner
        }
    };

    const fetchAIMatchScore = async (resume, keywords) => {
        try {
            const res = await fetch(`${BACKEND}/api/resume/analyze-initial`, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ resume, keywords }),
            });
            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.error || "Failed to analyze resume.");
            }
            return await res.json();
        } catch (err) {
            showAlert(err.message, "error");
            return null;
        }
    }

    // Extract keywords
    const handleExtractKeywords = async () => {
        setError(null);
        setOutput(null);

        if (jobDescription.trim().length < 50) {
            showAlert("Job description too short or invalid.", "error");
            return;
        }
        try {
            setLoading(true);
            const res = await fetch(`${BACKEND}/api/resume/extract-keywords`, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ jobDescription }),
            });
            if (!res.ok) {
                const errData = await res.json();
                setError({ code: res.status, message: errData.error });
                showAlert(errData.error, "error");
                return;
            }
            const { topKeywords } = await res.json();
            setTopKeywords(topKeywords);

            const { score: keywordPresenceScore, found, missing } = calculateMatchScore(resume, topKeywords);
            const aiAnalysis = await fetchAIMatchScore(resume, topKeywords);

            const analysisData = {
                matchScore: aiAnalysis?.matchScore || 0,
                keywordPresenceScore,
                keywordsFound: found,
                keywordsMissing: missing,
                topKeywords,
            };
            setAnalysis(analysisData);
            setInitialAnalysis(analysisData); // Save initial analysis

            initBaselineIfNeeded({ ...g, ...gamApi }, analysisData);
        } catch (err) {
            console.error(err);
            setError(err.message);
            showAlert(err.message, "error");
        } finally {
            setLoading(false);
        }
    };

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

    // Generate optimized resume + cover letter
    const handleGenerate = async () => {
        setError(null);
        if (!resume || topKeywords.length === 0) {
            showAlert("Please analyze the job description to extract keywords first.", "error");
            return;
        }

        try {
            setLoading(true);
            const res = await fetch(`${BACKEND}/api/resume/create`, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ resume, keywords: topKeywords, suggestions }),
            });

            if (!res.ok) {
                // Handle Gateway Timeout
                if (res.status === 504) {
                    showAlert("Sorry, the optimization took too long. Please try again in a few minutes.", "error");
                    setError({ code: 504, message: "The optimization took too long." });
                    return;
                }
                // Try parsing error JSON as usual
                let errData = {};
                try {
                    errData = await res.json();
                } catch {
                    errData = { error: "An unexpected error occurred." };
                }
                setError({ code: res.status, message: errData.error });
                showAlert(errData.error, "error");
                return;
            }

            const data = await res.json();
            setOutput(data);

            // Recalculate analysis for optimized resume
            if (topKeywords.length > 0 && data) {
                const optimizedResumeText = [
                    data.ProfessionalSummary,
                    ...data.Experience.flatMap((exp) => exp.bullets),
                    ...data.Skills,
                    ...data.Certifications,
                ].join(" ");

                const { score: keywordPresenceScore, found, missing } = calculateMatchScore(optimizedResumeText, topKeywords);
                const newlyAdded = found.filter((k) => !initialAnalysis?.keywordsFound.includes(k));

                setAnalysis({
                    matchScore: data.matchScore,
                    keywordPresenceScore,
                    keywordsFound: found,
                    keywordsMissing: missing,
                    topKeywords,
                    newlyAddedKeywords: newlyAdded,
                });

                rewardAfterOptimization(g, initialAnalysis, {
                    matchScore: data.matchScore,
                    keywordPresenceScore,
                    keywordsFound: found,
                    keywordsMissing: missing,
                    topKeywords,
                    newlyAddedKeywords: newlyAdded,
                });
            }
        } catch (err) {
            console.error(err.message);
            showAlert(err.message, "error");
            setError(err.message || "An error occurred while generating the resume.");
        } finally {
            setLoading(false);
        }
    };


    // 3) Download PDF
    const downloadResumePDF = async () => {
        setError(null);
        try {
            const res = await fetch(`${BACKEND}/api/resume/export/pdfResume`, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(output),
            });
            if (!res.ok) {
                const err = await res.text();
                throw new Error(err || "PDF export failed");
            }
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "optimized_resume.pdf";
            a.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            console.error(err);
            showAlert(`${err.message}`, "error")
            setError(err.message);
        }
    };

    // 3b) Download PDF (Cover Letter)
    const downloadCoverPDF = async () => {
        setError(null);
        try {
            const res = await fetch(`${BACKEND}/api/resume/export/pdfCoverLetter`, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(output),
            });
            if (!res.ok) {
                const err = await res.text();
                throw new Error(err || "Cover‑Letter PDF export failed");
            }
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "optimized_cover_letter.pdf";
            a.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            console.error(err);
            showAlert(`${err.message}`, "error");
            setError(err.message);
        }
    };

    // 4) Download DOCX
    const downloadDOCX = async () => {
        setError(null);
        try {
            const res = await fetch(`${BACKEND}/api/resume/export/docx`, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(output),
            });
            if (!res.ok) {
                const err = await res.text();
                throw new Error(err || "DOCX export failed");
            }
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "optimized_resume.docx";
            a.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            console.error(err);
            showAlert(`${err.message}`, "error")
            setError(err.message);
        }
    };

    return (
        <>
            <RegisterModal
                isOpen={isRegisterOpen}
                onClose={() => setIsRegisterOpen(false)}
            />
            {/* Hero Section */}
            <section className="pt-20 pb-16 bg-gradient-to-r from-indigo-700 to-cyan-400 text-white text-center px-4">
                <div className="max-w-xl sm:max-w-3xl mx-auto px-2 sm:px-4">
                    <h1 className="text-3xl md:text-4xl font-bold">Struggling to Get Past ATS Filters?</h1>
                    <p className="text-lg md:text-xl mt-4">
                        You've spent hours perfecting your resume, only to get zero callbacks.
                        Most companies use Applicant Tracking Systems (ATS) that filter out resumes
                        without the right keywords and formatting.
                    </p>
                    <p className="text-lg md:text-xl mt-4">
                        Our AI-powered optimizer analyzes job descriptions, highlights missing keywords,
                        and transforms your resume into a tailored, ATS‑friendly version that stands out.
                        <strong> Your first download is free — start now and land more interviews.</strong>
                    </p>
                    <button
                        onClick={() => setIsRegisterOpen(true)}
                        className="inline-block mt-6 px-6 py-3 bg-white text-blue-600 font-semibold rounded shadow hover:bg-gray-100 transition"
                    >
                        Get Started
                    </button>

                    {/* Light, visible disclaimer */}
                    <p className="text-xs mt-3 opacity-80">
                        * Results may vary. Optimization suggestions are based on AI analysis and do not guarantee interviews or employment.
                    </p>
                </div>
            </section>
            <div className="min-h-screen px-4 py-8 text-gray-900 transition-colors shadow-2xl">
                <div className="max-w-4xl mx-auto space-y-6">
                    {error && (
                        <div className="flex flex-col items-center space-y-3">
                            {/* Error message with red background */}
                            <div className="p-3 bg-red-100 text-red-800 rounded w-full text-center">
                                ⚠️ {error.message || error}
                            </div>

                            {/* Upgrade button only for free/pro plan limits */}
                            {(error.code === 429 || error.code === 403) && (
                                <button
                                    onClick={() => {
                                        if (user) {
                                            // Redirect signed-in users to pricing
                                            window.location.href = "/pricing";
                                        } else {
                                            // Open register modal for guests
                                            setIsRegisterOpen(true);
                                        }
                                    }}
                                    className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                                >
                                    Upgrade Plan
                                </button>
                            )}
                        </div>
                    )}

                    {/* Import DOCX */}
                    <div className="text-center">
                        <label className="cursor-pointer inline-flex items-center transition gap-2 px-4 py-4 bg-red-500 hover:bg-red-800 rounded-lg text-white border-2">
                            <FileText size={18} /> Import Resume .docx
                            <input
                                type="file"
                                accept=".docx"
                                onChange={handleFileUpload}
                                className="hidden"
                            />
                        </label>
                    </div>

                    {/* Inputs */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block font-semibold mb-1">Your Resume</label>
                            <textarea
                                className="w-full p-3 border rounded-lg shadow-sm bg-white text-sm h-48 sm:h-52 resize-none"
                                placeholder="Paste your resume here..."
                                value={resume}
                                onChange={(e) => setResume(e.target.value)}
                            />
                            <p className="text-xs text-gray-400 mt-1">
                                {resume.length}/4000 characters
                            </p>
                            <br />
                            <p className="text-xs text-gray-500 mt-1">
                                * For best results, ensure your resume input is below <strong>4000 characters and job description below <strong> 2500 characters</strong></strong>.
                            </p>
                        </div>

                        <div>
                            <label className="block font-semibold mb-1">Job Description</label>
                            <textarea
                                className="w-full p-3 border rounded-lg shadow-sm bg-white text-sm h-48 sm:h-52 resize-none"
                                placeholder="Paste the job description here..."
                                value={jobDescription}
                                onChange={(e) => setJobDescription(e.target.value)}
                            />
                            <p className="text-xs text-gray-400 mt-1">
                                {jobDescription.length}/2500 characters
                            </p>
                        </div>
                    </div>
                    {(!analysis || output) && (
                        <div className="text-center mt-4">
                            <button
                                onClick={handleExtractKeywords}
                                disabled={loading}
                                className="px-4 py-2 sm:px-6 sm:py-3 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 disabled:opacity-50"
                            >
                                {loading ? "Analyzing..." : "Analyze Job Description"}
                            </button>
                        </div>
                    )}
                    {analysis && (
                        <div className="mt-6 bg-white p-4 rounded-lg shadow">
                            <h2 className="text-xl font-bold mb-4">Resume-Job Match Analysis</h2>

                            {/* AI/ATS Score */}
                            <div className="mb-4">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="font-bold text-lg">AI ATS Optimization Score</span>
                                    <span className="inline-block bg-blue-100 text-blue-800 text-xs px-2 rounded">AI-based</span>
                                    <button
                                        className="ml-1 text-gray-400 hover:text-gray-700"
                                        title="This score is generated by AI and reflects how well your resume uses job keywords in relevant contexts, similar to what ATS or recruiters assess."
                                    ></button>
                                </div>
                                <div className="flex justify-between mb-1">
                                    <span>Score:</span>
                                    <span className="font-bold">{analysis.matchScore}%</span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-3">
                                    <div className="bg-blue-600 h-3 rounded-full" style={{ width: `${analysis.matchScore}%` }}></div>
                                </div>
                            </div>

                            {/* Raw Keyword Presence Score */}
                            <div className="mb-4">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="font-bold text-lg">Keyword Presence Score</span>
                                    <span className="inline-block bg-gray-100 text-gray-800 text-xs px-2 rounded">Basic</span>
                                    <button
                                        className="ml-1 text-gray-400 hover:text-gray-700"
                                        title="This score counts how many job keywords appear anywhere in your resume, even if only mentioned in passing."
                                    >

                                    </button>
                                </div>
                                <div className="flex justify-between mb-1">
                                    <span>Score:</span>
                                    <span className="font-bold">{analysis.keywordPresenceScore}%</span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-3">
                                    <div className="bg-green-400 h-3 rounded-full" style={{ width: `${analysis.keywordPresenceScore}%` }}></div>
                                </div>
                            </div>

                            {/* Explanatory Note */}
                            {analysis && !output && (
                                <div className="mt-2 bg-yellow-50 text-yellow-900 text-sm p-3 rounded">
                                    <strong>What do these scores mean?</strong><br />
                                    <b>AI ATS Optimization Score</b> (above) estimates how well your resume uses job keywords in the right context.<br />
                                    <b>Keyword Presence Score</b> (below) is a simple check of how many keywords are mentioned anywhere.
                                </div>
                            )}

                            {/* Score discrepancy warning - show only in initial analysis, not after optimization */}
                            {!output && analysis &&
                                analysis.matchScore < analysis.keywordPresenceScore &&
                                Math.abs(analysis.matchScore - analysis.keywordPresenceScore) >= 15 && (
                                    <div className="mt-3 p-2 bg-orange-100 text-orange-900 rounded text-sm">
                                        ⚠️ Many keywords are present, but your AI score is lower.<br />
                                        Use keywords more naturally in sentences or achievements to boost your ATS score.
                                    </div>
                                )}

                            {/* Top Keywords */}
                            <h3 className="font-semibold mt-6">Top Keywords:</h3>
                            <div className="flex flex-wrap gap-2 mt-2">
                                {analysis.topKeywords.map((k) => (
                                    <span
                                        key={k}
                                        className={`px-3 py-1 text-sm rounded-full 
                    ${analysis.keywordsFound.includes(k) ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}
                                    >
                                        {k} {analysis.keywordsFound.includes(k) ? "✓" : "✗"}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {analysis && !output && (
                        <div className="mt-4 p-3 bg-yellow-100 text-yellow-900 rounded">
                            <h3 className="font-semibold mb-2">Improvement Suggestions:</h3>
                            {/* If suggestions are loading */}
                            {loadingSuggestions ? (
                                <div className="flex items-center gap-2">
                                    <SmallSpinner /> <span>Generating suggestions...</span>
                                </div>
                            ) : suggestions ? (
                                // Show loaded suggestions
                                <p>{suggestions}</p>
                            ) : (
                                // Show "no suggestions" + extra button
                                <>
                                    <p>No suggestions available yet.</p>
                                    <div className="mt-3 text-center">
                                        <button
                                            className="px-4 py-2 bg-yellow-500 hover:bg-yellow-700 text-white rounded cursor-pointer"
                                            onClick={handleImprovementSuggestions}
                                            disabled={loadingSuggestions}
                                        >
                                            Get Extra Suggestions
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    )}


                    {analysis?.matchScore === 100 && (
                        <div className="mt-4 p-3 bg-green-100 text-green-800 rounded text-center">
                            🎉 Your resume is fully optimized with all the keywords!.
                        </div>
                    )}

                    {topKeywords.length === 5 && !output && analysis?.matchScore <= 75 && (
                        <div className="mt-3 p-2 bg-red-100 text-yellow-900 rounded text-sm">
                            <strong>Important:</strong> Free users cannot exceed a 75% match score in initial analysis.<br />
                            <span className="block mt-1">Upgrade to Pro for full optimization and higher scores.</span>
                        </div>
                    )}

                    {/* Before vs After */}
                    {initialAnalysis && output && (
                        <div className="mt-6 bg-white p-4 rounded-lg shadow">
                            <h2 className="text-xl font-bold mb-2">Before vs After Optimization</h2>

                            {/* Explanation */}
                            <div className="mb-4 p-3 bg-blue-50 text-blue-900 text-sm rounded">
                                <strong>What do these scores mean?</strong><br />
                                <b>AI ATS Optimization Score</b> estimates how well your resume uses job keywords in the right context, as a recruiter or ATS would see it.<br />
                                <b>Keyword Presence Score</b> simply counts how many job keywords are mentioned anywhere in your resume.<br />
                                <span className="text-blue-700">
                                    By showing both, you can see improvements in raw keyword matching <i>and</i> in the quality and relevance of how those keywords are used.
                                </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {/* AI/ATS Score Comparison */}
                                <div>
                                    <p className="font-semibold mb-1">AI ATS Optimization Score</p>
                                    <p>Before: <strong>{initialAnalysis.matchScore}%</strong></p>
                                    <p>After: <strong>{analysis?.matchScore}%</strong></p>
                                </div>
                                {/* Keyword Presence Score Comparison */}
                                <div>
                                    <p className="font-semibold mb-1">Keyword Presence Score</p>
                                    <p>Before: <strong>{initialAnalysis.keywordPresenceScore}%</strong></p>
                                    <p>After: <strong>{analysis?.keywordPresenceScore}%</strong></p>
                                </div>
                            </div>

                            {analysis?.newlyAddedKeywords?.length > 0 && (
                                <div className="mt-2">
                                    <h3 className="font-semibold">New Keywords Added:</h3>
                                    <div className="flex flex-wrap gap-2 mt-2">
                                        {analysis.newlyAddedKeywords.map((k) => (
                                            <span key={k} className="px-3 py-1 text-sm rounded-full bg-yellow-100 text-yellow-800">✨ {k}</span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}


                    {analysis && !output && (
                        <div className="text-center">
                            <button
                                onClick={handleGenerate}
                                disabled={loading || !resume || !jobDescription}
                                className="px-4 py-2 sm:px-6 sm:py-3 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 transition disabled:opacity-50 cursor-pointer"
                            >
                                {loading ? (
                                    <span className="flex items-center justify-center gap-2">
                                        <Spinner /> Generating...
                                    </span>
                                ) : (
                                    "Generate Optimized Resume"
                                )}
                            </button>
                        </div>
                    )}

                    {/* Output */}
                    {output && (
                        <div className="space-y-8 mt-10 px-2 sm:px-4">
                            {/* Contact & Summary */}
                            <div className="bg-white p-4 sm:p-6 rounded-lg shadow-sm text-sm sm:text-base">
                                <h1 className="text-xl sm:text-2xl font-bold">{output.Contact?.Name}</h1>

                                {/* Email and Phone (stack on mobile, inline from sm) */}
                                <p className="mt-2 flex flex-col sm:flex-row sm:space-x-4 text-sm sm:text-base">
                                    {output.Contact?.Email && (
                                        <a
                                            href={`mailto:${output.Contact.Email}`}
                                            className="text-blue-600 hover:underline"
                                        >
                                            {output.Contact.Email}
                                        </a>
                                    )}
                                    {output.Contact?.Phone && (
                                        <span>{output.Contact.Phone}</span>
                                    )}
                                </p>

                                {/* Links (scrollable on overflow) */}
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

                                {/* Professional Summary */}
                                <p className="mt-4">{highlightNewKeywords(output.ProfessionalSummary, analysis?.newlyAddedKeywords)}</p>
                            </div>

                            {/* Experience */}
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

                            {/* Education */}
                            <section>
                                <h2 className="text-xl font-bold mb-2">Education</h2>
                                {output.Education.map((edu, i) => (
                                    <p key={i} className="mb-2">
                                        <strong>{edu.degree}</strong>, {edu.institution} <span className="text-gray-500">({edu.dates})</span>
                                    </p>
                                ))}
                            </section>

                            {/* Skills & Certs */}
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
                                            : <li>None</li>
                                        }
                                    </ul>
                                </div>
                            </section>
                            <div>
                                <h2 className="text-xl font-bold mb-2">Cover Letter</h2>
                                <div className="bg-white p-4 rounded-lg border shadow-sm text-sm">
                                    <p className="mb-4 font-medium">{output.CoverLetter.ContactInfo}</p>

                                    {output.CoverLetter.MainBody.map((paragraph, index) => (
                                        <p key={index} className="mb-3">
                                            {paragraph}
                                        </p>
                                    ))}

                                    <p className="mt-4 font-medium">{output.CoverLetter.Closing}</p>
                                </div>
                            </div>
                            <p className="text-xs text-gray-500 mt-2">
                                *No guarantees of employment or interview outcomes. Resume optimization is provided for informational purposes only.
                            </p>
                            <div className="flex flex-col sm:flex-row gap-2">
                                <button className="cursor-pointer flex-1 flex items-center justify-center px-4 py-2 bg-green-600 hover:bg-green-800 text-white rounded-lg"
                                    onClick={downloadResumePDF}>
                                    <DownloadCloud className="mr-2 h-5 w-5" />
                                    Download Resume PDF
                                </button>

                                <button className="cursor-pointer flex-1 flex items-center justify-center px-4 py-2 bg-amber-600 hover:bg-amber-800 text-white rounded-lg"
                                    onClick={downloadCoverPDF}>
                                    <FileText className="mr-2 h-5 w-5" />
                                    Download Cover Letter PDF
                                </button>

                                <button className="cursor-pointer flex-1 flex items-center justify-center px-4 py-2 bg-blue-600 hover:bg-blue-800 text-white rounded-lg"
                                    onClick={downloadDOCX}>
                                    <FileArchive className="mr-2 h-5 w-5" />
                                    Download Cover Letter + Resume Docx
                                </button>
                            </div>


                        </div>
                    )}
                </div>
            </div >
        </>
    );
}


