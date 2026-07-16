import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  // A relative base works when the site is published below a repository path
  // such as https://<user>.github.io/english-pulse/.
  base: mode === 'pages' ? './' : '/',
  // The local media archive is too large for GitHub Pages and is not used by
  // the published official catalog. Keep it available for local development.
  publicDir: mode === 'pages' ? false : 'public',
  // Temporary tooling downloads can contain locked files on Windows. They are
  // not part of the app, so watching them can make the development server exit.
  server: {
    watch: {
      ignored: ['**/tmp/**'],
    },
  },
  plugins: [react()],
}))
