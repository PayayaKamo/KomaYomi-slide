import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter/index.css'
import './style.css'
import App from './App'
import { registerOffline } from './core/offline'
createRoot(document.getElementById('root')!).render(<App />)
registerOffline()
