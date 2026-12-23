import * as THREE from 'three'

const STRETCH = {
  62.5: 'extra-condensed', 75: 'condensed', 87.5: 'semi-condensed',
  100: 'normal', 112.5: 'semi-expanded', 125: 'expanded',
}

/**
 * Paint the 3D door from the flat one on the page: same words, same font, same
 * places, so swapping one for the other doesn't move a letter.
 */
export function paintDoor(front, width) {
  const box = front.getBoundingClientRect()
  const scale = width / box.width
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = Math.round(box.height * scale)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#f2e3bc'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#1b2340'
  ctx.textBaseline = 'alphabetic'

  for (const line of front.querySelectorAll('[data-paint]')) {
    const style = getComputedStyle(line)
    const text = style.textTransform === 'uppercase' ? line.textContent.toUpperCase() : line.textContent
    const range = document.createRange()
    range.selectNodeContents(line)
    const at = range.getBoundingClientRect()
    const size = parseFloat(style.fontSize) * scale
    const stretch = STRETCH[parseFloat(style.fontStretch)] ?? 'normal'
    ctx.font = `${style.fontWeight} ${stretch} ${size}px "Archivo Variable"`
    ctx.fontStretch = stretch
    const m = ctx.measureText(text)
    // The range's box runs from the font's ascent to its descent.
    const middle = (at.top + at.height / 2 - box.top) * scale
    const baseline = middle + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2
    // Fit exactly to the width the page gave it, whatever the canvas thinks.
    const fit = (at.width * scale) / m.width
    ctx.save()
    ctx.translate((at.left - box.left) * scale, baseline)
    ctx.scale(fit, 1)
    ctx.fillText(text, 0, 0)
    ctx.restore()
  }

  const map = new THREE.CanvasTexture(canvas)
  map.anisotropy = 8
  map.generateMipmaps = true
  map.minFilter = THREE.LinearMipmapLinearFilter
  return map
}
