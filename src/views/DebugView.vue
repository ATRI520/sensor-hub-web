<template>
  <div class="page">
    <h2>🛠 模拟上报调试</h2>
    <p style="color:var(--muted);margin-bottom:16px;font-size:13px">
      在此手动构造一条上报数据，验证后端入库是否正常（等同于板子发送 POST /api/data）。
    </p>

    <div class="card" style="max-width:560px">
      <div class="form-grid">
        <div class="col">
          <label>deviceId（可选，留空用默认）</label>
          <input v-model="form.deviceId" placeholder="lab-sensor-01" />
        </div>
        <div class="col">
          <label>温度 t (°C)</label>
          <input type="number" step="0.1" v-model.number="form.t" placeholder="25.3" />
        </div>
        <div class="col">
          <label>湿度 rh (%RH)</label>
          <input type="number" step="0.1" v-model.number="form.rh" placeholder="60.1" />
        </div>
        <div class="col">
          <label>CO₂ co2 (ppm)</label>
          <input type="number" v-model.number="form.co2" placeholder="420" />
        </div>
        <div class="col">
          <label>TVOC tvoc (ppb)</label>
          <input type="number" v-model.number="form.tvoc" placeholder="8" />
        </div>
        <div class="col">
          <label>采样数 samples</label>
          <input type="number" v-model.number="form.samples" placeholder="60" />
        </div>
      </div>

      <details style="margin-top:12px">
        <summary style="cursor:pointer;color:var(--muted);font-size:12px">▶ 窗口统计（可选）</summary>
        <div class="form-grid" style="margin-top:10px">
          <div class="col"><label>tMin</label><input type="number" step="0.1" v-model.number="form.tMin" /></div>
          <div class="col"><label>tAvg</label><input type="number" step="0.1" v-model.number="form.tAvg" /></div>
          <div class="col"><label>tMax</label><input type="number" step="0.1" v-model.number="form.tMax" /></div>
          <div class="col"><label>rhMin</label><input type="number" step="0.1" v-model.number="form.rhMin" /></div>
          <div class="col"><label>rhAvg</label><input type="number" step="0.1" v-model.number="form.rhAvg" /></div>
          <div class="col"><label>rhMax</label><input type="number" step="0.1" v-model.number="form.rhMax" /></div>
          <div class="col"><label>co2Min</label><input type="number" v-model.number="form.co2Min" /></div>
          <div class="col"><label>co2Avg</label><input type="number" v-model.number="form.co2Avg" /></div>
          <div class="col"><label>co2Max</label><input type="number" v-model.number="form.co2Max" /></div>
        </div>
      </details>

      <div class="row" style="margin-top:16px;gap:10px">
        <button class="primary" @click="send" :disabled="sending">
          {{ sending ? '发送中…' : '📤 发送上报' }}
        </button>
        <button class="secondary" @click="fillSample">填入示例数据</button>
      </div>

      <!-- Response -->
      <div v-if="response" class="resp-box" :class="response.ok ? 'ok' : 'err'">
        <div style="font-weight:600;margin-bottom:6px">
          {{ response.ok ? '✅ 入库成功' : '❌ 上报失败' }}
        </div>
        <pre>{{ JSON.stringify(response, null, 2) }}</pre>
      </div>
      <div v-if="sendError" class="error-msg" style="margin-top:10px">{{ sendError }}</div>
    </div>

    <!-- Raw JSON preview -->
    <div class="card" style="max-width:560px;margin-top:12px">
      <h3>请求体预览</h3>
      <pre style="font-size:12px;color:var(--muted);overflow:auto">{{ JSON.stringify(cleanPayload, null, 2) }}</pre>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { postData } from '../api'
import type { IngestResponse } from '../types/api'

const form = ref({
  deviceId: '', t: null as number|null, rh: null as number|null,
  co2: null as number|null, tvoc: null as number|null,
  samples: null as number|null,
  tMin: null as number|null, tAvg: null as number|null, tMax: null as number|null,
  rhMin: null as number|null, rhAvg: null as number|null, rhMax: null as number|null,
  co2Min: null as number|null, co2Avg: null as number|null, co2Max: null as number|null,
})

const sending   = ref(false)
const response  = ref<IngestResponse | null>(null)
const sendError = ref('')

const cleanPayload = computed(() => {
  const p: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(form.value)) {
    if (v !== null && v !== '') p[k] = v
  }
  return p
})

async function send() {
  sending.value = true; response.value = null; sendError.value = ''
  try {
    response.value = await postData(cleanPayload.value)
  } catch (e: any) {
    sendError.value = e.message
  } finally {
    sending.value = false
  }
}

function fillSample() {
  Object.assign(form.value, {
    deviceId: 'lab-sensor-01', t: 25.3, rh: 60.1, co2: 420, tvoc: 8,
    samples: 60, tMin: 24.8, tAvg: 25.1, tMax: 25.9,
    rhMin: 58.0, rhAvg: 59.5, rhMax: 62.0,
    co2Min: 380, co2Avg: 405, co2Max: 430,
  })
}
</script>

<style scoped>
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.form-grid input { width: 100%; }
.resp-box { margin-top: 14px; padding: 12px; border-radius: 8px; font-size: 12px; }
.resp-box.ok  { background: #052e16; border: 1px solid var(--success); }
.resp-box.err { background: #450a0a; border: 1px solid var(--danger); }
pre { white-space: pre-wrap; word-break: break-all; }
</style>
