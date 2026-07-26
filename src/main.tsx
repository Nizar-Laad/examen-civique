import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// polices auto-hébergées (offline) ; l'arabe n'est téléchargé par le navigateur
// que si ses glyphes apparaissent, grâce aux unicode-range de @fontsource
import '@fontsource/public-sans/400.css'
import '@fontsource/public-sans/500.css'
import '@fontsource/public-sans/600.css'
import '@fontsource/public-sans/700.css'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import '@fontsource/noto-sans-arabic/400.css'
import '@fontsource/noto-sans-arabic/600.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
