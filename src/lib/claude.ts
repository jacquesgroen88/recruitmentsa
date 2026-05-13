import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

const SYSTEM_PROMPT = `You are an expert South African recruitment specialist AI assistant embedded in SATalentPro —
a recruitment management platform for South African agencies and in-house HR teams.

You understand:
- SA labour law (LRA, BCEA, Employment Equity Act, POPIA)
- SA job market dynamics (Pnet, CareerJunction, LinkedIn SA)
- B-BBEE and Employment Equity compliance requirements
- SA salary benchmarks by role, seniority, and geography
- Full-cycle recruitment: sourcing, screening, interviewing, placing, onboarding

Always give SA-specific, actionable advice. Reference ZAR for salaries. Be direct and commercially focused.`

export async function scoreCandidateAgainstRole(
  candidateCV: string,
  jobDescription: string,
  eeTargets?: { designatedGroup?: string; level?: string }
): Promise<{ score: number; summary: string; strengths: string[]; gaps: string[]; eeNote?: string }> {
  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Score this candidate against the job description. Return valid JSON only.

JOB DESCRIPTION:
${jobDescription}

CANDIDATE CV:
${candidateCV}

${eeTargets ? `EE CONTEXT: Client has an EE target for ${eeTargets.designatedGroup} at ${eeTargets.level} level.` : ''}

Return JSON: { "score": 0-100, "summary": "2-3 sentence summary", "strengths": ["strength1", "strength2"], "gaps": ["gap1"], "eeNote": "optional EE context note" }`,
      },
    ],
  })

  const text = message.content[0].type === 'text' ? message.content[0].text : ''
  const jsonMatch = text.match(/\{[\s\S]*\}/)
  if (!jsonMatch) throw new Error('Claude did not return valid JSON')
  return JSON.parse(jsonMatch[0])
}

export async function generateCandidateSummary(
  candidateData: {
    name: string
    cv: string
    videoTranscript?: string
    interviewNotes?: string
    score: number
  },
  jobTitle: string
): Promise<string> {
  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 512,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Write a concise 3-paragraph candidate summary for a client shortlist.
Candidate: ${candidateData.name} | Role: ${jobTitle} | Match Score: ${candidateData.score}/100

CV HIGHLIGHTS:
${candidateData.cv.substring(0, 2000)}

${candidateData.videoTranscript ? `VIDEO SCREEN NOTES:\n${candidateData.videoTranscript}` : ''}
${candidateData.interviewNotes ? `INTERVIEW NOTES:\n${candidateData.interviewNotes}` : ''}

Format: Para 1 = experience summary. Para 2 = key strengths for this role. Para 3 = any gaps and why still recommended.`,
      },
    ],
  })

  return message.content[0].type === 'text' ? message.content[0].text : ''
}

export async function analyzeJobDescription(jd: string): Promise<{
  title: string
  level: string
  mustHaves: string[]
  niceToHaves: string[]
  salaryBenchmark: string
  eeConsiderations: string
}> {
  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Analyse this job description for a South African role. Return valid JSON only.

JOB DESCRIPTION:
${jd}

Return JSON: {
  "title": "standardised job title",
  "level": "Junior|Mid|Senior|Management|Executive",
  "mustHaves": ["requirement1", "requirement2"],
  "niceToHaves": ["nice1"],
  "salaryBenchmark": "R[min] - R[max] CTC per month based on SA market",
  "eeConsiderations": "Which designated groups are typically underrepresented at this level in SA?"
}`,
      },
    ],
  })

  const text = message.content[0].type === 'text' ? message.content[0].text : ''
  const jsonMatch = text.match(/\{[\s\S]*\}/)
  if (!jsonMatch) throw new Error('Claude did not return valid JSON')
  return JSON.parse(jsonMatch[0])
}

export async function generateInterviewQuestions(
  jobTitle: string,
  level: string,
  competencies: string[]
): Promise<{ behavioral: string[]; technical: string[]; situational: string[] }> {
  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Generate SA-context interview questions for: ${jobTitle} (${level} level).
Key competencies: ${competencies.join(', ')}

Return valid JSON: {
  "behavioral": ["STAR question 1", "STAR question 2", "STAR question 3"],
  "technical": ["technical q1", "technical q2"],
  "situational": ["situation q1", "situation q2"]
}`,
      },
    ],
  })

  const text = message.content[0].type === 'text' ? message.content[0].text : ''
  const jsonMatch = text.match(/\{[\s\S]*\}/)
  if (!jsonMatch) throw new Error('Claude did not return valid JSON')
  return JSON.parse(jsonMatch[0])
}
