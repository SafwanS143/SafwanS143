// The door's rules, as garaged's own state machine has them
// (docs/state-machine.md and web/src/logic.ts in the garaged repo), driving a
// pretend door. Nothing here talks to the real one.

/** Measured on the real door: 12.3 to 13.4 s, end to end. */
export const TRAVEL_S = 13
/** The simulation runs this much faster. */
export const SPEED = 3
/** One Siri close, measured on December 17, 2026. */
export const HOPS = [
  { id: 'lambda', name: 'Lambda', ms: 57, label: '57 ms' },
  { id: 'mqtt', long: 'AWS', name: 'IoT Core', ms: 93, label: '93 ms' },
  { id: 'pi', long: 'Raspberry', name: 'Pi', ms: 0.3, label: '0.3 ms' },
  { id: 'motion', name: 'Door starts moving', ms: 165, label: '165 ms' },
]

/** The whole press, as measured: from the request to the door starting to move. */
export const TOTAL_MS = 314

export const start = { state: 'OPEN', open: 1, last: 'up' }

/** What one press of the opener's button does, whichever way it was asked. */
export function press(door) {
  switch (door.state) {
    case 'CLOSED':
      return { ...door, state: 'OPENING', last: 'up' }
    case 'OPEN':
      return { ...door, state: 'CLOSING', last: 'down' }
    case 'OPENING':
      return { ...door, state: 'PARTIAL' } // a press stops an opening door
    case 'CLOSING':
      return { ...door, state: 'OPENING', last: 'up' } // but sends a closing one back up
    case 'PARTIAL':
      return door.last === 'up' // and from a stop it goes the other way
        ? { ...door, state: 'CLOSING', last: 'down' }
        : { ...door, state: 'OPENING', last: 'up' }
    default:
      return door
  }
}

/** Move the door on by `seconds` of its own time. */
export function advance(door, seconds) {
  if (door.state === 'OPENING') {
    const open = door.open + seconds / TRAVEL_S
    return open >= 1 ? { ...door, state: 'OPEN', open: 1 } : { ...door, open }
  }
  if (door.state === 'CLOSING') {
    const open = door.open - seconds / TRAVEL_S
    return open <= 0 ? { ...door, state: 'CLOSED', open: 0 } : { ...door, open }
  }
  return door
}

/** Without motion, a press goes straight to where the door would end up. */
export function step(door) {
  const next = press(door)
  if (next.state === 'OPENING') return { ...next, state: 'OPEN', open: 1 }
  if (next.state === 'CLOSING') return { ...next, state: 'CLOSED', open: 0 }
  return next
}

/** What the app shows for each state, in its own words. */
export function view(door) {
  const left = (share) => `About ${Math.max(1, Math.round(share * TRAVEL_S))} s to go`
  switch (door.state) {
    case 'CLOSED':
      return { label: 'Closed', tone: 'teal', icon: 'closed', meta: 'Just now', button: 'Open', kind: 'primary', act: 'up' }
    case 'OPEN':
      return { label: 'Open', tone: 'amber', icon: 'open', meta: 'Just now', button: 'Close', kind: 'primary', act: 'down' }
    case 'OPENING':
      return { label: 'Opening', tone: 'blue', icon: 'up', meta: left(1 - door.open), button: 'Stop', kind: 'neutral', act: 'stop',
        help: 'Stops the door where it is.', progress: door.open }
    case 'CLOSING':
      return { label: 'Closing', tone: 'blue', icon: 'down', meta: left(door.open), button: 'Reverse', kind: 'neutral', act: 'up',
        help: 'Sends the door back up. It can’t stop mid-close.', progress: 1 - door.open }
    default:
      return { label: 'Part-way open', tone: 'amber', icon: 'partial', meta: 'Just now', button: 'Press the button', kind: 'caution', act: 'power',
        help: 'Check the camera first. The door may go up or down.' }
  }
}
