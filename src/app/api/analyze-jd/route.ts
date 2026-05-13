import { NextResponse } from 'next/server'
import { analyzeJobDescription } from '@/lib/claude'

export async function POST(req: Request) {
  const { jd } = await req.json()
  if (!jd) return NextResponse.json({ error: 'No JD provided' }, { status: 400 })

  try {
    const analysis = await analyzeJobDescription(jd)
    return NextResponse.json(analysis)
  } catch (err) {
    console.error('JD analysis error:', err)
    return NextResponse.json({ error: 'Analysis failed' }, { status: 500 })
  }
}
