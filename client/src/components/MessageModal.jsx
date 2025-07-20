import { useEffect } from "react";

const MessageModal = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  text,
  confirmText = 'Proceed',
  disableConfirm = false,
}) => {
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : 'auto';
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-[50]">
      <div className="p-6 rounded-2xl shadow-lg w-96 animate-fadeIn bg-white">
        <h2 className="text-xl text-black font-semibold mb-4 text-center">{title}</h2>
        <p className="text-black text-center p-4 whitespace-pre-wrap">{text}</p>
        <div className="flex justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-800 transition"
          >
            Go back
          </button>
          <button
            onClick={onConfirm}
            disabled={disableConfirm}
            className={`px-4 py-2 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-800 transition ${disableConfirm ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default MessageModal;