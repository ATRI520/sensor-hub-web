<template>
  <div id="layout">
    <nav class="sidebar">
      <div class="logo">📡 传感器平台</div>
      <router-link to="/" class="nav-item">📊 总览</router-link>
      <router-link to="/chart" class="nav-item">📈 图表</router-link>
      <router-link to="/compare" class="nav-item">⚖️ 对比</router-link>
      <router-link to="/debug" class="nav-item">🛠 调试上报</router-link>
    </nav>
    <main class="content">
      <router-view />
    </main>
  </div>
</template>

<style scoped>
#layout { display: flex; min-height: 100vh; }
.sidebar {
  width: 180px;
  background: var(--surface);
  border-right: 1px solid var(--border);
  padding: 20px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  position: fixed;
  top: 0; left: 0; bottom: 0;
}
.logo {
  font-size: 15px;
  font-weight: 700;
  color: var(--accent);
  padding: 8px 8px 20px;
}
.nav-item {
  display: block;
  padding: 9px 12px;
  border-radius: 8px;
  color: var(--muted);
  font-size: 13px;
  transition: all .15s;
}
.nav-item:hover { background: var(--border); color: var(--text); }
.nav-item.router-link-active { background: var(--border); color: var(--accent); font-weight: 600; }
.content { margin-left: 180px; flex: 1; overflow: auto; }
</style>
