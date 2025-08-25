import React, { useState } from "react"
import BillingCard from "../components/profile/BillingCard"
import SecurityCard from "../components/profile/SecurityCard"
import SupportCard from "../components/profile/SupportCard"
import { CreditCard, Shield, HelpCircle } from "lucide-react"

const SETTINGS_TABS = [
  { key: "Account", label: "Account", icon: Shield },
  { key: "Billing", label: "Billing", icon: CreditCard },
  { key: "Support", label: "Support", icon: HelpCircle },
]

export default function Settings() {
  const [activeTab, setActiveTab] = useState("Account")

  const renderTab = () => {
    switch (activeTab) {
      case "Account":
        return <SecurityCard />
      case "Billing":
        return <BillingCard />
      case "Support":
        return <SupportCard />
      default:
        return null
    }
  }

  return (
    <div className="p-6">
      {/* Sub-tabs */}
      <div className="flex gap-2 border-b border-gray-200 mb-6">
        {SETTINGS_TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-lg transition 
              ${
                activeTab === key
                  ? "bg-white border border-b-0 border-gray-200 text-blue-600"
                  : "text-gray-600 hover:text-blue-500"
              }`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="bg-white p-4 border rounded-xl shadow-sm">
        {renderTab()}
      </div>
    </div>
  )
}
