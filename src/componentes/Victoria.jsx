import { useState } from 'react'
import { Link } from 'react-router'
import { puntosDe } from './Equipo.jsx'
import Personaje from './Personaje.jsx'
import { colorDeEquipo } from '../juego/dibujos/personajes.js'
import { nuevaPartida } from '../rutas/direcciones.js'

const papelitos = Array.from({ length: 48 }, (_, n) => ({
    left: `${(n * 37) % 100}%`,
    background: ['#ffd23f', '#ff5a5f', '#3fe0d0', '#ffffff'][n % 4],
    animationDelay: `${1 + ((n * 13) % 30) / 10}s`,
    animationDuration: `${2 + (n % 5) * 0.4}s`,
}))

// Con un ganador celebra su equipo. Sin ganador es empate y celebran los que tienen más puntos
export default function Victoria({ equipos, ganador }) {
    const [abierta, setAbierta] = useState(true)
    if (!abierta) return null

    const color = (equipo) => colorDeEquipo(equipo.nombre, equipos.indexOf(equipo))
    const maximo = Math.max(...equipos.map(puntosDe))
    const celebran = ganador ? [ganador] : equipos.filter((e) => puntosDe(e) === maximo)
    const campeones = celebran.flatMap((equipo) => equipo.participantes.map((p) => ({ ...p, color: color(equipo) })))
    const [uno, dos] = [color(celebran[0]), color(celebran.at(-1))]
    const marcador = [...equipos].sort((a, b) => puntosDe(b) - puntosDe(a)).map(puntosDe).join(' - ')
    const titulo = ganador ? '¡GANADOR!' : '¡EMPATE!'

    return (
        <div
            className={`victoria-pantalla ${campeones.length > 4 ? 'llena' : ''}`}
            role="dialog"
            aria-label={ganador ? `Ganó ${ganador.nombre}` : 'Empate'}
            style={{ '--cuantos': campeones.length, '--equipo': uno.b, '--equipo2': dos.b, '--fondo': uno.fondo, '--fondo2': dos.fondo }}
        >
            <div className="rayos" />
            <div className="campeones">
                {campeones.map((p, i) => (
                    <div key={p.id} className="campeon" style={{ '--turno': i }}>
                        <Personaje personaje={p.personaje} color={p.color} pasos="golpe salto celebra celebra" desfase={2600 + i * 200} repite />
                        <span>{p.nombre}</span>
                    </div>
                ))}
            </div>
            <p className="gana-nombre">{celebran.map((e) => e.nombre).join(' y ')} <span>{marcador}</span></p>
            <p className="gana-texto">
                {[...titulo].map((letra, i) => <b key={i} style={{ '--turno': i }}>{letra}</b>)}
            </p>
            {papelitos.map((estilo, n) => <i key={n} className="papelito" style={estilo} />)}
            <div className="gana-botones">
                <button onClick={() => setAbierta(false)}>VER MARCADOR</button>
                <Link className="boton" to={nuevaPartida}>OTRA PARTIDA</Link>
            </div>
        </div>
    )
}
