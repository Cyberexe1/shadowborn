// Keep stable rig data and the renderer cacheable across gameplay releases.
export default {
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/\/(portrait|capture|uniform|strike)\.js$/.test(id)) return 'rig'
          if (id.includes('/node_modules/three/build/three.core')) return 'math'
          if (id.includes('/node_modules/three/')) return 'renderer'
        },
      },
    },
  },
}
