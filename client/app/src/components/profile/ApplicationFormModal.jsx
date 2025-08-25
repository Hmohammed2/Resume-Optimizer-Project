import { useState } from "react";
import { useAlert } from "../contexts/AlertContext.jsx";

const BACKEND = import.meta.env.VITE_BACKEND_URL

const ApplicationFormModal = ({
    form,
    setForm,
    statuses,
    onClose,
    onSave,
}) => {

    const [error, setError] = useState(null)
    const { showAlert } = useAlert()
    const [loading, setLoading] = useState(false)
    const [resumeText, setResumeText] = useState("");

    // 1) Upload .docx and parse into text
    const handleFileUpload = async (e) => {
        setError(null);
        const file = e.target.files[0];
        if (!file) return;

        if (file.type !== "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
            showAlert("Invalid file type. Please upload a .docx file.", "error");
            setError("Invalid file type. Please upload a .docx file.");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            showAlert("File too large. Please upload <5MB.", "error");
            setError("File too large. Please upload <5MB.");
            return;
        }

        const formData = new FormData();
        formData.append("resume", file);

        try {
            setLoading(true);
            const res = await fetch(`${BACKEND}/api/resume/import`, {
                method: "POST",
                body: formData,
                credentials: "include",
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.error || "Upload failed");
            }

            const { text } = await res.json();

            if (text.length < 100) {
                throw new Error("The uploaded file doesn't seem to contain a valid resume.");
            }

            // Store into state and form
            setResumeText(text);
            setForm({ ...form, resumeText: text });

            showAlert("Resume imported successfully!", "success");
        } catch (err) {
            console.error(err);
            showAlert(`${err.message}`, "error");
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const resumes = [
        { id: "1", name: "General Resume" },
        { id: "2", name: "Frontend Optimized Resume" },
    ];

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    return (
        <div className="fixed inset-0 flex items-center justify-center bg-transparent backdrop-blur-sm bg-opacity-40 z-50">
            <div className="bg-white w-full max-w-lg p-6 rounded-xl shadow-lg space-y-4 relative">
                {/* Close Button */}
                <button
                    className="absolute top-3 right-3 text-gray-500 hover:text-gray-700"
                    onClick={onClose}
                >
                    ✕
                </button>

                <h2 className="text-xl font-semibold mb-2">Add New Application</h2>

                {/* Company & Role */}
                <div className="flex flex-wrap gap-2">
                    <input
                        name="company"
                        placeholder="Company"
                        value={form.company}
                        onChange={handleChange}
                        className="border p-2 rounded flex-1 min-w-[150px]"
                    />
                    <input
                        name="role"
                        placeholder="Role"
                        value={form.role}
                        onChange={handleChange}
                        className="border p-2 rounded flex-1 min-w-[150px]"
                    />
                </div>

                {/* Date & Location */}
                <div className="flex flex-wrap gap-2">
                    <input
                        type="date"
                        name="appliedDate"
                        value={form.appliedDate}
                        onChange={handleChange}
                        className="border p-2 rounded flex-1 min-w-[150px]"
                    />
                    <input
                        name="location"
                        placeholder="Location"
                        value={form.location}
                        onChange={handleChange}
                        className="border p-2 rounded flex-1 min-w-[150px]"
                    />
                </div>

                {/* Salary */}
                <div className="flex flex-wrap gap-2 items-center">
                    <select
                        name="salaryType"
                        value={form.salaryType}
                        onChange={handleChange}
                        className="border p-2 rounded flex-1 min-w-[150px]"
                    >
                        <option value="fixed">Fixed Salary</option>
                        <option value="range">Salary Range</option>
                    </select>

                    {form.salaryType === "fixed" ? (
                        <input
                            type="number"
                            name="salary"
                            placeholder="Salary"
                            value={form.salary}
                            onChange={handleChange}
                            className="border p-2 rounded flex-1 min-w-[150px]"
                        />
                    ) : (
                        <div className="flex flex-col sm:flex-row gap-2 flex-1">
                            <input
                                type="number"
                                name="salaryMin"
                                placeholder="Min"
                                value={form.salaryMin}
                                onChange={handleChange}
                                className="border p-2 rounded flex-1"
                            />
                            <input
                                type="number"
                                name="salaryMax"
                                placeholder="Max"
                                value={form.salaryMax}
                                onChange={handleChange}
                                className="border p-2 rounded flex-1"
                            />
                        </div>
                    )}
                </div>

                {/* Resume Selector */}
                <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium">Import Resume (.docx)</label>

                    <input
                        type="file"
                        accept=".docx"
                        onChange={handleFileUpload}
                        className="hidden"
                        id="resume-upload"
                    />

                    <label
                        htmlFor="resume-upload"
                        className="cursor-pointer bg-blue-500 text-white px-3 py-2 rounded-lg text-center hover:bg-blue-600"
                    >
                        {loading ? "Uploading..." : "Upload Resume"}
                    </label>

                    {resumeText && (
                        <textarea
                            value={resumeText}
                            readOnly
                            className="border p-2 rounded min-h-[100px] text-sm bg-gray-50"
                        />
                    )}
                </div>

                <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium">Job Description</label>
                    <textarea
                        name="description"
                        value={form.description}
                        onChange={handleChange}
                        placeholder="Paste or write the job description here..."
                        className="border p-2 rounded min-h-[120px] resize-y w-full"
                    />
                </div>

                {/* Status & Save */}
                <div className="flex flex-wrap gap-2 items-center justify-between">
                    <select
                        name="status"
                        value={form.status}
                        onChange={handleChange}
                        className="border p-2 rounded flex-1 min-w-[150px]"
                    >
                        {statuses.map((status) => (
                            <option key={status}>{status}</option>
                        ))}
                    </select>
                    <button
                        onClick={onSave}
                        className="bg-green-500 hover:bg-green-700 text-white px-4 py-2 rounded-lg cursor-pointer"
                    >
                        Save
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ApplicationFormModal;
