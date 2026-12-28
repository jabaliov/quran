import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { readFileSync } from 'node:fs';
const v = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;
export default defineConfig({ base: './', server: { port: 5185, strictPort: true }, preview: { port: 5186, strictPort: true, host: '127.0.0.1' }, define: { __VERSION__: JSON.stringify(v) }, build: { target: 'chrome80', assetsInlineLimit: 0 }, plugins: [preact(), { name: 'version', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ v }) }); } }] });
