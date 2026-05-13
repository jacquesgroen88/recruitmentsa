import Link from 'next/link'
import { CheckCircle2 } from 'lucide-react'

export default function BillingSuccessPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-10 text-center max-w-md">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="w-8 h-8 text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Payment Successful!</h1>
        <p className="text-gray-500 mb-6">
          Your SATalentPro plan has been activated. You can now access all features.
        </p>
        <Link
          href="/dashboard"
          className="block w-full py-2.5 bg-green-700 hover:bg-green-800 text-white font-semibold rounded-lg transition-colors text-center"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  )
}
