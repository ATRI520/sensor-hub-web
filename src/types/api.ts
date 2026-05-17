export interface DeviceDto {
  deviceKey: string
  name: string | null
  location: string | null
  firmwareVer: string | null
  createdAt: string
  lastSeenAt: string | null
}

export interface DeviceListResponse {
  devices: DeviceDto[]
}

export interface SeriesPoint {
  t: string
  v: number | null
}

export interface SeriesData {
  deviceKey: string
  metric: string
  field: string
  unit: string
  points: SeriesPoint[]
}

export interface ReadingsResponse {
  from: string
  to: string
  series: SeriesData[]
  nextCursor: string | null
}

export interface LatestMetricValue {
  value: number | null
  field: string
  unit: string
  recordedAt: string
}

export interface DeviceLatestSummary {
  deviceKey: string
  lastSeenAt: string | null
  metrics: Record<string, LatestMetricValue>
}

export interface SummaryLatestResponse {
  generatedAt: string
  devices: DeviceLatestSummary[]
}

export interface RangeSummary {
  deviceKey: string
  metric: string
  unit: string
  min: number | null
  max: number | null
  avg: number | null
  count: number
}

export interface SummaryRangeResponse {
  from: string
  to: string
  summaries: RangeSummary[]
}

export interface PeriodStats {
  from: string
  to: string
  avg: number | null
  min: number | null
  max: number | null
  count: number
}

export interface MetricDelta {
  avg: number | null
  min: number | null
  max: number | null
}

export interface MetricComparison {
  metric: string
  unit: string
  periodA: PeriodStats
  periodB: PeriodStats
  delta: MetricDelta
}

export interface CompareResponse {
  deviceKey: string
  aggregate: string
  comparisons: MetricComparison[]
}

export interface MetricDto {
  code: string
  nameZh: string
  unit: string
  valueType: string
}

export interface MetricsResponse {
  metrics: MetricDto[]
}

export interface IngestResponse {
  ok: boolean
  readingId?: number
  deviceId?: number
  recordedAt?: string
  receivedAt?: string
  error?: string
  message?: string
}
