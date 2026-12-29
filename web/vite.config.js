import { fileURLToPath } from 'node:url';
export default { build: { rollupOptions: { input: {
  main: fileURLToPath(new URL('./index.html', import.meta.url)),
  descriptive: fileURLToPath(new URL('./descriptive.html', import.meta.url)),
  matrix: fileURLToPath(new URL('./matrix.html', import.meta.url)),
  alfikMatrix: fileURLToPath(new URL('./alfik-matrix.html', import.meta.url)),
  kangurMatrix: fileURLToPath(new URL('./kangur-matrix.html', import.meta.url)),
  leonMatrix: fileURLToPath(new URL('./leon-matrix.html', import.meta.url)),
  omjMatrix: fileURLToPath(new URL('./omj-matrix.html', import.meta.url)),
  olimpusMatrix: fileURLToPath(new URL('./olimpus-matrix.html', import.meta.url)),
  fenekMatrix: fileURLToPath(new URL('./fenek-matrix.html', import.meta.url))
} } } };
