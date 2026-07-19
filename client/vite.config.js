import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Tailwind v4 plugs straight into Vite — no separate PostCSS or
// tailwind.config.js file needed for a setup this small.
export default defineConfig({
  plugins: [react(), tailwindcss()],
});
