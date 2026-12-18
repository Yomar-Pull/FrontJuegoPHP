import { createBrowserRouter } from 'react-router'
import Aviso from '../pantallas/Aviso.jsx'
import Bienvenida from '../pantallas/Bienvenida.jsx'
import ElegirJuego from '../pantallas/ElegirJuego.jsx'
import EnCurso from '../pantallas/EnCurso.jsx'
import Entrar from '../pantallas/Entrar.jsx'
import Historial from '../pantallas/Historial.jsx'
import Juegos from '../pantallas/Juegos.jsx'
import Partida from '../pantallas/Partida.jsx'
import Repeticion from '../pantallas/Repeticion.jsx'
import Sala from '../pantallas/Sala.jsx'
import Unirse from '../pantallas/Unirse.jsx'
import Base, { Menu } from './Base.jsx'

// Qué pantalla abre cada dirección. ":id" es obligatorio y ":id?" puede faltar.
export const rutas = createBrowserRouter([
    {
        Component: Base,
        hydrateFallbackElement: <main className="espera">CARGANDO...</main>,
        errorElement: <Aviso titulo="ALGO SALIÓ MAL" recargar />,
        children: [
            {
                Component: Bienvenida,
                children: [
                    { path: '/', Component: Menu },
                    { path: '/entrar', Component: Entrar },
                ],
            },
            { path: '/sala/:id?', Component: Sala },
            { path: '/unirse/:codigo?', Component: Unirse },
            { path: '/elegir/:id?', Component: ElegirJuego },
            { path: '/partida/:id', Component: Partida },
            { path: '/partidas', Component: EnCurso },
            { path: '/historial', Component: Historial },
            { path: '/juegos', Component: Juegos },
            // Se carga aparte porque trae Three.js
            { path: '/celebraciones', lazy: async () => ({ Component: (await import('../pantallas/Celebraciones.jsx')).default }) },
            // Para mirar la repetición del gol del futbolín sin jugar
            { path: '/gol', Component: Repeticion },
            { path: '*', element: <Aviso titulo="ESTA PÁGINA NO EXISTE" /> },
        ],
    },
])
