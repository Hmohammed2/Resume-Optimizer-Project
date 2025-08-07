import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../components/contexts/AuthContext";
import { useAlert } from "../components/contexts/AlertContext";
import { useEffect } from "react";

const Pricing = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const { showAlert } = useAlert();
    const { pathname } = useLocation();

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);

    const handlePayment = async (subscriptionType) => {
        try {
            const response = await fetch(
                `${import.meta.env.VITE_BACKEND_URL}/api/payments/create-checkout-session`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ userId: user.userId, subscriptionType }),
                }
            );

            if (!response.ok) throw new Error("Server responded with an error");

            const data = await response.json();
            if (data.url) {
                window.location.href = data.url;
            } else {
                showAlert("No URL returned from server");
            }
        } catch (err) {
            console.error(err);
            showAlert("Unable to start the checkout process. Please try again.");
        }
    };

    const plans = [
        {
            name: "Free",
            description:
                "Great for trying out AI resume optimization with limited features.",
            price: 0,
            features: [
                "Optimize up to 3 resumes per month",
                "Basic AI suggestions (up to 75% match score)",
                "Basic keyword check (top 5 keywords)",
                "Download optimized resumes as PDF/DOCX",
            ],
            bgColor: "bg-gray-800",
            hoverColor: "hover:bg-gray-700",
            textColor: "text-white",
            border: "",
            actionText: "Start for Free",
            subscriptionType: "free",
        },
        {
            name: "Pro",
            description:
                "For serious job seekers who want 90%+ job-resume match, full keyword analysis, and unlimited AI optimization.",
            price: 5.99,
            features: [
                "Optimize up to 50 resumes per month",
                "Advanced AI suggestions (90%+ match score)",
                "Full keyword analysis (Top 10 keywords + missing keywords)",
                "Priority access to new AI features",
            ],
            bgColor: "bg-[#D4AF37]",
            hoverColor: "hover:bg-[#B8962E]",
            textColor: "text-white",
            border: "border-2 border-[#D4AF37]",
            actionText: "Upgrade to Pro",
            subscriptionType: "pro",
        },
    ];

    const benefitList = [
        "Monthly Resume Optimizations",
        "Resume-Job Match %",
        "Keyword Analysis",
        "Download Resume (PDF/DOCX)",
    ];

    const benefitsData = {
        Free: ["3 per month", "Up to 75%", "Top 5 keywords only", "Available"],
        Pro: ["50 per month", "90%+ match", "Top 10 + Missing Keywords", "Available"],
    };

    const faqs = [
        {
            question: "Can I cancel my plan?",
            answer: "Yes, you can upgrade or cancel your plan anytime from account settings.",
        },
        {
            question: "Are there any hidden fees?",
            answer: "No, all fees are transparent and listed in the pricing section.",
        },
        {
            question: "Do you offer refunds?",
            answer: "Refunds are offered by first contacting us to review your claim.",
        },
        {
            question: "How is support provided?",
            answer: "Free users have community support, while Pro users have priority email support.",
        },
    ];

    const [openFAQ, setOpenFAQ] = useState(null);
    const toggleFAQ = (index) => setOpenFAQ(openFAQ === index ? null : index);

    return (
        <main className="pt-20 pb-16 min-h-screen overflow-y-auto">
            <div className="flex flex-col items-center justify-start p-6 theme-bg">
                {/* Plans */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-7xl mb-10">
                    {plans
                        .filter((plan) => !(user && plan.subscriptionType === "free"))
                        .map((plan, index) => (
                            <div
                                key={index}
                                className={`relative bg-white rounded-lg shadow-lg p-6 ${plan.border}`}
                            >
                                <h3 className="text-lg font-bold text-gray-800">{plan.name}</h3>
                                <p className="mt-2 text-gray-600">{plan.description}</p>
                                <div className="mt-4">
                                    <p className="text-4xl font-bold text-gray-800">
                                        {plan.price === 0 ? "Free" : `£${plan.price}`}
                                    </p>
                                    {plan.price > 0 && (
                                        <p className="text-sm text-gray-500">per month</p>
                                    )}
                                </div>
                                <ul className="mt-4 space-y-2">
                                    {plan.features.map((feature, featureIndex) => (
                                        <li key={featureIndex} className="flex items-center">
                                            <svg
                                                className="h-5 w-5 text-green-500"
                                                xmlns="http://www.w3.org/2000/svg"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                                stroke="currentColor"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth="2"
                                                    d="M5 13l4 4L19 7"
                                                />
                                            </svg>
                                            <span className="ml-2 text-gray-600">{feature}</span>
                                        </li>
                                    ))}
                                </ul>
                                <button
                                    className={`mt-6 w-full ${plan.bgColor} ${plan.textColor} py-2 px-4 rounded ${plan.hoverColor} cursor-pointer`}
                                    onClick={() => {
                                        if (!user || plan.subscriptionType === "free") {
                                            navigate("/register");
                                        } else {
                                            handlePayment(plan.subscriptionType);
                                        }
                                    }}
                                >
                                    {plan.actionText}
                                </button>
                            </div>
                        ))}
                </div>

                {/* Plan Comparison */}
                <h1 className="text-gray-800 text-2xl py-10 font-bold">Plan Comparison</h1>
                <div className="overflow-x-auto bg-white rounded-lg shadow-lg w-full max-w-7xl">
                    <table className="table-auto w-full border-collapse border border-gray-300">
                        <thead>
                            <tr>
                                <th className="px-4 py-2 border border-gray-300 bg-gray-100">Benefit</th>
                                {Object.keys(benefitsData).map((plan, index) => (
                                    <th
                                        key={index}
                                        className="px-4 py-2 border border-gray-300 bg-gray-100"
                                    >
                                        {plan}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {benefitList.map((benefit, index) => (
                                <tr key={index}>
                                    <td className="px-4 py-2 border border-gray-300">{benefit}</td>
                                    {Object.keys(benefitsData).map((plan, planIndex) => (
                                        <td
                                            key={planIndex}
                                            className="px-4 py-2 border border-gray-300 text-center"
                                        >
                                            {benefitsData[plan][index]}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* FAQs */}
                <h2 className="text-2xl font-bold text-gray-800 py-10">Frequently Asked Questions</h2>
                <div className="bg-white rounded-lg shadow-lg p-6 max-w-7xl w-full">
                    <div className="space-y-4">
                        {faqs.map((faq, index) => (
                            <div key={index} className="border-b border-gray-300 pb-4">
                                <button
                                    className="flex justify-between items-center w-full text-left focus:outline-none"
                                    onClick={() => toggleFAQ(index)}
                                >
                                    <h3 className="text-lg font-semibold text-gray-700">
                                        {faq.question}
                                    </h3>
                                    <span className="text-gray-600">
                                        {openFAQ === index ? "-" : "+"}
                                    </span>
                                </button>
                                {openFAQ === index && (
                                    <p className="text-gray-600 mt-2">{faq.answer}</p>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </main>
    );
};

export default Pricing;
