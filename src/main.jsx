import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import '@fontsource/press-start-2p'
import './estilos.css'
import { rutas } from './rutas/rutas.jsx'

createRoot(document.getElementById('root')).render(<RouterProvider router={rutas} />)
