// App.jsx
import { useState, useEffect, useRef } from "react";
import { useAlert } from "../components/contexts/AlertContext";
import { FileText } from "lucide-react";
import RegisterModal from "../components/RegisterModal";

// Spinner Component
function Spinner() {
    return (
        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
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
    const [isRegisterOpen, setIsRegisterOpen] = useState(false)
    const { showAlert } = useAlert()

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
            const res = await fetch(`${BACKEND}/api/optimize/import`, {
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
        } catch (err) {
            console.error(err);
            showAlert(`${err.message}`, "error")
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // 2) Generate optimized resume + cover letter
    const handleGenerate = async () => {
        setError(null);
        // Basic resume validation
        if (resume.trim().length < 100) {
            showAlert("Resume content is too short or invalid. Please upload a proper resume.", "error");
            setError("Resume content is too short or invalid.");
            return;
        }

        if (jobDescription.trim().length < 50) {
            showAlert("Job description is too short or invalid.", "error");
            setError("Job description is too short or invalid.");
            return;
        }
        try {
            setLoading(true);

            const res = await fetch(`${BACKEND}/api/optimize/create`, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ resume, jobDescription }),
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.error || "Generation failed");
            }

            // we now get a JSON blob matching OptimizationResult
            const data = /** @type {OptimizationResult} */(await res.json());
            setOutput(data);
        } catch (err) {
            console.error(err);
            showAlert(err.message, "error");
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // 3) Download PDF
    const downloadResumePDF = async () => {
        setError(null);
        try {
            const res = await fetch(`${BACKEND}/api/optimize/export/pdfResume`, {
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
            const res = await fetch(`${BACKEND}/api/optimize/export/pdfCoverLetter`, {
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
            const res = await fetch(`${BACKEND}/api/optimize/export/docx`, {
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
                <div className="max-w-3xl mx-auto space-y-6">
                    <h1 className="text-3xl md:text-4xl font-bold">Optimize Your Resume with AI</h1>
                    <p className="text-lg md:text-xl">
                        Upload or paste your resume and job description to generate a tailored, ATS‑friendly resume and cover letter.
                        <br />
                        <strong>Your first download is free</strong> — sign up to access unlimited optimizations.
                    </p>
                    <button
                        onClick={() => setIsRegisterOpen(true)}
                        className="inline-block mt-4 px-6 py-3 bg-white text-blue-600 font-semibold rounded shadow hover:bg-gray-100">
                        Get Started
                    </button>
                </div>
            </section>
            <div className="min-h-screen px-4 py-8 text-gray-900 transition-colors shadow-2xl">
                <div className="max-w-4xl mx-auto space-y-6">
                    {error && (
                        <div className="p-3 bg-red-100 text-red-800 rounded">
                            ⚠️ {error}
                        </div>
                    )}

                    {/* Import DOCX */}
                    <div className="text-center">
                        <label className="cursor-pointer inline-flex items-center transition gap-2 px-4 py-4 bg-red-500 hover:bg-red-800 rounded text-white border-2">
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
                                className="w-full p-3 border dark:border-gray-700 rounded-lg shadow-sm bg-white dark:bg-gray-800 text-sm h-52 resize-none"
                                placeholder="Paste your resume here..."
                                value={resume}
                                onChange={(e) => setResume(e.target.value)}
                            />
                        </div>

                        <div>
                            <label className="block font-semibold mb-1">Job Description</label>
                            <textarea
                                className="w-full p-3 border dark:border-gray-700 rounded-lg shadow-sm bg-white dark:bg-gray-800 text-sm h-52 resize-none"
                                placeholder="Paste the job description here..."
                                value={jobDescription}
                                onChange={(e) => setJobDescription(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Generate Button */}
                    <div className="text-center">
                        <button
                            onClick={handleGenerate}
                            disabled={loading || !resume || !jobDescription}
                            className="px-6 py-3 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 transition disabled:opacity-50"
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

                    {/* Output */}
                    {output && (
                        <div className="space-y-8 mt-10">
                            {/* Contact & Summary */}
                            <div className="bg-white dark:bg-gray-800 p-4 rounded shadow-sm text-sm">
                                {/* Name */}
                                <h1 className="text-2xl font-bold">{output.Contact?.Name}</h1>

                                {/* Email and Phone */}
                                <p className="mt-2">
                                    {output.Contact?.Email && (
                                        <span className="mr-3">
                                            <a href={`mailto:${output.Contact.Email}`} className="text-blue-600 hover:underline">
                                                {output.Contact.Email}
                                            </a>
                                        </span>
                                    )}
                                    {output.Contact?.Phone && (
                                        <span>{output.Contact.Phone}</span>
                                    )}
                                </p>

                                {/* Links (GitHub, LinkedIn, etc.) */}
                                {output.Contact?.Links?.length > 0 && (
                                    <p className="mt-2">
                                        {output.Contact.Links.map((link, index) => (
                                            <a
                                                key={index}
                                                href={link}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-blue-600 hover:underline mr-3"
                                            >
                                                {link}
                                            </a>
                                        ))}
                                    </p>
                                )}

                                {/* Professional Summary */}
                                <p className="mt-4">{output.ProfessionalSummary}</p>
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
                                            {exp.bullets.map((b, j) => (
                                                <li key={j}>{b}</li>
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
                                            <li key={i}>{s}</li>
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
                                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border dark:border-gray-700 shadow-sm text-sm">
                                    <p className="mb-4 font-medium">{output.CoverLetter.ContactInfo}</p>

                                    {output.CoverLetter.MainBody.map((paragraph, index) => (
                                        <p key={index} className="mb-3">
                                            {paragraph}
                                        </p>
                                    ))}

                                    <p className="mt-4 font-medium">{output.CoverLetter.Closing}</p>
                                </div>
                            </div>

                            <div className="flex gap-2">
                                <button
                                    onClick={downloadResumePDF}
                                    className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                                >
                                    Download Resume PDF
                                </button>
                                <button
                                    onClick={downloadCoverPDF}
                                    className="px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700"
                                >
                                    Download Cover Letter PDF
                                </button>
                                <button
                                    onClick={downloadDOCX}
                                    className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
                                >
                                    Download (Resume + Cover Letter) Docx
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}


