/**
 * The closed door, flat, in HTML and CSS. It's what the page shows first, what
 * the 3D door is measured and painted from, and the fallback without WebGL.
 */
export default function DoorFront({ name, children }) {
  return (
    <div className="doorfront" data-door={name}>
      <div className="doorfront-panels" aria-hidden="true">
        <i /><i /><i /><i />
      </div>
      {children}
    </div>
  )
}

/** The garage wall, sky and driveway around the flat door. */
export function DuskFlat() {
  return (
    <div className="dusk" aria-hidden="true">
      <div className="dusk-wall" />
    </div>
  )
}
