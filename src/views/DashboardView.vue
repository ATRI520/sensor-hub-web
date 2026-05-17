<template>
  <div class="page">
    <h2>📊 实时总览</h2>

    <div class="row" style="margin-bottom:16px">
      <span class="badge" :class="online ? 'ok' : 'warn'">
        {{ online ? '● 服务在线' : '○ 服务离线' }}
      </span>
      <span style="color:var(--muted);font-size:12px">最后刷新：{{ lastRefresh }}</span>
      <button class="secondary" @click="load">刷新</button>
    </div>

    <div v-if="loading" class="spinner" />
    <div v-else-if="error" class="error-msg">{{ error }}</div>

    <template v-else>
      <div v-for="device in summary?.devices" :key="device.deviceKey" style="margin-bottom:24px">
        <h3>🖥 {{ device.deviceKey }}
          <span style="font-size:11px;color:var(--muted);margin-left:8px">
            最后上报：{{ fmtTime(device.lastSeenAt) }}
          </span>
        </h3>
        <div class="kpi-grid">
          <div
            v-for="(def, code) in METRIC_DEFS"
            :key="code"
            class="card kpi-card"
          >
            <div class="kpi-icon">{{ def.icon }}</div>
            <div class="kpi-value">
              <template v-if="device.metrics[code]">
                {{ fmt(device.metrics[code].value) }}
                <span class="kpi-unit">{{ def.unit }}</span>
              </template>
              <span v-else style="color:var(--muted)">—</span>
            </div>
            <div class="kpi-label">{{ def.label }}</div>
          </div>
        </div>
      </div>

      <div v-if="!summary?.devices?.length" style="color:var(--muted);padding:24px 0">
        暂无设备数据。先让板子 POST /api/data 一次即可自动注册。
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { getSummaryLatest } from '../api'
import type { SummaryLatestResponse } from '../types/api'

const METRIC_DEFS: Record<string, { label: string; unit: string; icon: string }> = {
  temperature: { label: '温度', unit: '°C', icon: '🌡️' },
  humidity:    { label: '湿度', unit: '%RH', icon: '💧' },
  co2:         { label: 'CO₂', unit: 'ppm', icon: '🌫️' },
  tvoc:        { label: 'TVOC', unit: 'ppb', icon: '🧪' },
}

const summary   = ref<SummaryLatestResponse | null>(null)
const loading   = ref(true)
const error     = ref('')
const online    = ref(false)
const lastRefresh = ref('')
let timer: ReturnType<typeof setInterval> | null = null

async function load() {
  loading.value = true
  error.value = ''
  try {
    // Check liveness
    await fetch('/').then(r => { online.value = r.ok })
    summary.value = await getSummaryLatest()
    lastRefresh.value = new Date().toLocaleTimeString()
  } catch (e: any) {
    error.value = e.message
    online.value = false
  } finally {
    loading.value = false
  }
}

function fmt(v: number | null | undefined) {
  if (v == null) return '—'
  return Number(v.toFixed(1)).toString()
}

function fmtTime(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString()
}

onMounted(() => {
  load()
  timer = setInterval(load, 30_000)
})
onUnmounted(() => { if (timer) clearInterval(timer) })
</script>

<style scoped>
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 12px;
}
.kpi-card { text-align: center; padding: 20px 12px; }
.kpi-icon { font-size: 24px; margin-bottom: 8px; }
.kpi-value { font-size: 28px; font-weight: 700; color: var(--accent); }
.kpi-unit { font-size: 14px; color: var(--muted); margin-left: 4px; }
.kpi-label { font-size: 12px; color: var(--muted); margin-top: 4px; }
</style>
