import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { writeFileSync, readFileSync, unlinkSync, existsSync } from 'fs'
import { nodePolyfills } from 'vite-plugin-node-polyfills'
import { resolve } from 'path'

// Plugin để tạo 404.html cho GitHub Pages SPA routing
const create404Plugin = () => ({
  name: 'create-404',
  closeBundle() {
    const distPath = resolve(__dirname, 'dist')
    const indexPath = resolve(distPath, 'index.html')
    const notFoundPath = resolve(distPath, '404.html')

    try {
      const indexContent = readFileSync(indexPath, 'utf-8')
      writeFileSync(notFoundPath, indexContent)
      console.log('✅ Created 404.html for GitHub Pages SPA routing')
    } catch (error) {
      console.error('❌ Failed to create 404.html:', error.message)
    }
  }
})

// Plugin xóa 5 file JLPT nguyên khối cũ (~222MB) khỏi dist/ vì app đã chuyển hoàn toàn sang /data/jlpt/chunks/
const pruneLegacyJlptMonolithsPlugin = () => ({
  name: 'prune-legacy-jlpt-monoliths',
  closeBundle() {
    const legacyFiles = ['n1.json', 'n2.json', 'n3.json', 'n4.json', 'n5.json']
    let removed = 0
    for (const file of legacyFiles) {
      const target = resolve(__dirname, 'dist', 'data', 'jlpt', file)
      try {
        if (existsSync(target)) {
          unlinkSync(target)
          removed++
        }
      } catch (_) {}
    }
    if (removed > 0) {
      console.log(`✅ Pruned ${removed} legacy monolithic JLPT files (~222MB) from dist/data/jlpt/`)
    }
  }
})

// Plugin để tạo version.json cho auto-update detection
const createVersionPlugin = () => ({
  name: 'create-version',
  buildStart() {
    const versionData = JSON.stringify({
      version: Date.now().toString(36),
      buildTime: new Date().toISOString()
    })
    // Write to public/ so it's copied to dist/ as-is
    writeFileSync(resolve(__dirname, 'public', 'version.json'), versionData)
    console.log('✅ Generated version.json for update detection')
  }
})

// https://vite.dev/config/
// Base path cho GitHub Pages:
// - Nếu repo là project page (username.github.io/repo-name): đặt base = '/repo-name/'
// - Nếu repo là user page (username.github.io): đặt base = '/'
// - Hoặc dùng relative paths: base = './' (hoạt động với mọi cấu hình, khuyến nghị)
export default defineConfig({
  plugins: [
    react(),
    create404Plugin(),
    pruneLegacyJlptMonolithsPlugin(),
    createVersionPlugin(),
    nodePolyfills({
      include: ['path', 'fs', 'url', 'os', 'util']
    })
  ],
  // Sử dụng absolute paths vì app dùng custom domain (quizki.id.vn) tại root
  // Relative paths ('./') gây lỗi 404 khi GitHub Pages serve 404.html cho SPA routes
  // (vd: /kanji -> 404.html -> ./assets/... -> /kanji/assets/... -> 404!)
  base: '/',
  resolve: {
    alias: {
      '@': resolve(__dirname, './src')
    }
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // Tách các lib lớn để giảm bundle chính
          firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
          recharts: ['recharts'],
          katex: ['katex', 'rehype-katex', 'remark-math'],
          icons: ['lucide-react'],
          react: ['react', 'react-dom'],
        },
      },
    },
    chunkSizeWarningLimit: 900, // nới nhẹ ngưỡng cảnh báo
  },
  server: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    },
    hmr: {
      protocol: 'ws',
      host: 'localhost',
      port: 5173,
    },
    proxy: {
      '/api/jotoba': {
        target: 'https://jotoba.de',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/jotoba/, '/api'),
      },
      '/resource/audio': {
        target: 'https://jotoba.de',
        changeOrigin: true,
      },
      '/api/sepay': {
        target: 'https://my.sepay.vn',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/sepay/, '/userapi'),
      },
    },
  },
})
