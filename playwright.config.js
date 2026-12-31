import { defineConfig } from '@playwright/test'

// The built page, as it's deployed: `npm run build` first.
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  workers: 5,
  use: {
    baseURL: 'http://localhost:4179',
    // A software WebGL, so the 3D door runs here too.
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 820 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
    { name: 'reduced-motion', use: { viewport: { width: 1440, height: 820 }, contextOptions: { reducedMotion: 'reduce' } } },
    { name: 'no-webgl', use: { viewport: { width: 1440, height: 820 }, launchOptions: { args: ['--disable-gpu', '--disable-3d-apis'] } } },
  ],
  webServer: { command: 'npx vite preview --port 4179 --strictPort', port: 4179, reuseExistingServer: false },
})
