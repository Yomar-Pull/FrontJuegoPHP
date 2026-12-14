import { createRoot } from 'react-dom/client'
import '@fontsource/press-start-2p'
import './estilos.css'
import Partida from './pantallas/Partida.jsx'
import ElegirJuego from './pantallas/ElegirJuego.jsx'
import Entrar from './pantallas/Entrar.jsx'
import Historial from './pantallas/Historial.jsx'
import Inicio from './pantallas/Inicio.jsx'
import Juegos from './pantallas/Juegos.jsx'
import Sala from './pantallas/Sala.jsx'
import Unirse from './pantallas/Unirse.jsx'

// Sin nada es la pantalla de inicio. ?jornada=ID y ?demo abren la partida.
// ?sala es la sala de espera, ?unirse es para elegir oso, ?elegir es para elegir juego
// ?historial muestra las partidas terminadas, ?juegos es el catálogo y ?entrar es la cuenta
const parametros = new URLSearchParams(location.search)
let pagina = <Inicio />
if (parametros.has('jornada') || (parametros.has('demo') && !parametros.has('inicio'))) pagina = <Partida />
if (parametros.has('unirse')) pagina = <Unirse />
if (parametros.has('elegir')) pagina = <ElegirJuego />
if (parametros.has('historial')) pagina = <Historial />
if (parametros.has('sala')) pagina = <Sala />
if (parametros.has('juegos')) pagina = <Juegos />
if (parametros.has('entrar')) pagina = <Entrar />

createRoot(document.getElementById('root')).render(pagina)
