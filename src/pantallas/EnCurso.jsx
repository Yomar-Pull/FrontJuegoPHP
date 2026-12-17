import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import Cartel from '../componentes/Cartel.jsx'
import { puntosDe } from '../componentes/Equipo.jsx'
import FondoCiudad from '../componentes/FondoCiudad.jsx'
import { esDemo, marcadorDe, participantesDe, traerEnCurso } from '../api/api.js'
import { estiloDe } from '../api/juegos.js'
import { miRol } from '../api/sesion.js'
import { colorDeEquipo } from '../juego/dibujos/personajes.js'
import { inicio, nuevaPartida, verPartida } from '../rutas/direcciones.js'

const roles = { organiza: 'ENTRAR · ORGANIZAS', juega: 'ENTRAR · JUEGAS AQUÍ', mira: 'VER COMO ESPECTADOR' }

// Todas las partidas que se están jugando ahora
export default function EnCurso() {
    const [partidas, setPartidas] = useState(null)
    const [error, setError] = useState('')

    // Revisa cada 4 segundos si hay partidas nuevas y cómo van los puntos
    useEffect(() => {
        let vigente = true
        async function cargar() {
            try {
                const lista = await traerEnCurso()
                // Si falla el marcador de una, las demás se ven igual. Los inscritos traen el rol de cada persona.
                const completas = await Promise.all(lista.map(async (p) => {
                    const [equipos, inscritos] = await Promise.all([
                        marcadorDe(p.id).catch(() => null),
                        esDemo ? null : participantesDe(p.id).catch(() => null),
                    ])
                    return { ...p, equipos, inscritos }
                }))
                if (!vigente) return
                setPartidas(completas)
                setError('')
            } catch (e) {
                if (vigente) setError(e.message)
            }
        }
        cargar()
        const reloj = setInterval(cargar, 4000)
        return () => {
            vigente = false
            clearInterval(reloj)
        }
    }, [])

    return (
        <main className="historial">
            <FondoCiudad />
            <header>
                <div className="letrero">
                    <h1>Partidas</h1>
                    {partidas?.length > 0 && <p>{partidas.length} en curso</p>}
                </div>
                <nav>
                    <Link className="boton suave" to={inicio}>INICIO</Link>
                    <Link className="boton" to={nuevaPartida}>NUEVA PARTIDA</Link>
                </nav>
            </header>
            {error && <p className="nota" role="alert">{error}</p>}
            {!partidas && !error && <p className="nota">CARGANDO...</p>}
            {partidas?.length === 0 && <p className="nota">Ahora no se está jugando ninguna partida.</p>}
            {partidas?.length > 0 && (
                <ul className="vitrina en-vivo">
                    {partidas.map((partida) => <Partida key={partida.id} {...partida} />)}
                </ul>
            )}
        </main>
    )
}

// Una partida: la carta de su juego, el marcador y con qué rol se entra
function Partida({ id, jornada, juego, equipos, inscritos }) {
    const [activa, setActiva] = useState(false)
    const maximo = Math.max(0, ...(equipos ?? []).map(puntosDe))
    const primeros = equipos?.filter((e) => puntosDe(e) === maximo) ?? []
    const rol = equipos && miRol(id, inscritos ?? equipos.flatMap((e) => e.participantes))

    return (
        <li>
            <Link
                className="partida"
                to={verPartida(id)}
                onMouseEnter={() => setActiva(true)}
                onMouseLeave={() => setActiva(false)}
                onFocus={() => setActiva(true)}
                onBlur={() => setActiva(false)}
            >
                <div className="carta">
                    <Cartel estilo={estiloDe(juego)} variante={juego?.id ?? 0} activo={activa} />
                    <b>{juego?.nombre ?? 'Sin juego'}</b>
                </div>
                <div className="placa">
                    <em className="vivo">EN VIVO</em>
                    <p className="juego">{jornada.nombre}</p>
                    <p>{!equipos ? 'No se pudo cargar el marcador' : primeros.length === 1 ? `Va ganando ${primeros[0].nombre}` : equipos.length ? 'Van empatados' : 'Sin equipos'}</p>
                    <ul className="marcador">
                        {equipos?.map((e, i) => (
                            <li key={e.id} style={{ '--equipo': colorDeEquipo(e.nombre, i).b }}>
                                <b aria-label={`${e.nombre}: ${puntosDe(e)}`}>{puntosDe(e)}</b>
                                <span>{e.participantes.map((p) => p.nombre).join(', ') || 'Sin jugadores'}</span>
                            </li>
                        ))}
                    </ul>
                    {rol && <span className={`rol ${rol}`}>{roles[rol]}</span>}
                </div>
            </Link>
        </li>
    )
}
