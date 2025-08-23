import React, { useEffect, useState } from "react";
import { Plus, CalendarDays, MapPin, Trash2 } from "lucide-react";
import ApplicationFormModal from "./ApplicationFormModal";
import MessageModal from "../MessageModal.jsx";

const BACKEND = import.meta.env.VITE_BACKEND_URL

const ApplicationTracker = () => {
    const [applications, setApplications] = useState([]);
    const [form, setForm] = useState({
        company: "",
        role: "",
        appliedDate: "",
        description: "",
        location: "",
        status: "Applied",
        salaryType: "fixed", // 'fixed' or 'range'
        salary: "", // for fixed
        salaryMin: "", // for range
        salaryMax: "", // for range
        resumeId: "",
    });
    const [showForm, setShowForm] = useState(false);
    const [filter, setFilter] = useState("All");
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [appToDelete, setAppToDelete] = useState(null);

    const statuses = ["Applied", "Interview", "Offer", "Rejected"];
    const filterOptions = ["All", ...statuses];

    useEffect(() => {
        const fetchApplications = async () => {
            try {
                const res = await fetch(`${BACKEND}/api/applications`, {
                    method: "GET",
                    credentials: "include",
                });
                if (!res.ok) throw new Error("Failed to fetch applications");
                const data = await res.json();
                setApplications(data);
            } catch (err) {
                console.error(err);
            }
        };
        fetchApplications();
    }, []);


    const handleAdd = async () => {
        if (!form.company || !form.role) return;

        try {
            const res = await fetch(`${BACKEND}/api/applications`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify(form),
            });
            if (!res.ok) throw new Error("Failed to create application");
            const newApp = await res.json();
            setApplications([...applications, newApp]);
            setForm({
                company: "",
                role: "",
                appliedDate: "",
                description: "",
                location: "",
                salary: "",
                status: "Applied",
                resumeId: "",
            });
            setShowForm(false);
        } catch (err) {
            console.error(err);
        }
    };


    // Update status
    const updateStatus = async (id, newStatus) => {
        try {
            const res = await fetch(`${BACKEND}/api/applications/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ status: newStatus }),
            });
            if (!res.ok) throw new Error("Failed to update status");
            const updatedApp = await res.json();
            setApplications(
                applications.map((app) => (app._id === id ? updatedApp : app))
            );
        } catch (err) {
            console.error(err);
        }
    };

    const deleteApplication = async () => {
        if (!appToDelete) return;

        try {
            const res = await fetch(`${BACKEND}/api/applications/${appToDelete}`, {
                method: "DELETE",
                credentials: "include",
            });
            if (!res.ok) throw new Error("Failed to delete application");
            setApplications(applications.filter((app) => app._id !== appToDelete));
            setDeleteModalOpen(false);
            setAppToDelete(null);
        } catch (err) {
            console.error(err);
        }
    };

    const filteredApps =
        filter === "All"
            ? applications
            : applications.filter((app) => app.status === filter);

    return (
        <div>
            {/* Header */}
            <header className="flex justify-between items-center bg-gray-100 p-4 rounded-lg shadow-md mb-4">
                <p className="font-semibold">Keep track of all of your applications</p>
                <button
                    onClick={() => setShowForm(!showForm)}
                    className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg shadow transition-all"
                >
                    <Plus size={18} />
                    <span className="hidden sm:inline">Add Job</span>
                </button>
            </header>

            {/* Add Job Form */}
            {showForm && (
                <ApplicationFormModal
                    form={form}
                    setForm={setForm}
                    statuses={statuses}
                    onClose={() => setShowForm(false)}
                    onSave={handleAdd}
                />
            )}

            {/* Filter Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-4 w-full">
                {filterOptions.map((option) => {
                    const count =
                        option === "All"
                            ? applications.length
                            : applications.filter((app) => app.status === option).length;

                    return (
                        <button
                            key={option}
                            onClick={() => setFilter(option)}
                            className={`flex flex-col items-center justify-center py-3 rounded-lg shadow transition w-full ${filter === option
                                ? "bg-blue-500 text-white"
                                : "bg-white text-gray-700 border"
                                }`}
                        >
                            <span className="font-semibold">{option}</span>
                            <span className="text-xs opacity-80">{count} jobs</span>
                        </button>
                    );
                })}
            </div>

            {/* Cards Layout */}
            <div className="gap-4 w-full grid grid-cols-1">
                {filteredApps.length === 0 ? (
                    <p className="text-gray-500 col-span-full">No applications found.</p>
                ) : (
                    filteredApps.map((app) => (
                        <div
                            key={app._id}
                            className="relative bg-white p-4 rounded-lg shadow hover:shadow-lg transition-shadow w-full"
                        >

                            {/* Delete Button */}
                            <button
                                onClick={() => {
                                    setAppToDelete(app._id);
                                    setDeleteModalOpen(true);
                                }}
                                className="absolute top-3 right-3 text-red-500 hover:text-red-700"
                                title="Delete Application"
                            >
                                <Trash2 size={18} />
                            </button>

                            {/* Role */}
                            <div className="flex justify-between items-center">
                                <h3 className="text-lg font-bold">{app.role}</h3>
                            </div>
                            {/* Company, Date, Location */}
                            <div className="flex flex-wrap gap-4 text-sm text-gray-600 mt-1">
                                <div className="flex items-center gap-1">
                                    <MapPin size={14} className="text-gray-500" />
                                    <span>{app.company || "No company"}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <CalendarDays size={14} className="text-gray-500" />
                                    <span>{app.appliedDate || "Not specified"}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <MapPin size={14} className="text-gray-500" />
                                    <span>{app.location || "No location"}</span>
                                </div>
                            </div>

                            {/* Salary moved to bottom left */}
                            <div className="mt-3 text-green-600 font-semibold">
                                {app.salaryType === "fixed"
                                    ? `£${app.salary}`
                                    : `£${app.salaryMin}k - £${app.salaryMax}k`}
                            </div>

                            {/* Collapsible Job Description */}
                            {app.description && (
                                <details className="mt-3">
                                    <summary className="cursor-pointer text-sm text-blue-600 hover:underline">
                                        View Job Description
                                    </summary>
                                    <p className="mt-2 text-gray-700 text-sm whitespace-pre-line">
                                        {app.description}
                                    </p>
                                </details>
                            )}

                            {/* Status */}
                            <div className="mt-3 flex justify-end items-center gap-2">
                                <label className="text-sm font-medium">Status:</label>
                                <select
                                    value={app.status}
                                    onChange={(e) => updateStatus(app._id, e.target.value)}
                                    className={`border px-2 py-2 rounded-lg ${app.status === "Applied"
                                        ? "border-blue-400"
                                        : app.status === "Interview"
                                            ? "border-yellow-400"
                                            : app.status === "Offer"
                                                ? "border-green-400"
                                                : "border-red-400"
                                        }`}
                                >
                                    {statuses.map((status) => (
                                        <option key={status}>{status}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    ))
                )}
            </div>
            {/* Delete Confirmation Modal */}
            <MessageModal
                isOpen={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                onConfirm={deleteApplication}
                title="Delete Application"
                text="Are you sure you want to delete this application? This action cannot be undone."
                confirmText="Delete"
            />
        </div>
    );
};

export default ApplicationTracker;
