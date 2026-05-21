<template>
  <div ref="chartEl" class="chart-wrap" />
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'
import type { ReadingsResponse } from '../types/api'

const props = defineProps<{ data: ReadingsResponse }>()

const chartEl = ref<HTMLElement | null>(null)
let chart: echarts.ECharts | null = null

const PALETTE = [
  '#4f9cf9', '#a78bfa', '#34d399', '#fbbf24',
  '#f87171', '#38bdf8', '#e879f9', '#4ade80',
]

const METRIC_ZH: Record<string, string> = {
  temperature: '温度', humidity: '湿度', co2: 'CO₂', tvoc: 'TVOC',
}

const VALUE_AXIS_BASE = {
  type: 'value' as const,
  axisLine: { show: false },
  axisLabel: { color: '#8892a0' },
}

/** Map metric → yAxis index; axes are built only for metrics present in data. */
function buildYAxes(data: ReadingsResponse) {
  const metrics = new Set(data.series.map(s => s.metric))
  const hasTemp = metrics.has('temperature')
  const hasHum = metrics.has('humidity')
  const hasCo2 = metrics.has('co2')
  const hasTvoc = metrics.has('tvoc')

  const yAxis: NonNullable<echarts.EChartsOption['yAxis']> = []
  const metricIndex: Record<string, number> = {}
  let rightAxisCount = 0

  const pushRightAxis = (name: string) => {
    const offset = rightAxisCount * 52
    rightAxisCount++
    yAxis.push({
      ...VALUE_AXIS_BASE,
      position: 'right',
      name,
      nameTextStyle: { color: '#8892a0', fontSize: 11 },
      offset,
      splitLine: { show: false },
    })
    return yAxis.length - 1
  }

  if (hasTemp) {
    metricIndex.temperature = yAxis.length
    yAxis.push({
      ...VALUE_AXIS_BASE,
      position: 'left',
      name: '°C',
      nameTextStyle: { color: '#8892a0', fontSize: 11 },
      splitLine: { lineStyle: { color: '#2a2d3e' } },
    })
  }

  if (hasHum) {
    metricIndex.humidity = yAxis.length
    const onRight = hasTemp || hasCo2 || hasTvoc
    if (onRight) rightAxisCount++
    yAxis.push({
      ...VALUE_AXIS_BASE,
      position: onRight ? 'right' : 'left',
      name: '%RH',
      nameTextStyle: { color: '#8892a0', fontSize: 11 },
      splitLine: { show: !onRight, lineStyle: { color: '#2a2d3e' } },
    })
  }

  // CO₂(ppm) 与 TVOC(ppb) 量级差大，必须分轴，否则合并查询时 TVOC 会贴在 0 附近看不见
  if (hasCo2) {
    metricIndex.co2 = pushRightAxis('CO₂ ppm')
  }
  if (hasTvoc) {
    metricIndex.tvoc = pushRightAxis('TVOC ppb')
  }

  if (yAxis.length === 0) {
    yAxis.push({ type: 'value' })
  }

  return { yAxis, metricIndex, rightAxisCount }
}

function buildOption(data: ReadingsResponse): echarts.EChartsOption {
  const totalPoints = data.series.reduce((n, s) => n + s.points.length, 0)
  const sparse = totalPoints <= 20
  const { yAxis, metricIndex, rightAxisCount } = buildYAxes(data)

  const series = data.series.map((s, i) => ({
    name: `${s.deviceKey} ${METRIC_ZH[s.metric] ?? s.metric}(${s.unit})`,
    type: 'line' as const,
    smooth: !sparse,
    symbol: sparse ? 'circle' : 'none',
    symbolSize: sparse ? 8 : 4,
    showSymbol: sparse,
    connectNulls: true,
    lineStyle: { width: sparse ? 2 : 2, color: PALETTE[i % PALETTE.length] },
    itemStyle: { color: PALETTE[i % PALETTE.length] },
    data: s.points.map(p => [p.t, p.v]),
    yAxisIndex: metricIndex[s.metric] ?? 0,
  }))

  return {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#1a1d27',
      borderColor: '#2a2d3e',
      textStyle: { color: '#e2e8f0', fontSize: 12 },
      formatter: (params: any) => {
        let html = `<div style="margin-bottom:4px;color:#8892a0">${new Date((params[0] as any).axisValue).toLocaleString()}</div>`
        for (const p of params as any[]) {
          html += `<div>${p.marker}${p.seriesName}: <b>${p.value[1] != null ? (+p.value[1]).toFixed(2) : '—'}</b></div>`
        }
        return html
      },
    },
    legend: {
      textStyle: { color: '#8892a0', fontSize: 11 },
      top: 4,
    },
    grid: {
      left: 56,
      right: rightAxisCount >= 3 ? 120 : rightAxisCount >= 2 ? 88 : rightAxisCount === 1 ? 56 : 24,
      top: 50,
      bottom: 50,
    },
    xAxis: {
      type: 'time' as const,
      min: data.from,
      max: data.to,
      axisLine: { lineStyle: { color: '#2a2d3e' } },
      axisLabel: { color: '#8892a0', fontSize: 11 },
      splitLine: { lineStyle: { color: '#2a2d3e' } },
    },
    yAxis,
    series,
    dataZoom: [
      { type: 'inside' as const, xAxisIndex: 0 },
      {
        type: 'slider' as const,
        xAxisIndex: 0,
        height: 24,
        bottom: 8,
        fillerColor: 'rgba(79,156,249,0.15)',
        borderColor: '#2a2d3e',
        textStyle: { color: '#8892a0' },
      },
    ],
  }
}

function renderChart() {
  if (!chart || !props.data) return
  chart.setOption(buildOption(props.data), true)
}

onMounted(() => {
  if (chartEl.value) {
    chart = echarts.init(chartEl.value, 'dark', { renderer: 'canvas' })
    renderChart()
  }
  window.addEventListener('resize', () => chart?.resize())
})

onUnmounted(() => {
  chart?.dispose()
  window.removeEventListener('resize', () => chart?.resize())
})

watch(() => props.data, renderChart, { deep: true })
</script>

<style scoped>
.chart-wrap { width: 100%; height: 100%; min-height: 300px; }
</style>
