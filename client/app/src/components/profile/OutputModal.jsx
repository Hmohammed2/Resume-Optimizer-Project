import { X, Edit3, Save } from "lucide-react";
import React, { useEffect, useState } from "react";
import { useAlert } from "../contexts/AlertContext.jsx";
import { useAuth } from "../contexts/AuthContext.jsx";
import ConsentModal from "../ConsentModal.jsx";

const BACKEND = import.meta.env.VITE_BACKEND_URL

export default function OutputModal({
    isOpen,
    onClose,
    output,
    analysis,
    highlightNewKeywords = () => { }, // default to an empty function
    onSaved
}) {
    const [activeTab, setActiveTab] = useState("resume"); // "resume" | "coverLetter"
    const [isEditing, setIsEditing] = useState(false);
    const [editedOutput, setEditedOutput] = useState(output);
    const [originalOutput, setOriginalOutput] = useState(output);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const { showAlert } = useAlert()
    const [showConsent, setShowConsent] = useState(false);
    const [hasConsented, setHasConsented] = useState(false); // persist consent for session
    const [filename, setFilename] = useState("Optimized Output v1")

    useEffect(() => {
        setEditedOutput(output);
        setOriginalOutput(output);
    }, [output]);

    // Load consent from localStorage on mount
    useEffect(() => {
        const consentFlag = localStorage.getItem("resumeConsent");
        if (consentFlag === "true") setHasConsented(true);
    }, []);

    if (!isOpen) return null;

    const toggleEdit = () => {
        if (isEditing) {
            // ✅ Commit changes: replace original with edited
            setOriginalOutput(editedOutput);
        }
        setIsEditing(!isEditing);
    };

    const handleChange = (path, value) => {
        setEditedOutput((prev) => {
            const keys = path.split(".");
            const updated = { ...prev }; // clone root
            let obj = updated;
            for (let i = 0; i < keys.length - 1; i++) {
                const key = keys[i];

                // clone each nested object/array along the path
                obj[key] = Array.isArray(obj[key]) ? [...obj[key]] : { ...obj[key] };

                obj = obj[key];
            }
            // finally update the leaf
            obj[keys[keys.length - 1]] = value;
            return updated;
        });
    };


    const highlightDiff = (path, value) => {
        let original = originalOutput;
        for (const k of path.split(".")) {
            if (original == null) break;
            original = original[k];
        }
        if (value !== original) {
            return (
                <span className="text-red-600 underline decoration-red-400">
                    {value}
                </span>
            );
        }
        return value;
    };

    const handleSaveClick = () => {
        if (!hasConsented) {
            setShowConsent(true); // show disclaimer modal first
        } else {
            handleSave(); // user already consented, save immediately
        }
    };

    const handleConsentConfirm = () => {
        localStorage.setItem("resumeConsent", "true"); // persist consent
        setHasConsented(true);
        setShowConsent(false);
        handleSave();
    };

    const handleSave = async () => {

        if (!filename.trim()) {
            setError("Please enter a filename before saving.");
            return;
        }
        setLoading(true);
        setError(null);

        try {
            const response = await fetch(`${BACKEND}/api/resume/save`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({ fileName: filename, resumeData: editedOutput }),
            });

            const data = await response.json();
            if (!response.ok) throw new Error(data.error || "Failed to save resume");

            const savedResume = {
                id: data.resumeId,  // backend _id
                fileName: filename,
                ...editedOutput,
            };

            // Pass saved resume back to parent
            onSaved?.(savedResume);
            showAlert("Resume saved successfully!");

        } catch (err) {
            console.error(err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-gray-50 rounded-xl shadow-lg">
                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-gray-600 hover:text-gray-800"
                >
                    <X size={24} />
                </button>

                {/* Tabs */}
                <div className="flex">
                    <button
                        onClick={() => setActiveTab("resume")}
                        className={`flex-1 py-3 text-center font-semibold border-b-2 transition ${activeTab === "resume"
                            ? "border-blue-600 text-blue-600 bg-white"
                            : "border-transparent text-gray-600 hover:text-blue-600 hover:bg-gray-100"
                            }`}
                    >
                        Resume
                    </button>
                    <button
                        onClick={() => setActiveTab("coverLetter")}
                        className={`flex-1 py-3 text-center font-semibold border-b-2 transition ${activeTab === "coverLetter"
                            ? "border-blue-600 text-blue-600 bg-white"
                            : "border-transparent text-gray-600 hover:text-blue-600 hover:bg-gray-100"
                            }`}
                    >
                        Cover Letter
                    </button>
                </div>

                {/* Edit Toggle */}
                <div className="flex items-center gap-3 px-4 pt-3">
                    <input
                        type="text"
                        value={filename}
                        onChange={(e) => setFilename(e.target.value)}
                        placeholder="Enter filename..."
                        className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring focus:ring-blue-300"
                    />
                    <button
                        onClick={toggleEdit}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-indigo-600 text-white hover:bg-indigo-700 transition"
                    >
                        {isEditing ? <Save size={16} /> : <Edit3 size={16} />}
                        <span>{isEditing ? "Save" : "Edit"}</span>
                    </button>
                </div>


                <div className="p-4 sm:p-6">
                    {editedOutput ? (
                        <>
                            {activeTab === "resume" && (
                                <div className="bg-white p-8 sm:p-10 rounded-lg shadow-md font-serif text-gray-900 max-w-3xl mx-auto space-y-6">
                                    {/* Header */}
                                    <header className="pb-4 text-center">
                                        {isEditing ? (
                                            <input
                                                type="text"
                                                value={editedOutput.Contact?.Name}
                                                onChange={(e) =>
                                                    handleChange("Contact.Name", e.target.value)
                                                }
                                                className="text-3xl font-bold tracking-wide text-center w-full border-b focus:outline-none"
                                            />
                                        ) : (
                                            <h1 className="text-3xl font-bold tracking-wide">
                                                {highlightDiff("Contact.Name", editedOutput.Contact?.Name)}
                                            </h1>
                                        )}

                                        <div className="mt-2 text-sm sm:text-base flex flex-wrap items-center justify-center gap-2">
                                            {editedOutput.Contact?.Email &&
                                                (isEditing ? (
                                                    <input
                                                        type="email"
                                                        value={editedOutput.Contact.Email}
                                                        onChange={(e) =>
                                                            handleChange("Contact.Email", e.target.value)
                                                        }
                                                        className="border-b focus:outline-none"
                                                    />
                                                ) : (
                                                    <a
                                                        href={`mailto:${editedOutput.Contact.Email}`}
                                                        className="text-blue-600 hover:underline"
                                                    >
                                                        {highlightDiff("Contact.Email", editedOutput.Contact?.Email)}
                                                    </a>
                                                ))}

                                            {editedOutput.Contact?.Phone &&
                                                (isEditing ? (
                                                    <input
                                                        type="text"
                                                        value={editedOutput.Contact.Phone}
                                                        onChange={(e) =>
                                                            handleChange("Contact.Phone", e.target.value)
                                                        }
                                                        className="border-b focus:outline-none"
                                                    />
                                                ) : (
                                                    <span>{highlightDiff("Contact.Phone", editedOutput.Contact?.Phone)}</span>
                                                ))}

                                            {/* Links (scrollable on overflow) */}
                                            {editedOutput.Contact?.Links?.length > 0 && (
                                                <div className="mt-2 overflow-x-auto">
                                                    <div className="flex space-x-2">
                                                        {editedOutput.Contact.Links.map((link, index) =>
                                                            isEditing ? (
                                                                <input
                                                                    key={index}
                                                                    type="text"
                                                                    value={link}
                                                                    onChange={(e) => handleChange(`Contact.Links.${index}`, e.target.value)}
                                                                    className="border-b focus:outline-none inline-block max-w-full break-words text-xs sm:text-sm"
                                                                />
                                                            ) : (
                                                                <a
                                                                    key={index}
                                                                    href={link}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="inline-block max-w-full break-words text-blue-600 hover:underline bg-gray-100 px-2 py-1 rounded text-xs sm:text-sm"
                                                                >
                                                                    {link}
                                                                </a>
                                                            )
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </header>

                                    {/* Professional Summary */}
                                    <section>
                                        <h2 className="text-lg font-bold tracking-widest border-b border-gray-400 mb-3">
                                            PROFESSIONAL SUMMARY
                                        </h2>
                                        {isEditing ? (
                                            <textarea
                                                value={editedOutput?.ProfessionalSummary}
                                                onChange={(e) =>
                                                    handleChange("ProfessionalSummary", e.target.value)
                                                }
                                                className="w-full border p-2 rounded"
                                                rows={4}
                                            />
                                        ) : (
                                            <p>
                                                {highlightNewKeywords && highlightNewKeywords !== (() => { })
                                                    ? highlightNewKeywords(
                                                        editedOutput?.ProfessionalSummary,
                                                        analysis?.newlyAddedKeywords
                                                    ) || editedOutput?.ProfessionalSummary
                                                    : editedOutput?.ProfessionalSummary
                                                }
                                            </p>
                                        )}
                                    </section>

                                    {/* Professional Experience */}
                                    <section className="mt-6">
                                        <h2 className="text-lg font-bold tracking-widest border-b border-gray-400 mb-3">
                                            PROFESSIONAL EXPERIENCE
                                        </h2>
                                        {editedOutput?.Experience.map((exp, i) => (
                                            <div key={i} className="mb-5">
                                                <div className="flex justify-between text-sm font-semibold">
                                                    <span>
                                                        {exp.company} — {exp.location || ""}
                                                    </span>
                                                    <span className="italic">{exp.dates}</span>
                                                </div>
                                                <p className="font-bold">
                                                    {isEditing ? (
                                                        <input
                                                            type="text"
                                                            value={exp.title}
                                                            onChange={(e) =>
                                                                handleChange(`Experience.${i}.title`, e.target.value)
                                                            }
                                                            className="border-b focus:outline-none w-full"
                                                        />
                                                    ) : (
                                                        exp.title
                                                    )}
                                                </p>
                                                <ul className="list-disc list-inside mt-1 text-sm space-y-1">
                                                    {(exp.optimizedBullets || exp.bullets).map((b, j) =>
                                                        isEditing ? (
                                                            <li key={j}>
                                                                <input
                                                                    type="text"
                                                                    value={b}
                                                                    onChange={(e) =>
                                                                        handleChange(`Experience.${i}.optimizedBullets.${j}`, e.target.value)
                                                                    }
                                                                    className="border-b focus:outline-none w-full"
                                                                />
                                                            </li>
                                                        ) : (
                                                            <li key={j}>
                                                                {highlightNewKeywords
                                                                    ? highlightNewKeywords(b, analysis?.newlyAddedKeywords) || b
                                                                    : b
                                                                }
                                                            </li>
                                                        )
                                                    )}
                                                </ul>
                                            </div>
                                        ))}
                                    </section>

                                    {/* Education */}
                                    <section className="mb-6">
                                        <h2 className="text-lg font-bold tracking-widest border-b border-gray-400 mb-3">
                                            EDUCATION
                                        </h2>
                                        {editedOutput?.Education.map((edu, i) => (
                                            <div key={i} className="mb-3">
                                                <div className="flex justify-between text-sm font-semibold">
                                                    <span>{edu.institution}</span>
                                                    <span className="italic">{edu.dates}</span>
                                                </div>
                                                <p className="font-bold">
                                                    {isEditing ? (
                                                        <input
                                                            type="text"
                                                            value={edu.degree}
                                                            onChange={(e) =>
                                                                handleChange(`Education.${i}.degree`, e.target.value)
                                                            }
                                                            className="border-b focus:outline-none w-full"
                                                        />
                                                    ) : (
                                                        edu.degree
                                                    )}
                                                </p>
                                            </div>
                                        ))}
                                    </section>

                                    {/* Additional Info */}
                                    <section>
                                        <h2 className="text-lg font-bold tracking-widest border-b border-gray-400 mb-3">
                                            ADDITIONAL INFORMATION
                                        </h2>
                                        {isEditing ? (
                                            <>
                                                <textarea
                                                    value={editedOutput.Skills?.join(", ")}
                                                    onChange={(e) =>
                                                        handleChange("Skills", e.target.value.split(","))
                                                    }
                                                    className="w-full border p-2 rounded mb-2"
                                                    rows={2}
                                                />
                                                <textarea
                                                    value={editedOutput.Certifications?.join(", ")}
                                                    onChange={(e) =>
                                                        handleChange(
                                                            "Certifications",
                                                            e.target.value.split(",")
                                                        )
                                                    }
                                                    className="w-full border p-2 rounded"
                                                    rows={2}
                                                />
                                            </>
                                        ) : (
                                            <>
                                                <p className="text-sm">
                                                    <strong>Skills:</strong>{" "}
                                                    {highlightNewKeywords && highlightNewKeywords !== (() => { }) ? highlightNewKeywords(
                                                        editedOutput?.Skills?.join(", "),
                                                        analysis?.newlyAddedKeywords) || editedOutput.Skills?.join(", ") : editedOutput.Skills?.join(", ")
                                                    }
                                                </p>
                                                {editedOutput?.Certifications?.length > 0 && (
                                                    <p className="text-sm mt-1">
                                                        <strong>Certifications:</strong>{" "}
                                                        {editedOutput.Certifications.join(", ")}
                                                    </p>
                                                )}
                                            </>
                                        )}
                                    </section>
                                </div>
                            )}


                            {activeTab === "coverLetter" && (
                                <div className="bg-white p-8 sm:p-10 rounded-lg shadow-md font-serif text-gray-900 max-w-3xl mx-auto space-y-6">
                                    <h2 className="text-xl font-bold mb-2">Cover Letter</h2>
                                    {isEditing ? (
                                        <textarea
                                            value={editedOutput?.CoverLetter.MainBody.join("\n\n")}
                                            onChange={(e) =>
                                                handleChange(
                                                    "CoverLetter.MainBody",
                                                    e.target.value.split("\n\n")
                                                )
                                            }
                                            className="w-full border p-2 rounded"
                                            rows={12}
                                        />
                                    ) : (
                                        <>
                                            {editedOutput.CoverLetter.MainBody.map((paragraph, i) => (
                                                <p key={i} className="mb-3">
                                                    {paragraph}
                                                </p>
                                            ))}
                                        </>
                                    )}
                                    {/* Closing */}
                                    {isEditing ? (
                                        <textarea
                                            value={editedOutput.CoverLetter.Closing}
                                            onChange={(e) =>
                                                handleChange("CoverLetter.Closing", e.target.value)
                                            }
                                            className="w-full border p-2 rounded mt-4"
                                            rows={3} // adjust height as needed
                                        />
                                    ) : (
                                        <p className="mt-4 font-medium">{editedOutput.CoverLetter.Closing}</p>
                                    )}
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="p-6 text-sm text-gray-500">
                            Generate output in the Builder tab to view it here.
                        </div>
                    )}
                </div>
                {/* Sticky Footer Buttons */}
                <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 p-4 flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 py-3 text-sm sm:text-base font-semibold text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg shadow transition"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSaveClick}
                        className="flex-1 py-3 text-sm sm:text-base font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg shadow transition"
                        disabled={loading}
                    >
                        {loading ? "Saving..." : "Save"}
                    </button>
                </div>
                <ConsentModal
                    isOpen={showConsent}
                    onClose={() => setShowConsent(false)}
                    onConfirm={handleConsentConfirm}
                    title="Resume Privacy Consent"
                    privacyText={`Your resume will be stored securely in our system with AES256 encryption. 
                    By consenting, you allow us to save and process your resume for optimization and job matching. 
                    Please read our full privacy policy carefully.`}
                />

            </div>


        </div >
    );
}
