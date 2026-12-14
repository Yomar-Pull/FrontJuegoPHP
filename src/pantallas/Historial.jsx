import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import FondoCiudad from '../componentes/FondoCiudad.jsx'
import Personaje from '../componentes/Personaje.jsx'
import Trofeo from '../componentes/Trofeo.jsx'
import { puntosDe } from '../componentes/Equipo.jsx'
import { marcadorDe, traerHistorial } from '../api/api.js'
import { colorDeEquipo } from '../juego/dibujos/personajes.js'
import { inicio, nuevaPartida, verPartida } from '../rutas/direcciones.js'

const POR_PAGINA = 12
const OSOS = 3
const fecha = (texto) => new Date(texto).toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

export default function Historial() {
    const [partidas, setPartidas] = useState(null)
    const [cuantas, setCuantas] = useState(POR_PAGINA)
    const [error, setError] = useState('')
    const [intento, setIntento] = useState(0)

    useEffect(() => {
        let vigente = true
        traerHistorial()
            .then((lista) => { if (vigente) { setPartidas(lista); setError('') } })
            .catch((e) => { if (vigente) setError(e.message) })
        return () => { vigente = false }
    }, [intento])

    return (
        <main className="historial">
            <FondoCiudad />
            <header>
                <div className="letrero">
                    <h1>Historial</h1>
                    {partidas?.length > 0 && <p>{partidas.length === 1 ? '1 partida jugada' : `${partidas.length} partidas jugadas`}</p>}
                </div>
                <nav>
                    <Link className="boton suave" to={inicio}>INICIO</Link>
                    <Link className="boton" to={nuevaPartida}>NUEVA PARTIDA</Link>
                </nav>
            </header>
            {error && (
                <div className="nota" role="alert">
                    <p>{error}</p>
                    <button onClick={() => { setError(''); setIntento(intento + 1) }}>REINTENTAR</button>
                </div>
            )}
            {!partidas && !error && <p className="nota">CARGANDO...</p>}
            {partidas?.length === 0 && <p className="nota">Todavía no hay trofeos. Aparecen aquí cuando termina una partida.</p>}
            {partidas?.length > 0 && (
                <ul className="vitrina">
                    {partidas.slice(0, cuantas).map((partida) => <Repisa key={partida.id} partida={partida} />)}
                </ul>
            )}
            {partidas?.length > cuantas && <button className="mas" onClick={() => setCuantas(cuantas + POR_PAGINA)}>VER MÁS</button>}
        </main>
    )
}

// Una partida en la vitrina
function Repisa({ partida }) {
    const [equipos, setEquipos] = useState(null)
    const [fallo, setFallo] = useState(false)
    const [activa, setActiva] = useState(false)

    useEffect(() => {
        let vigente = true
        marcadorDe(partida.jornada.id)
            .then((lista) => { if (vigente) setEquipos(lista) })
            .catch(() => { if (vigente) setFallo(true) })
        return () => { vigente = false }
    }, [partida])

    const color = (equipo) => colorDeEquipo(equipo.nombre, equipos.indexOf(equipo))
    const ganador = equipos?.find((e) => e.id === partida.ganadorId)
    const maximo = equipos ? Math.max(...equipos.map(puntosDe)) : 0
    const celebran = !equipos ? [] : ganador ? [ganador] : equipos.filter((e) => puntosDe(e) === maximo)
    // Si empataron, aparece al menos un oso de cada equipo
    const turnos = Math.max(0, ...celebran.map((e) => e.participantes.length))
    const osos = Array.from({ length: turnos }, (_, n) => celebran.filter((e) => e.participantes[n]).map((e) => ({ ...e.participantes[n], color: color(e) }))).flat()
    const restantes = osos.length - OSOS

    return (
        <li>
            <Link
                className="repisa"
                to={verPartida(partida.jornada.id)}
                onMouseEnter={() => setActiva(true)}
                onMouseLeave={() => setActiva(false)}
                onFocus={() => setActiva(true)}
                onBlur={() => setActiva(false)}
            >
                <div className="hueco">
                    {celebran.length > 0 && <Trofeo empate={!ganador} colores={celebran.map((e) => color(e).b)} />}
                    {osos.slice(0, OSOS).map((p, i) => (
                        <div key={p.id} className="premiado">
                            <Personaje personaje={p.personaje} color={p.color} pasos={activa ? 'celebra' : 'guardia'} desfase={i * 130} />
                            <span>{p.nombre}</span>
                        </div>
                    ))}
                    {restantes > 0 && <span className="restantes" aria-label={`y ${restantes} más`}>+{restantes}</span>}
                    {fallo && <p>No se pudo cargar</p>}
                </div>
                <div className="placa">
                    <p className="juego">{partida.juego?.nombre ?? 'Sin juego'}</p>
                    {equipos && <p>{ganador ? `Ganó ${ganador.nombre}` : 'Empate'}</p>}
                    {equipos?.length > 0 && (
                        <ul className="marcador">
                            {equipos.map((e) => (
                                <li key={e.id} style={{ '--equipo': color(e).b }}>
                                    <b aria-label={`${e.nombre}: ${puntosDe(e)}`}>{puntosDe(e)}</b>
                                    <span>{e.participantes.map((p) => p.nombre).join(', ') || 'Sin jugadores'}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                    <small>{partida.jornada.nombre}<br />{fecha(partida.fecha)}</small>
                </div>
            </Link>
        </li>
    )
}
