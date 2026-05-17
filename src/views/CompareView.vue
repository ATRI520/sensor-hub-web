<template>
  <div class="page">
    <h2>⚖️ 时间段对比</h2>

    <div class="card" style="margin-bottom:16px">
      <div class="row">
        <div class="col">
          <label>设备</label>
          <input v-model="form.deviceKey" placeholder="board-1" style="width:140px" />
        </div>
        <div class="col">
          <label>指标</label>
          <select v-model="form.metrics">
            <option value="">全部</option>
            <option value="temperature">温度</option>
            <option value="humidity">湿度</option>
            <option value="co2">CO₂</option>
            <option value="tvoc">TVOC</option>
          </select>
        </div>
      </div>
      <div class="row" style="margin-top:12px">
        <div class="period-box">
          <div style="color:var(--accent);font-size:12px;margin-bottom:8px">■ 时间段 A</div>
          <div class="row">
            <div class="col"><label>开始</label><input type="datetime-local" v-model="form.fromA" /></div>
            <div class="col"><label>结束</label><input type="datetime-local" v-model="form.toA" /></div>
          </div>
        </div>
        <div class="period-box">
          <div style="color:var(--accent2);font-size:12px;margin-bottom:8px">■ 时间段 B</div>
          <div class="row">
            <div class="col"><label>开始</label><input type="datetime-local" v-model="form.fromB" /></div>
            <div class="col"><label>结束</label><input type="datetime-local" v-model="form.toB" /></div>
          </div>
        </div>
      </div>
      <div class="row" style="margin-top:12px">
        <button class="primary" @click="query" :disabled="loading">
          {{ loading ? '对比中…' : '开始对比' }}
        </button>
      </div>
    </div>

    <div v-if="loading" class="spinner" />
    <div v-else-if="error" class="error-msg">{{ error }}</div>

    <template v-else-if="result">
      <div v-for="cmp in result.comparisons" :key="cmp.metric" class="card" style="margin-bottom:12px">
        <h3>{{ METRIC_NAMES[cmp.metric] ?? cmp.metric }} ({{ cmp.unit }})</h3>
        <table class="cmp-table">
          <thead>
            <tr><th></th><th>时间段 A</th><th>时间段 B</th><th>变化量 (B−A)</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>平均值</td>
              <td>{{ fmt(cmp.periodA.avg) }}</td>
              <td>{{ fmt(cmp.periodB.avg) }}</td>
              <td :class="deltaClass(cmp.delta.avg)">{{ fmtDelta(cmp.delta.avg) }}</td>
            </tr>
            <tr>
              <td>最小值</td>
              <td>{{ fmt(cmp.periodA.min) }}</td>
              <td>{{ fmt(cmp.periodB.min) }}</td>
              <td :class="deltaClass(cmp.delta.min)">{{ fmtDelta(cmp.delta.min) }}</td>
            </tr>
            <tr>
              <td>最大值</td>
              <td>{{ fmt(cmp.periodA.max) }}</td>
              <td>{{ fmt(cmp.periodB.max) }}</td>
              <td :class="deltaClass(cmp.delta.max)">{{ fmtDelta(cmp.delta.max) }}</td>
            </tr>
            <tr>
              <td>样本数</td>
              <td>{{ cmp.periodA.count }}</td>
              <td>{{ cmp.periodB.count }}</td>
              <td>—</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { compareReadings } from '../api'
import type { CompareResponse } from '../types/api'
import { localNowIso, localDateTimeToUtcIso } from '../utils/datetime'

const METRIC_NAMES: Record<string, string> = {
  temperature: '温度', humidity: '湿度', co2: 'CO₂', tvoc: 'TVOC',
}

const form = ref({
  deviceKey: 'board-1',
  metrics: '',
  fromA: localNowIso(48), toA: localNowIso(24),
  fromB: localNowIso(24), toB: localNowIso(0),
})

const loading = ref(false)
const error   = ref('')
const result  = ref<CompareResponse | null>(null)

async function query() {
  if (!form.value.deviceKey) { error.value = '请输入设备 key'; return }
  loading.value = true; error.value = ''
  try {
    result.value = await compareReadings({
      deviceKey: form.value.deviceKey,
      fromA: localDateTimeToUtcIso(form.value.fromA),
      toA:   localDateTimeToUtcIso(form.value.toA),
      fromB: localDateTimeToUtcIso(form.value.fromB),
      toB:   localDateTimeToUtcIso(form.value.toB),
      metrics: form.value.metrics || undefined,
    })
  } catch (e: any) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

const fmt      = (v: number | null | undefined) => v == null ? '—' : v.toFixed(2)
const fmtDelta = (v: number | null | undefined) => v == null ? '—' : (v >= 0 ? '+' : '') + v.toFixed(2)
const deltaClass = (v: number | null | undefined) => {
  if (v == null) return ''
  return v > 0 ? 'up' : v < 0 ? 'down' : ''
}
</script>

<style scoped>
.period-box { background: var(--bg); border: 1px solid var(--border); border-radius: 8px; padding: 12px; }
.cmp-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.cmp-table th, .cmp-table td { padding: 8px 12px; text-align: right; border-bottom: 1px solid var(--border); }
.cmp-table th:first-child, .cmp-table td:first-child { text-align: left; color: var(--muted); }
.up   { color: var(--danger); }
.down { color: var(--success); }
</style>
