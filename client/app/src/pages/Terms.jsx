// Terms.jsx
import React from "react";

export default function Terms() {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8 text-gray-900">
      <div className="max-w-4xl mx-auto bg-white shadow-lg rounded-lg p-8 mt-10">
        <h1 className="text-3xl font-bold mb-6">Terms and Conditions</h1>
        <p className="text-sm text-gray-500 mb-8">
          Effective Date: 01/08/2025 | Last Updated: 08/08/2025
        </p>

        <section className="space-y-6 text-sm leading-relaxed">
          <p>
            Welcome to AIElevateCV (“we,” “our,” “us”). These Terms and
            Conditions (“Terms”) govern your access to and use of our résumé
            optimization tool (the “Service”). By using our Service, you agree
            to these Terms in full.
          </p>

          <h2 className="text-xl font-semibold mt-6">1. Service Description</h2>
          <p>
            Our Service provides AI-powered résumé and cover letter optimization
            based on job descriptions you provide. The process:
          </p>
          <ul className="list-disc list-inside">
            <li>Runs primarily client-side.</li>
            <li>
              Does not permanently store your résumé, job description, or output
              on our servers — any temporary processing is solely to deliver
              results.
            </li>
            <li>
              Offers suggestions for informational purposes only and does not
              guarantee employment or interview outcomes. Results may vary.
            </li>
          </ul>

          <h2 className="text-xl font-semibold mt-6">2. GDPR & Data Protection</h2>
          <p>
            We comply with the UK General Data Protection Regulation (UK GDPR)
            and other applicable data protection laws. In line with this:
          </p>
          <ul className="list-disc list-inside">
            <li>
              We act as a “data processor” only during active use of the Service.
            </li>
            <li>
              We do not build user profiles, sell data, or use your information
              for advertising.
            </li>
            <li>
              You have the right to request deletion of any temporarily stored
              data, though in most cases we do not retain it beyond active
              processing.
            </li>
          </ul>

          <h2 className="text-xl font-semibold mt-6">3. Eligibility</h2>
          <p>
            You must be at least 18 years old or have parental/guardian consent
            to use the Service.
          </p>

          <h2 className="text-xl font-semibold mt-6">4. User Responsibilities</h2>
          <ul className="list-disc list-inside">
            <li>Provide only accurate, lawful, and non-infringing content.</li>
            <li>
              Avoid uploading highly sensitive personal data unrelated to your
              résumé.
            </li>
            <li>Use the Service in compliance with applicable laws.</li>
          </ul>

          <h2 className="text-xl font-semibold mt-6">5. Intellectual Property</h2>
          <p>
            All proprietary algorithms, models, and code are owned by us or our
            licensors. You retain ownership of your uploaded and generated
            content.
          </p>

          <h2 className="text-xl font-semibold mt-6">
            6. Disclaimer of Warranties
          </h2>
          <p>
            The Service is provided “as is” and “as available.” We make no
            warranties regarding the accuracy, completeness, or suitability of
            the optimization for specific purposes.
          </p>

          <h2 className="text-xl font-semibold mt-6">
            7. Limitation of Liability
          </h2>
          <p>
            To the extent permitted by UK law, we are not liable for any
            indirect, incidental, or consequential damages, including missed
            job opportunities.
          </p>

          <h2 className="text-xl font-semibold mt-6">8. Indemnification</h2>
          <p>
            You agree to indemnify us against any claims, damages, or expenses
            arising from your misuse of the Service or breach of these Terms.
          </p>

          <h2 className="text-xl font-semibold mt-6">9. Modifications</h2>
          <p>
            We may update these Terms from time to time. The updated Terms will
            be posted with a revised effective date.
          </p>

          <h2 className="text-xl font-semibold mt-6">10. Governing Law</h2>
          <p>
            These Terms are governed by the laws of England and Wales. Disputes
            shall be subject to the exclusive jurisdiction of the courts of
            England and Wales.
          </p>

          <h2 className="text-xl font-semibold mt-6">11. Contact</h2>
          <p>
            For any questions, please contact us at:
            <br />
            <strong>Email:</strong> harambee_developers@hotmail.com
          </p>
        </section>
      </div>
    </div>
  );
}
