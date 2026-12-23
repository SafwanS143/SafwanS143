// Puts the page's content and styles into dist/index.html, so it's readable before (or
// without) any JavaScript.
import { readFile, rm, writeFile } from 'node:fs/promises'

const { render } = await import('../dist-ssr/entry-server.js')
const file = new URL('../dist/index.html', import.meta.url)
const html = await readFile(file, 'utf8')
const empty = '<div id="root"></div>'
if (!html.includes(empty)) throw new Error('dist/index.html has no empty root to fill')
// The stylesheet is small, so it goes in the page too and saves a round trip.
const link = html.match(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/)
if (!link) throw new Error('dist/index.html has no stylesheet to inline')
const css = await readFile(new URL(`../dist${link[1]}`, import.meta.url), 'utf8')
await writeFile(
  file,
  html.replace(link[0], () => `<style>${css}</style>`).replace(empty, () => `<div id="root">${render()}</div>`),
)
await rm(new URL('../dist-ssr', import.meta.url), { recursive: true })
