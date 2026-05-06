import api from './api'

export interface TrademarkCheckInput {
  appNames: { appName: string; subtitle?: string }[]
  platform: 'ios' | 'android'
  shortDescs?: string[]
  longDescs?: string[]
  iconUrls?: string[]
  features?: { keywords?: string; imagePath: string }[]
}

export interface TrademarkHit {
  id?: string
  brandName?: string[]
  holder?: string[]
  status?: string
  niceClasses?: number[]
  country?: string
  registrationNumber?: string
  registrationDate?: string
  appId?: string
  title?: string
  developer?: string
  url?: string
  score?: number
  icon?: string
  platform?: string
  matchedKeyword?: string
  reviews?: number
}

export interface SourceRisk {
  source: string
  appName: string
  query: string
  niceClasses: number[]
  riskLevel: 'High' | 'Medium' | 'Low'
  reasoning: string
  hits: TrademarkHit[]
}

export interface ItemRiskResult {
  field: string
  label: string
  overallRisk: 'High' | 'Medium' | 'Low'
  overallReasoning: string
  overallConfidence: number
  sourceRisks: SourceRisk[]
  recommendations: string[]
  keywordRisks?: any[]
}

export interface TrademarkJobStatus {
  jobId?: string
  job_id?: string
  threadId?: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  createdAt?: string
  updatedAt?: string
  result?: { results: ItemRiskResult[] }
  error?: string
}

export async function submitTrademarkCheck(
  tsiId: string,
  input: TrademarkCheckInput
): Promise<{ jobId: string }> {
  const res = await api.post(
    `/api/legal/task/${tsiId}/trademark-check/submit`,
    input
  )
  const data = res.data?.data || res.data
  const jobId = data?.job_id || data?.jobId || tsiId
  return { jobId }
}

export async function pollTrademarkStatus(tsiId: string): Promise<TrademarkJobStatus> {
  const res = await api.get(`/api/legal/task/${tsiId}/trademark-check/status`)
  const data = res.data?.data || res.data
  return data
}
