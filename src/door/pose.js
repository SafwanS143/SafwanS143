// Where every part of a sectional door is, for a given openness.
//
// Track position `s` runs from the floor up the opening (height H), around a
// quarter circle (radius r), then back along the ceiling. z is 0 at the
// opening and negative going into the garage.

export const DOOR = { H: 2.13, r: 0.38, panels: 4 }

/** The point on the track at distance `s` from the floor. */
export function trackPoint(s, { H, r } = DOOR) {
  if (s <= H) return { y: s, z: 0 }
  const bend = (Math.PI * r) / 2
  if (s <= H + bend) {
    const a = (s - H) / r
    return { y: H + r * Math.sin(a), z: -r * (1 - Math.cos(a)) }
  }
  return { y: H + r, z: -(r + s - H - bend) }
}

/** The next hinge up the track, one rigid panel away in a straight line. */
function nextHinge(s, length, door) {
  const a = trackPoint(s, door)
  // The chord is never longer than the track, so the answer is past s + length.
  let lo = s + length
  let hi = s + length * 1.5
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    const b = trackPoint(mid, door)
    if (Math.hypot(b.y - a.y, b.z - a.z) < length) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/**
 * The whole door at `openness` (0 closed, 1 open): hinge points from the
 * bottom edge up, and each panel's bottom hinge and tilt about the x axis.
 */
export function doorPose(openness, door = DOOR) {
  const { H, panels: n } = door
  const length = H / n
  const track = [Math.max(0, openness) * H]
  for (let i = 0; i < n; i++) track.push(nextHinge(track[i], length, door))
  const hinges = track.map((s) => ({ s, ...trackPoint(s, door) }))
  const panels = hinges.slice(0, n).map((a, i) => {
    const b = hinges[i + 1]
    return { y: a.y, z: a.z, tilt: Math.atan2(b.z - a.z, b.y - a.y) }
  })
  return { hinges, panels, length }
}
