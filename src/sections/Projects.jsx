import { useState } from 'react'
import { projects, repoUrl } from '../data/projects'

export default function Projects() {
  const [open, setOpen] = useState(null)
  return (
    <section id="projects" className="indoors projects" aria-labelledby="projects-title">
      <h2 id="projects-title" className="big">Other things I’ve built</h2>
      <div className="cabinet">
        {projects.map((p, i) => {
          const on = open === p.repo
          return [
            <h3 key={p.repo} className={`drawer${on ? ' drawer-open' : ''}`}>
              <button type="button" aria-expanded={on} aria-controls={`tray-${i}`} onClick={() => setOpen(on ? null : p.repo)}>
                <span className="drawer-card">
                  <strong>{p.name}</strong>
                  <span>{p.line}</span>
                </span>
                <span className="drawer-pull" aria-hidden="true" />
              </button>
            </h3>,
            <div key={`${p.repo}-tray`} id={`tray-${i}`} className={`tray${on ? ' tray-open' : ''}`} inert={!on}>
              <div>
                <div className="tray-in">
                  <p>{p.text}</p>
                  <p className="tray-side">
                    <span>{p.stack}</span>
                    <a className="link" href={repoUrl(p.repo)} target="_blank" rel="noreferrer">{p.name} on GitHub</a>
                  </p>
                </div>
              </div>
            </div>,
          ]
        })}
      </div>
    </section>
  )
}
