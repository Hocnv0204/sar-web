import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Đường dẫn tương đối để có thể đặt thư mục dist ở bất kỳ đâu.
  base: './',
  plugins: [react()],
  test: { include: ['tests/unit/**/*.test.ts'] },
})
