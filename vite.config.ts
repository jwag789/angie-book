import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base "./" keeps asset paths relative, so the build works at a domain root
// (Vercel) and under a repo path (GitHub Pages) without changes.
export default defineConfig({
  base: './',
  plugins: [react()],
})
