// App.jsx
import { useState } from "react";

// Spinner Component
function Spinner() {
  return (
    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
  );
}

export default function Optimizer() {
  const [resume, setResume] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState(null);
  const [darkMode, setDarkMode] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/optimize/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resume, jobDescription }),
    });
    const data = await res.json();
    setOutput(data);
    setLoading(false);
  };

  return (
    <div className={`${darkMode ? "dark" : ""}`}>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 px-4 py-8 text-gray-900 dark:text-gray-100 transition-colors">
        <div className="max-w-4xl mx-auto space-y-6">
          <p className="text-gray-600 dark:text-gray-400 text-center">
            Paste your resume and job description to get a tailored optimization.
          </p>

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
              className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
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
              <div>
                <h2 className="text-xl font-bold mb-2">Optimized Resume</h2>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border dark:border-gray-700 shadow-sm whitespace-pre-wrap text-sm">
                  {output.optimizedResume}
                </div>
              </div>

              <div>
                <h2 className="text-xl font-bold mb-2">Cover Letter</h2>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border dark:border-gray-700 shadow-sm whitespace-pre-wrap text-sm">
                  {output.coverLetter}
                </div>
              </div>

              <div className="flex gap-4">
                <button className="px-4 py-2 bg-gray-100 dark:bg-gray-700 border rounded hover:bg-gray-200 dark:hover:bg-gray-600">
                  Copy All
                </button>
                <button className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">
                  Download PDF
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


