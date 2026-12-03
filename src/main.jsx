import { createRoot } from 'react-dom/client'
import '@fontsource/press-start-2p'
import './estilos.css'
import App from './App.jsx'
import ElegirJuego from './ElegirJuego.jsx'
import Historial from './Historial.jsx'
import Inicio from './Inicio.jsx'
import Sala from './Sala.jsx'
import Unirse from './Unirse.jsx'

// Sin nada es la pantalla de inicio. ?jornada=ID y ?demo abren la partida.
// ?sala es la sala de espera, ?unirse es para elegir oso, ?elegir es para elegir juego
// y ?historial muestra las partidas terminadas
const parametros = new URLSearchParams(location.search)
let pagina = <Inicio />
if (parametros.has('jornada') || (parametros.has('demo') && !parametros.has('inicio'))) pagina = <App />
if (parametros.has('unirse')) pagina = <Unirse />
if (parametros.has('elegir')) pagina = <ElegirJuego />
if (parametros.has('historial')) pagina = <Historial />
if (parametros.has('sala')) pagina = <Sala />

createRoot(document.getElementById('root')).render(pagina)
