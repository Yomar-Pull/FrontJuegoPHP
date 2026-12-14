import { lazy, Suspense, useRef, useState } from 'react'
import { Link } from 'react-router'
import { puntosDe } from './Equipo.jsx'
import { estiloDe } from '../api/juegos.js'
import { colorDeEquipo } from '../juego/dibujos/personajes.js'
import { nuevaPartida } from '../rutas/direcciones.js'

const Lienzo3D = lazy(() => import('../tres/Lienzo3D.jsx'))

const papelitos = Array.from({ length: 48 }, (_, n) => ({
    left: `${(n * 37) % 100}%`,
    background: ['#ffd23f', '#ff5a5f', '#3fe0d0', '#ffffff'][n % 4],
    '--turno': `${((n * 13) % 30) / 10}s`,
    animationDuration: `${2 + (n % 5) * 0.4}s`,
}))

// Uno de cada equipo por vuelta, para que en un empate queden mezclados
const intercalar = (listas) => Array.from({ length: Math.max(0, ...listas.map((l) => l.length)) }, (_, i) => listas.flatMap((l) => l[i] ?? [])).flat()

// La celebración en el ring 3D. Con un ganador celebra su equipo; sin ganador es empate y celebran los que tienen más puntos.
// "espera" son los segundos hasta que se abre, "celebracion" elige una a mano y "children" cambia los botones.
export default function Victoria({ equipos, ganador, juego, numero, espera = 2.2, celebracion, children }) {
    const [abierta, setAbierta] = useState(true)
    const hueco = useRef(null)
    if (!abierta) return null

    const color = (equipo) => colorDeEquipo(equipo.nombre, equipos.indexOf(equipo))
    const osos = (lista) => intercalar(lista.map((equipo) => equipo.participantes.map((p) => ({ nombre: p.nombre, personaje: p.personaje, color: color(equipo) }))))
    const maximo = Math.max(...equipos.map(puntosDe))
    const celebran = ganador ? [ganador] : equipos.filter((e) => puntosDe(e) === maximo)
    const ganan = osos(celebran)
    const marcador = [...equipos].sort((a, b) => puntosDe(b) - puntosDe(a)).map(puntosDe).join(' - ')
    const titulo = ganador ? '¡GANADOR!' : '¡EMPATE!'
    const datos = {
        ganan,
        pierden: osos(equipos.filter((e) => !celebran.includes(e))),
        empate: !ganador,
        fondo: color(celebran[0]).fondo,
        juego: { estilo: estiloDe(juego), variante: juego?.id ?? 0 },
        numero,
        celebracion,
        espera,
    }

    return (
        <div className="victoria-pantalla" role="dialog" aria-label={ganador ? `Ganó ${ganador.nombre}` : 'Empate'} style={{ '--fondo': datos.fondo, '--espera': `${espera}s` }}>
            {ganan.length > 0 && <Suspense fallback={null}><Lienzo3D mundo="victoria" hueco={hueco} datos={datos} /></Suspense>}
            <p className="gana-nombre">{celebran.map((e) => e.nombre).join(' y ')} <span>{marcador}</span></p>
            <p className="gana-texto">
                {[...titulo].map((letra, i) => <b key={i} style={{ '--turno': i }}>{letra}</b>)}
            </p>
            <div ref={hueco} className="hueco-3d" />
            {papelitos.map((estilo, n) => <i key={n} className="papelito" style={estilo} />)}
            <div className="gana-botones">
                {children ?? (
                    <>
                        <button onClick={() => setAbierta(false)}>VER MARCADOR</button>
                        <Link className="boton" to={nuevaPartida}>OTRA PARTIDA</Link>
                    </>
                )}
            </div>
        </div>
    )
}
