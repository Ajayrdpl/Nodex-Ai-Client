import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from "@tailwindcss/vite"

const REQUIRED_ENV = {
  VITE_API_ORIGIN: { pattern: /^https?:\/\/[^\s/]+\/?$/, example: 'https://api.example.com (without /api)' },
  VITE_USDT_ADDRESS: { pattern: /^0x[0-9a-fA-F]{40}$/, example: '0x... (USDT BEP-20 contract)' },
}

// Stop with a clear message instead of shipping a site that calls the wrong API
function checkEnv(env, command) {
  const problems = Object.entries(REQUIRED_ENV)
    .filter(([key, { pattern }]) => !pattern.test((env[key] || '').trim()))
    .map(([key, { example }]) => `  ${key}=${example}`)
  if (problems.length) {
    throw new Error(`Missing or invalid values in .env (copy .env.example to .env):\n${problems.join('\n')}`)
  }
  if (command === 'build' && /localhost|127\.0\.0\.1/.test(env.VITE_API_ORIGIN)) {
    console.warn(`\nWARNING: this build uses ${env.VITE_API_ORIGIN}. Do not deploy it to the live site.\n`)
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode, command }) => {
  checkEnv(loadEnv(mode, import.meta.dirname, 'VITE_'), command)
  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 1437
    }
  }
})
