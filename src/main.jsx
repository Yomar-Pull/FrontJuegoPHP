import { createRoot } from 'react-dom/client'
import '@fontsource/press-start-2p'
import './estilos.css'
import App from './App.jsx'
import ElegirJuego from './ElegirJuego.jsx'
import Sala from './Sala.jsx'
import Unirse from './Unirse.jsx'

// ?sala es la sala de espera, ?unirse es para elegir oso y ?elegir es para elegir juego
const parametros = new URLSearchParams(location.search)
let pagina = <App />
if (parametros.has('unirse')) pagina = <Unirse />
if (parametros.has('elegir')) pagina = <ElegirJuego />
if (parametros.has('sala')) pagina = <Sala />

createRoot(document.getElementById('root')).render(pagina)
