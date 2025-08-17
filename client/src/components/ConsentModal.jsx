import { useEffect, useState } from "react";

const ConsentModal = ({ isOpen, onClose, onConfirm, title, privacyText }) => {
  const [consent, setConsent] = useState(false);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "auto";
    if (!isOpen) setConsent(false); // reset checkbox when modal closes
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[50]">
      <div className="relative bg-white dark:bg-gray-800 rounded-3xl shadow-2xl w-96 max-w-[90%] p-6 animate-fadeIn scale-95 motion-safe:animate-scaleUp">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition"
          aria-label="Close"
        >
          ✕
        </button>

        {/* Title */}
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white text-center mb-4">
          {title}
        </h2>

        {/* Scrollable Privacy Text */}
        <div className="text-gray-700 dark:text-gray-300 text-sm mb-4 max-h-64 overflow-y-auto p-3 border border-gray-200 rounded-lg">
          {privacyText}
        </div>

        {/* Consent Checkbox */}
        <label className="flex items-center gap-2 mb-4 text-gray-700 dark:text-gray-300">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="w-4 h-4 accent-green-500"
          />
          I consent to my resume being stored according to the privacy policy.
        </label>

        {/* Buttons */}
        <div className="flex justify-center gap-4">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white font-semibold shadow-md transition-all transform hover:scale-105"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={!consent}
            className={`px-5 py-2 rounded-xl bg-gradient-to-r from-green-400 to-green-600 text-white font-semibold shadow-md transition-all transform hover:scale-105 ${
              !consent ? "opacity-50 cursor-not-allowed" : ""
            }`}
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConsentModal;
