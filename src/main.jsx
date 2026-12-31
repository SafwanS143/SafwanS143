import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App'
import { landOnLink } from './scene/land'
import './index.css'

// The build puts the whole page in index.html; in dev the root starts empty.
const root = document.getElementById('root')
if (root.firstElementChild) hydrateRoot(root, <App />)
else createRoot(root).render(<App />)
landOnLink()
