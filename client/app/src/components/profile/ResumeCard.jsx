import { ArrowUpRight, Download, Eye, MapPin, Plus, Trash2 } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import { useAlert } from '../contexts/AlertContext'
import { useGamification } from '../contexts/GamificationContext'
import MessageModal from '../MessageModal'
import OutputModal from './OutputModal'

const BACKEND = import.meta.env.VITE_BACKEND_URL

export const ResumeCard = ({ setSelectedTab }) => {

  const { showAlert } = useAlert()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [appToDelete, setAppToDelete] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [previewResume, setPreviewResume] = useState(null);

  // Fetch resumes on mount
  useEffect(() => {
    const fetchResumes = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${BACKEND}/api/resume`, {
          headers: {
            "Content-Type": "application/json",
          },
          method: "GET",
          credentials: "include",
        });
        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.error || "Failed to fetch resumes");
        }
        const data = await res.json();
        // Assuming data is an array of resumes
        setResumes(data.resumes); // <-- use data.resumes, not data
      } catch (err) {
        console.error(err);
        setError(err.message);
        showAlert(err.message, "error");
      } finally {
        setLoading(false);
      }
    };

    fetchResumes();
  }, []);

  const downloadResumePDF = async (output) => {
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
  const deleteResume = async () => {
    if (!appToDelete) return;

    console.log(appToDelete)

    try {
      const res = await fetch(`${BACKEND}/api/resume/${appToDelete}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to delete resume");

      // Remove from state
      setResumes((prev) => prev.filter((r) => r._id !== appToDelete));

      // Close modal + reset
      setDeleteModalOpen(false);
      setAppToDelete(null);
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  console.log(resumes)

  return (
    <>
      {/* Alerts */}
      {error && (
        <div className="mt-4 p-3 bg-red-100 text-red-800 rounded">
          ⚠️ {error.message || error}
        </div>
      )}
      <header className="flex justify-between items-center bg-gray-100 p-4 rounded-lg shadow-md mb-4">
        <p className="font-semibold">Manage your saved outputs</p>
      </header>
      {/* Cards Layout */}
      {resumes.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <p className="mb-2 font-medium">No saved resumes yet</p>
          <p className="text-sm mb-4">
            Optimize a resume and click <span className="font-semibold">Save</span>
            {" "} to view it here.
          </p>
          <button
            onClick={() => setSelectedTab('Resume Optimizion')}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-md"
          >
            Go to Resume Optimization
          </button>
        </div>
      ) : (
        resumes.map((resume) => (
          <div
            key={resume.id}
            className="relative bg-white p-4 rounded-lg shadow w-full mb-4"
          >
            {/* Delete Button */}
            <button
              onClick={() => {
                setAppToDelete(resume.id);   // store the id to delete
                setDeleteModalOpen(true);     // open modal
              }}
              className="absolute top-3 right-3 text-red-500 hover:text-red-700"
            >
              <Trash2 size={18} />
            </button>

            {/* Resume Name */}
            <p className="text-lg font-bold w-full focus:outline-none mb-1" /> {resume.fileName || `Resume ${resume.id}`}<p />
            {/* Uploaded Date */}
            < p className="text-xs text-gray-500 mb-3" >
              Uploaded on: {resume.uploadedAt ? new Date(resume.uploadedAt).toLocaleDateString() : "Unknown"}
            </p >

            {/* Optional: brief text preview */}
            < p className="text-gray-700 text-sm line-clamp-3 mb-6" > {resume.text}</p >

            {/* Footer: Match Score (left) + Buttons (right) */}
            < div className="flex items-center justify-between mt-4" >
              {/* Overall Match Score */}
              < div className="flex flex-col w-1/2" >
                <div className="flex items-center gap-1">
                  <ArrowUpRight size={14} className="text-green-600" />
                  <span className="text-sm font-semibold text-gray-700">
                    Match Score: {resume.matchScore ?? "N/A"}%
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="w-1/2 bg-gray-200 rounded-full h-2 mt-1">
                  <div
                    className="bg-green-500 h-2 rounded-full transition-all"
                    style={{ _id: `${resume.matchScore || 0}%` }}
                  />
                </div>
              </div >

              {/* Preview + Download Buttons */}
              < div className="flex space-x-2" >
                <button
                  onClick={() => setPreviewResume(resume)}
                  className="flex items-center gap-1 bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded-md"
                >
                  <Eye size={16} /> Preview
                </button>

                <button
                  onClick={() => downloadResumePDF(resume)}
                  className="flex items-center gap-1 bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded-md"
                >
                  <Download size={16} /> Download
                </button>
              </div >
            </div >
          </div >
        ))
      )}

      {/* Output Modal */}
      {
        previewResume && (
          <OutputModal
            isOpen={!!previewResume}
            onClose={() => setPreviewResume(null)}
            output={previewResume}
            analysis={previewResume.analysis || null} // optional
          />
        )
      }


      {/* Delete Confirmation Modal */}
      <MessageModal
        isOpen={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false);
          setAppToDelete(null);
        }}
        onConfirm={deleteResume}
        title="Delete Resume"
        text="Are you sure you want to delete this resume? This action cannot be undone."
        confirmText="Delete"
      />
    </>
  )
}
