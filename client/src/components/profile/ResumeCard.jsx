import { MapPin, Plus, Trash2 } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import { useAlert } from '../contexts/AlertContext.jsx'
import { useGamification } from '../contexts/GamificationContext.jsx'
import MessageModal from '../MessageModal.jsx'
import OutputModal from './OutputModal.jsx'

const BACKEND = import.meta.env.VITE_BACKEND_URL

export const ResumeCard = () => {

  const { showAlert } = useAlert()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const g = useGamification()
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [appToDelete, setAppToDelete] = useState(null);

  // Delete handler
  const deleteApplication = () => {
    if (!appToDelete) return;

    setResumes((prev) => prev.filter(r => r.id !== appToDelete));
    setAppToDelete(null);
    setDeleteModalOpen(false);
  };
  const [resumes, setResumes] = useState([]);
  const [previewResume, setPreviewResume] = useState(null);

  // Fetch resumes on mount
  useEffect(() => {
    const fetchResumes = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${BACKEND}/api/resume`, {
          credentials: "include",
        });
        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.error || "Failed to fetch resumes");
        }
        const data = await res.json();
        // Assuming data is an array of resumes
        setResumes(data.resumes || []); // <-- use data.resumes, not data
      } catch (err) {
        console.error(err);
        setError(err.message);
        showAlert(err.message, "error");
      } finally {
        setLoading(false);
      }
    };

    fetchResumes();
  }, []); // Empty dependency array ensures this runs once on mount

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

      // Add new resume object
      setResumes((prev) => [
        ...prev,
        {
          id: Date.now(),         // temp unique ID
          text,
          role: "Untitled Role",  // placeholder editable
          company: "",
          location: "",
          status: "Draft",
        }
      ]);
      g.awardXp(10, "Imported resume");
    } catch (err) {
      console.error(err);
      showAlert(`${err.message}`, "error")
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <>
      {/* Alerts */}
      {error && (
        <div className="mt-4 p-3 bg-red-100 text-red-800 rounded">
          ⚠️ {error.message || error}
        </div>
      )}
      <header className="flex justify-between items-center bg-gray-100 p-4 rounded-lg shadow-md mb-4">
        <p className="font-semibold">Manage your saved resumes</p>
        <label
          htmlFor="resume-upload"
          className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 
             text-white px-4 py-2 rounded-lg shadow transition-all cursor-pointer"
        >
          <Plus size={18} />
          <span className="hidden sm:inline">Import Resume</span>
        </label>

        <input
          id="resume-upload"
          type="file"
          accept=".docx"
          onChange={handleFileUpload}
          className="hidden"
        />
      </header>
      {/* Cards Layout */}
      {resumes.length === 0 ? (
        <p className="text-gray-500">No resumes found.</p>
      ) : (
        resumes.map((resume) => (
          <div key={resume.id} className="relative bg-white p-4 rounded-lg shadow w-full mb-4">

            {/* Delete Button */}
            <button
              onClick={() => setResumes(prev => prev.filter(r => r.id !== resume.id))}
              className="absolute top-3 right-3 text-red-500 hover:text-red-700"
            >
              <Trash2 size={18} />
            </button>

            {/* Editable Resume Name */}
            <input
              type="text"
              value={resume.name || `Resume ${resume.id}`}
              onChange={(e) =>
                setResumes(prev =>
                  prev.map(r => r.id === resume.id ? { ...r, name: e.target.value } : r)
                )
              }
              placeholder="Resume Name"
              className="text-lg font-bold w-full focus:outline-none mb-2 border-b border-gray-300"
            />

            {/* Preview Button */}
            <button
              onClick={() => setPreviewResume(resume)}
              className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded-md mb-3"
            >
              Preview
            </button>

            {/* Optional: brief text preview */}
            <p className="text-gray-700 text-sm line-clamp-3">{resume.text}</p>

            {/* Save Button */}
            <button
              onClick={() => {
                fetch(`${BACKEND}/api/resume/save`, {
                  credentials: "include",
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ resumes }),
                })
                  .then(res => {
                    if (!res.ok) throw new Error("Failed to save resumes");
                    showAlert("Resumes saved successfully!", "success");
                  })
                  .catch(err => {
                    console.error(err);
                    showAlert(err.message, "error");
                  });
              }}
              className="absolute bottom-3 right-2 bg-green-600 hover:bg-green-700 text-white font-semibold px-4 py-2 rounded-lg shadow-lg transition transform hover:scale-105"
            >
              Save
            </button>
          </div>
        ))

      )}


      {/* Output Modal */}
      {previewResume && (
        <OutputModal
          isOpen={!!previewResume}
          onClose={() => setPreviewResume(null)}
          output={previewResume}
          analysis={previewResume.analysis || null}          // optional, if you have it
        />
      )}

      {/* Delete Confirmation Modal */}
      <MessageModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={deleteApplication}
        title="Delete Application"
        text="Are you sure you want to delete this application? This action cannot be undone."
        confirmText="Delete"
      />
    </>
  )
}
