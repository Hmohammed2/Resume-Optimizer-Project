import React from "react";

export default function Privacy() {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8 text-gray-900">
      <div className="max-w-4xl mx-auto bg-white shadow-lg rounded-lg p-8 mt-10">
        <h1 className="text-3xl font-bold mb-6">Privacy Policy</h1>
        <p className="text-sm text-gray-500 mb-8">
          Effective Date: 01/08/2025 | Last Updated: 08/08/2025
        </p>

        <section className="space-y-6 text-sm leading-relaxed">
          <p>
            AIElevateCV (“we,” “our,” “us”) values your privacy. This Privacy Policy explains how we collect, use, store, and protect your information when you use our résumé optimization Service.
          </p>

          <h2 className="text-xl font-semibold mt-6">1. Information We Collect</h2>
          <ul className="list-disc list-inside">
            <li>
              Résumé, cover letter, and job description data you provide.
            </li>
            <li>
              Optional metadata such as filenames or preferences for improving your experience.
            </li>
            <li>
              Temporary session data necessary for processing and delivering results.
            </li>
          </ul>

          <h2 className="text-xl font-semibold mt-6">2. How We Use Your Information</h2>
          <ul className="list-disc list-inside">
            <li>To optimize and provide AI-powered résumé and cover letter suggestions.</li>
            <li>To store your data securely if you consent, using AES256 encryption.</li>
            <li>To improve our Service and troubleshoot technical issues.</li>
          </ul>

          <h2 className="text-xl font-semibold mt-6">3. Data Storage & Security</h2>
          <p>
            With your explicit consent, your résumés are stored securely on our servers. We use AES256 encryption to protect your data. We follow industry-standard measures to prevent unauthorized access.
          </p>

          <h2 className="text-xl font-semibold mt-6">4. Data Sharing</h2>
          <p>
            We do not sell, rent, or share your personal information with third parties for marketing purposes. Your data may only be shared with service providers involved in processing, hosting, or securing the Service.
          </p>

          <h2 className="text-xl font-semibold mt-6">5. Your Rights</h2>
          <ul className="list-disc list-inside">
            <li>Access, correct, or delete any stored résumé or profile information.</li>
            <li>Withdraw consent for storage at any time, after which your data will be permanently deleted.</li>
            <li>Contact us with questions or concerns about your privacy.</li>
          </ul>

          <h2 className="text-xl font-semibold mt-6">6. Cookies & Tracking</h2>
          <p>
            Our Service uses minimal session-based cookies only for technical purposes. We do not use cookies for tracking or advertising.
          </p>

          <h2 className="text-xl font-semibold mt-6">7. GDPR Compliance</h2>
          <p>
            We comply with UK GDPR and other applicable data protection laws. Users have the right to request access, correction, or deletion of personal data, and we ensure all data is handled lawfully and securely.
          </p>

          <h2 className="text-xl font-semibold mt-6">8. Changes to this Policy</h2>
          <p>
            We may update this Privacy Policy occasionally. Updates will be posted with a revised effective date.
          </p>

          <h2 className="text-xl font-semibold mt-6">9. Contact Us</h2>
          <p>
            For any privacy-related questions, please contact us at:
            <br />
            <strong>Email:</strong> harambee_developers@hotmail.com
          </p>
        </section>
      </div>
    </div>
  );
}
