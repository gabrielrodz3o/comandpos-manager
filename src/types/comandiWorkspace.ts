export interface ComandiScope {
  businessUnitId: number
  activeLocationId: number
  locationIds: number[]
  allowedLocationIds: number[]
  userId: number
  company: string
  rnc: string
  currency: string
  branches: { id: number; name: string }[]
}

export interface ComandiDataset {
  id: string
  title: string
  kind: 'line' | 'bar' | 'table'
  domain: string
  columns: { key: string; label: string; numeric?: boolean }[]
  rows: Record<string, string | number | null>[]
  source: { label: string; path: string; definition: string }
  period: { from: string; to: string }
  scope: { business_unit_id: number; location_ids: number[] }
  coverage: { complete: boolean; row_count: number; generated_at: string; note: string }
}

export interface ComandiResponse {
  conversation_id: string
  answer: string
  artifacts: ComandiDataset[]
  actions: { id: string; summary: string; kind: string; status: string; payload: any; result?: any }[]
  run_id: string
}
