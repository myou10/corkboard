import { defineConfig } from 'vite';

// base './' để web chạy được ở thư mục con trên GitHub Pages
export default defineConfig({
  base: './',
  server: { port: 5180 },
});
