// Puts the page's content into dist/index.html, so it's readable before (or
// without) any JavaScript.
import { readFile, rm, writeFile } from 'node:fs/promises'

const { render } = await import('../dist-ssr/entry-server.js')
const file = new URL('../dist/index.html', import.meta.url)
const html = await readFile(file, 'utf8')
const empty = '<div id="root"></div>'
if (!html.includes(empty)) throw new Error('dist/index.html has no empty root to fill')
await writeFile(file, html.replace(empty, () => `<div id="root">${render()}</div>`))
await rm(new URL('../dist-ssr', import.meta.url), { recursive: true })
