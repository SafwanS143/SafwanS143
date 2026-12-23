import Backdrop from './scene/Backdrop'
import Nav from './sections/Nav'
import Hero from './sections/Hero'
import Experience from './sections/Experience'
import Garaged from './sections/Garaged'
import Contact from './sections/Contact'

export default function App() {
  return (
    <>
      <a href="#experience" className="skip">Skip to my experience</a>
      <Nav />
      <Backdrop />
      <main>
        <Hero />
        <Experience />
        <Garaged />
        <Contact />
      </main>
    </>
  )
}
