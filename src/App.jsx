import Backdrop from './scene/Backdrop'
import Nav from './sections/Nav'
import Hero from './sections/Hero'
import Experience from './sections/Experience'
import Garaged, { GaragedFacts } from './sections/Garaged'
import Projects from './sections/Projects'
import About from './sections/About'
import Contact from './sections/Contact'

export default function App() {
  return (
    <>
      <a href="#experience" className="skip">Skip to my experience</a>
      <Nav />
      <Backdrop />
      <main>
        <Hero />
        <Garaged />
        <Experience />
        <GaragedFacts />
        <Projects />
        <About />
        <Contact />
      </main>
    </>
  )
}
