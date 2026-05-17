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

function buildOption(data: ReadingsResponse): echarts.EChartsOption {
  const totalPoints = data.series.reduce((n, s) => n + s.points.length, 0)
  const sparse = totalPoints <= 20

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
    yAxisIndex: getYAxisIndex(s.metric),
  }))

  // Build up to 2 y-axes (left: temperature/humidity, right: co2/tvoc)
  const leftMetrics  = ['temperature', 'humidity']
  const rightMetrics = ['co2', 'tvoc']
  const hasLeft  = data.series.some(s => leftMetrics.includes(s.metric))
  const hasRight = data.series.some(s => rightMetrics.includes(s.metric))

  const yAxis: NonNullable<echarts.EChartsOption['yAxis']> = [
    ...(hasLeft
      ? [{
          type: 'value' as const,
          position: 'left' as const,
          axisLine: { show: false },
          splitLine: { lineStyle: { color: '#2a2d3e' } },
          axisLabel: { color: '#8892a0' },
        }]
      : []),
    ...(hasRight
      ? [{
          type: 'value' as const,
          position: 'right' as const,
          axisLine: { show: false },
          splitLine: { show: false },
          axisLabel: { color: '#8892a0' },
        }]
      : []),
    ...(!hasLeft && !hasRight ? [{ type: 'value' as const }] : []),
  ]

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
    grid: { left: 50, right: hasRight ? 50 : 20, top: 50, bottom: 50 },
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

function getYAxisIndex(metric: string): number {
  return ['co2', 'tvoc'].includes(metric) ? 1 : 0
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
