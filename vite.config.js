import { defineConfig } from 'vite';
import { scilly } from '../world/vite.js';

export default defineConfig({ plugins: [scilly({ weighs: 27e6 })] });
