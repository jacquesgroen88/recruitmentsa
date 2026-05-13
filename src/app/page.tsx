import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { CheckCircle2, Sparkles, Shield, TrendingUp, Users, BarChart3, ArrowRight } from 'lucide-react'

export default async function HomePage() {
  // Authenticated users go straight to dashboard
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user) redirect('/dashboard')

  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="border-b border-gray-100 bg-white/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-green-700 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">SA</span>
            </div>
            <span className="font-bold text-gray-900 text-lg">SATalentPro</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/auth/sign-in" className="text-sm text-gray-600 hover:text-gray-900">Sign in</Link>
            <Link
              href="/auth/sign-up"
              className="px-4 py-2 bg-green-700 hover:bg-green-800 text-white text-sm font-medium rounded-lg transition-colors"
            >
              Start free trial
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-20 pb-16 text-center">
        <div className="inline-flex items-center gap-2 bg-green-50 text-green-700 text-xs font-semibold px-3 py-1.5 rounded-full mb-6">
          <Sparkles className="w-3.5 h-3.5" />
          Built for South African recruitment agencies
        </div>
        <h1 className="text-5xl font-extrabold text-gray-900 leading-tight mb-5">
          The AI-native ATS built<br />
          <span className="text-green-700">for South Africa</span>
        </h1>
        <p className="text-xl text-gray-500 max-w-2xl mx-auto mb-8">
          POPIA-compliant candidate management, Employment Equity tracking, AI-powered job analysis,
          and pipeline management — all in one platform. 70% cheaper than Vincere or Bullhorn.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Link
            href="/auth/sign-up"
            className="inline-flex items-center gap-2 px-6 py-3 bg-green-700 hover:bg-green-800 text-white font-semibold rounded-xl transition-colors"
          >
            Start 14-day free trial
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/auth/sign-in"
            className="px-6 py-3 border border-gray-200 hover:border-gray-300 text-gray-700 font-medium rounded-xl transition-colors"
          >
            Sign in
          </Link>
        </div>
        <p className="text-sm text-gray-400 mt-3">No credit card required · Cancel anytime</p>
      </section>

      {/* Features */}
      <section className="bg-gray-50 py-16">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">
            Everything you need to place more candidates
          </h2>
          <div className="grid grid-cols-3 gap-6">
            {[
              {
                icon: Sparkles,
                color: 'bg-green-50 text-green-600',
                title: 'AI-Powered Analysis',
                desc: 'Claude AI analyses job descriptions, scores candidates, and generates client-ready summaries in seconds.',
              },
              {
                icon: Shield,
                color: 'bg-blue-50 text-blue-600',
                title: 'POPIA & EE Compliant',
                desc: 'Built-in consent management, automatic data retention tracking, and Employment Equity reporting for every placement.',
              },
              {
                icon: TrendingUp,
                color: 'bg-purple-50 text-purple-600',
                title: 'Pipeline & Revenue',
                desc: 'Visual Kanban pipeline with drag-and-drop. Automatic fee calculations and placement revenue tracking.',
              },
              {
                icon: Users,
                color: 'bg-orange-50 text-orange-600',
                title: 'Candidate CRM',
                desc: 'Manage unlimited candidates with skills, EE groups, salary expectations, and POPIA consent status.',
              },
              {
                icon: BarChart3,
                color: 'bg-teal-50 text-teal-600',
                title: 'Analytics Dashboard',
                desc: 'Time-to-fill, EE placement rates, source ROI, and revenue forecasting — all in real time.',
              },
              {
                icon: CheckCircle2,
                color: 'bg-red-50 text-red-600',
                title: 'SA Job Boards Ready',
                desc: 'Track which candidates came from Pnet, CareerJunction, LinkedIn, or direct approach.',
              },
            ].map((f, i) => {
              const Icon = f.icon
              return (
                <div key={i} className="bg-white rounded-xl border border-gray-200 p-6">
                  <div className={`w-10 h-10 ${f.color} rounded-lg flex items-center justify-center mb-4`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">{f.title}</h3>
                  <p className="text-sm text-gray-500">{f.desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-16">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-gray-900 text-center mb-4">Simple, SA pricing</h2>
          <p className="text-center text-gray-500 mb-12">
            Vincere costs ~R1,620/user/month. Our Agency plan is R500/user/month.
          </p>
          <div className="grid grid-cols-3 gap-5">
            {[
              { plan: 'Solo', price: 'R899', users: '1 user', features: ['5 active jobs', 'Unlimited candidates', 'AI JD analysis', 'Pipeline board', 'EE tracking'] },
              { plan: 'Agency', price: 'R2,499', users: 'Up to 10 users', popular: true, features: ['Unlimited jobs', 'AI candidate scoring', 'Revenue tracking', 'Analytics', 'Priority support'] },
              { plan: 'Scale', price: 'R5,999', users: 'Unlimited users', features: ['Everything in Agency', 'White-label portal', 'API access', 'Dedicated account manager'] },
            ].map((p, i) => (
              <div key={i} className={`rounded-xl border-2 p-6 ${p.popular ? 'border-green-500' : 'border-gray-200'} relative`}>
                {p.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="bg-green-700 text-white text-xs font-semibold px-3 py-1 rounded-full">Most Popular</span>
                  </div>
                )}
                <p className="font-bold text-gray-900 text-lg">{p.plan}</p>
                <div className="flex items-end gap-1 my-2">
                  <span className="text-3xl font-extrabold text-gray-900">{p.price}</span>
                  <span className="text-sm text-gray-400 mb-1">/month</span>
                </div>
                <p className="text-sm text-gray-500 mb-4">{p.users}</p>
                <ul className="space-y-2">
                  {p.features.map((f, j) => (
                    <li key={j} className="flex items-center gap-2 text-sm text-gray-600">
                      <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/auth/sign-up"
                  className={`mt-5 w-full flex items-center justify-center py-2.5 rounded-lg text-sm font-semibold transition-colors ${p.popular ? 'bg-green-700 hover:bg-green-800 text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-800'}`}
                >
                  Start free trial
                </Link>
              </div>
            ))}
          </div>
          <p className="text-center text-sm text-gray-400 mt-6">Annual plans: 20% discount · All prices excl. VAT</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-8">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between text-sm text-gray-400">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-green-700 rounded flex items-center justify-center">
              <span className="text-white font-bold text-xs">SA</span>
            </div>
            <span>SATalentPro — Built in South Africa, for South Africa</span>
          </div>
          <div className="flex gap-5">
            <Link href="/auth/sign-in" className="hover:text-gray-600">Sign in</Link>
            <Link href="/auth/sign-up" className="hover:text-gray-600">Sign up</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
