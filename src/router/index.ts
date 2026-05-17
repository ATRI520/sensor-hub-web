import { createRouter, createWebHistory } from 'vue-router'
import DashboardView from '../views/DashboardView.vue'
import ChartView from '../views/ChartView.vue'
import CompareView from '../views/CompareView.vue'
import DebugView from '../views/DebugView.vue'

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/',        component: DashboardView },
    { path: '/chart',   component: ChartView },
    { path: '/compare', component: CompareView },
    { path: '/debug',   component: DebugView },
  ],
})
