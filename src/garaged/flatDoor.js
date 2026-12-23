import { DOOR, doorPose } from '../door/pose'

/** The same door from inside, drawn flat, for when there's no WebGL. */
export function drawFlatDoor(canvas, open) {
  const ctx = canvas.getContext('2d')
  const { width: w, height: h } = canvas
  const ow = w * 0.74
  const oh = h * 0.68
  const x = (w - ow) / 2
  const floor = h * 0.86
  const at = (y) => floor - (y / DOOR.H) * oh
  ctx.fillStyle = '#e4e6e1'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#c9cdcb'
  ctx.fillRect(0, floor, w, h - floor)
  ctx.fillStyle = '#2f3f8f'
  ctx.fillRect(x, floor - oh, ow, oh)
  ctx.fillStyle = '#1f2a63'
  ctx.fillRect(x, floor - oh * 0.3, ow, oh * 0.3)
  const { hinges } = doorPose(open)
  for (let i = 0; i < 4; i++) {
    const bottom = at(hinges[i].y)
    const top = at(hinges[i + 1].y)
    ctx.fillStyle = '#d3d6d3'
    ctx.fillRect(x, top, ow, bottom - top)
    ctx.fillStyle = '#8f9698'
    ctx.fillRect(x, bottom - Math.max(1, h / 200), ow, Math.max(1, h / 200))
  }
}
