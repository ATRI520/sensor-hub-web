<template>
  <div class="page">
    <h2>📈 历史图表</h2>

    <div class="card" style="margin-bottom:16px">
      <div class="row">
        <div class="col">
          <label>设备（多选逗号分隔）</label>
          <input v-model="form.deviceKeys" placeholder="全部设备" style="width:160px" />
        </div>
        <div class="col">
          <label>指标</label>
          <select v-model="form.metrics">
            <option value="">全部</option>
            <option value="temperature">温度</option>
            <option value="humidity">湿度</option>
            <option value="co2">CO₂</option>
            <option value="tvoc">TVOC</option>
            <option value="temperature,humidity">温度+湿度</option>
            <option value="co2,tvoc">CO₂+TVOC</option>
          </select>
        </div>
        <div class="col">
          <label>聚合</label>
          <select v-model="form.aggregate">
            <option value="avg">平均值</option>
            <option value="min">最小值</option>
            <option value="max">最大值</option>
          </select>
        </div>
        <div class="col">
          <label>粒度</label>
          <select v-model="form.granularity">
            <option value="minute">分钟</option>
            <option value="hour">小时</option>
            <option value="day">天</option>
          </select>
        </div>
        <div class="col">
          <label>开始时间</label>
          <input type="datetime-local" v-model="form.from" />
        </div>
        <div class="col">
          <label>结束时间</label>
          <input type="datetime-local" v-model="form.to" />
        </div>
        <div class="col" style="justify-content:flex-end">
          <button class="primary" @click="query" :disabled="loading">
            {{ loading ? '查询中…' : '查询' }}
          </button>
        </div>
        <div class="col" style="justify-content:flex-end">
          <a :href="csvUrl" download style="font-size:12px;color:var(--muted)">⬇ 导出CSV</a>
        </div>
      </div>
      <div class="row" style="margin-top:10px;gap:8px">
        <span style="color:var(--muted);font-size:12px">快速选择：</span>
        <button class="secondary" style="padding:3px 10px;font-size:11px" @click="setPreset(1)">近1小时</button>
        <button class="secondary" style="padding:3px 10px;font-size:11px" @click="setPreset(6)">近6小时</button>
        <button class="secondary" style="padding:3px 10px;font-size:11px" @click="setPreset(24)">近24小时</button>
        <button class="secondary" style="padding:3px 10px;font-size:11px" @click="setPreset(168)">近7天</button>
      </div>
    </div>

    <div v-if="loading" class="spinner" />
    <div v-else-if="error" class="error-msg">{{ error }}</div>

    <template v-else>
      <div v-if="!chartData" style="color:var(--muted);padding:20px 0">加载中…</div>
      <template v-else>
        <div v-if="pointCount === 0" class="hint-box">
          查询成功，但该时间范围内没有数据。请先在「调试上报」发送几条数据，或把粒度改为「分钟」、缩短时间范围后再试。
        </div>
        <div v-else class="hint-box ok">
          已加载 {{ pointCount }} 个数据点（{{ chartData.series.length }} 条曲线）
          <span style="margin-left:8px">· {{ seriesSummary }}</span>
          <span v-if="pointCount <= 3" style="margin-left:8px;color:var(--warn)">
            · 数据较少，建议粒度选「分钟」或继续上报
          </span>
        </div>
        <ReadingChart v-if="pointCount > 0" :data="chartData" style="height:420px" />
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { getReadingsAggregate, getReadings, exportCsvUrl } from '../api'
import type { ReadingsResponse } from '../types/api'
import ReadingChart from '../components/ReadingChart.vue'
import { localNowIso, localDateTimeToUtcIso } from '../utils/datetime'

const form = ref({
  deviceKeys: '',
  metrics: 'temperature,humidity',
  aggregate: 'avg',
  granularity: 'hour',
  from: localNowIso(24),
  to: localNowIso(0),
})

const loading   = ref(false)
const error     = ref('')
const chartData = ref<ReadingsResponse | null>(null)

const pointCount = computed(() => {
  if (!chartData.value) return 0
  return chartData.value.series.reduce((n, s) => n + s.points.length, 0)
})

const seriesSummary = computed(() => {
  if (!chartData.value?.series.length) return ''
  return chartData.value.series
    .map(s => `${METRIC_ZH[s.metric] ?? s.metric}:${s.points.length}`)
    .join(' · ')
})

const METRIC_ZH: Record<string, string> = {
  temperature: '温度', humidity: '湿度', co2: 'CO₂', tvoc: 'TVOC',
}

function setPreset(hours: number) {
  const gran = hours <= 2 ? 'minute' : hours <= 48 ? 'hour' : 'day'
  form.value.from = localNowIso(hours)
  form.value.to   = localNowIso(0)
  form.value.granularity = gran
  query()
}

function queryParams() {
  return {
    from: localDateTimeToUtcIso(form.value.from),
    to:   localDateTimeToUtcIso(form.value.to),
    deviceKeys: form.value.deviceKeys || undefined,
    metrics:    form.value.metrics || undefined,
  }
}

async function query() {
  loading.value = true
  error.value = ''
  try {
    const p = queryParams()
    let data = await getReadingsAggregate({
      ...p,
      granularity: form.value.granularity,
      aggregate:   form.value.aggregate,
    })

    const pts = data.series.reduce((n, s) => n + s.points.length, 0)
    const requested = (form.value.metrics || 'temperature,humidity,co2,tvoc')
      .split(',').map(s => s.trim()).filter(Boolean)
    const missingMetric = requested.some(m =>
      !data.series.some(s => s.metric === m && s.points.length > 0),
    )
    // 聚合点太少、或 min/max 某指标无点时，回退到原始明细
    if (pts <= 3 || missingMetric) {
      const raw = await getReadings({
        ...p,
        fields: form.value.aggregate,
        limit: 5000,
      })
      const rawPts = raw.series.reduce((n, s) => n + s.points.length, 0)
      if (rawPts > pts || missingMetric) {
        data = raw
      }
    }

    chartData.value = data
  } catch (e: any) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

const csvUrl = computed(() => exportCsvUrl(queryParams()))

onMounted(() => query())
</script>

<style scoped>
.hint-box {
  font-size: 13px;
  padding: 10px 14px;
  margin-bottom: 12px;
  border-radius: 8px;
  background: #451a03;
  border: 1px solid var(--warn);
  color: var(--warn);
}
.hint-box.ok {
  background: #0c1a2e;
  border-color: var(--accent);
  color: var(--muted);
}
</style>
