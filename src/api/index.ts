import { http } from './client'
import type {
  DeviceListResponse, DeviceDto,
  ReadingsResponse, CompareResponse,
  SummaryLatestResponse, SummaryRangeResponse,
  MetricsResponse, IngestResponse,
} from '../types/api'

// ── Devices ──────────────────────────────
export const listDevices = (deviceKeys?: string) =>
  http.get<DeviceListResponse>('/api/v1/devices', { params: { deviceKeys } }).then(r => r.data)

export const getDevice = (deviceKey: string) =>
  http.get<DeviceDto>(`/api/v1/devices/${deviceKey}`).then(r => r.data)

// ── Readings ─────────────────────────────
export interface ReadingsParams {
  from: string; to: string
  deviceKeys?: string; metrics?: string
  fields?: string; limit?: number
}
export const getReadings = (p: ReadingsParams) =>
  http.get<ReadingsResponse>('/api/v1/readings', { params: p }).then(r => r.data)

export interface AggregateParams {
  from: string; to: string
  granularity?: string; aggregate?: string
  deviceKeys?: string; metrics?: string
}
export const getReadingsAggregate = (p: AggregateParams) =>
  http.get<ReadingsResponse>('/api/v1/readings/aggregate', { params: p }).then(r => r.data)

export interface CompareParams {
  deviceKey: string
  fromA: string; toA: string
  fromB: string; toB: string
  metrics?: string; aggregate?: string
}
export const compareReadings = (p: CompareParams) =>
  http.get<CompareResponse>('/api/v1/readings/compare', { params: p }).then(r => r.data)

// ── Summary ───────────────────────────────
export const getSummaryLatest = (deviceKeys?: string) =>
  http.get<SummaryLatestResponse>('/api/v1/summary/latest', { params: { deviceKeys } }).then(r => r.data)

export interface RangeParams { from: string; to: string; deviceKeys?: string; metrics?: string }
export const getSummaryRange = (p: RangeParams) =>
  http.get<SummaryRangeResponse>('/api/v1/summary/range', { params: p }).then(r => r.data)

// ── Metrics dict ──────────────────────────
export const getMetrics = () =>
  http.get<MetricsResponse>('/api/v1/metrics').then(r => r.data)

// ── Ingest (debug) ────────────────────────
export const postData = (payload: Record<string, unknown>) =>
  http.post<IngestResponse>('/api/data', payload).then(r => r.data)

// ── Export CSV ────────────────────────────
export const exportCsvUrl = (p: ReadingsParams) => {
  const q = new URLSearchParams()
  Object.entries(p).forEach(([k, v]) => { if (v !== undefined) q.set(k, String(v)) })
  return `/api/v1/export/readings.csv?${q.toString()}`
}
