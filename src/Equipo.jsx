import { useEffect, useRef, useState } from 'react'
import Personaje from './Personaje.jsx'
import { colorDeEquipo } from './personajes.js'

export const puntosDe = (equipo) => Number(equipo.puntaje?.valor ?? 0)

export default function Equipo({ equipo, turno, gana, terminada, empate, perdio, puntosRival, ocupado, cambiar }) {
    const color = colorDeEquipo(equipo.nombre, turno)
    const puntos = puntosDe(equipo)
    const antes = useRef(puntos)
    const antesRival = useRef(puntosRival)
    const [cambio, setCambio] = useState(null)
    const [baile, setBaile] = useState({ pasos: 'guardia golpe guardia', vez: 0 })

    // Si los puntos cambian, muestra la animación
    useEffect(() => {
        const diferencia = puntos - antes.current
        antes.current = puntos
        if (diferencia === 0) return
        setCambio({ diferencia, id: Date.now() })
        setBaile({ pasos: diferencia > 0 ? 'golpe salto celebra guardia' : 'dano guardia', vez: Date.now() })
        const reloj = setTimeout(() => setCambio(null), 1500)
        return () => clearTimeout(reloj)
    }, [puntos])

    // Si el rival anota, este equipo recibe el golpe
    useEffect(() => {
        const anoto = puntosRival > antesRival.current
        antesRival.current = puntosRival
        if (!anoto) return
        const reloj = setTimeout(() => setBaile({ pasos: 'dano guardia', vez: Date.now() }), 300)
        return () => clearTimeout(reloj)
    }, [puntosRival])

    const pasos = terminada && (gana || empate) ? 'celebra' : perdio ? 'mareo' : baile.pasos
    const animo = cambio ? (cambio.diferencia > 0 ? 'sube' : 'baja') : ''
    const lado = turno % 2 === 0 ? 'izquierda' : 'derecha'

    return (
        <section
            className={`equipo ${lado} ${animo} ${terminada && gana ? 'ganador' : ''}`}
            style={{ '--equipo': color.b, '--fondo': color.fondo }}
        >
            {animo === 'sube' && <div className="estallido" key={cambio.id} />}
            <h2>{equipo.nombre}</h2>
            <div className="puntos">
                <strong key={cambio?.id ?? 'fijo'}>{puntos}</strong>
                {cambio && (
                    <span key={`c${cambio.id}`} className="flotante">
                        {cambio.diferencia > 0 ? '+' : ''}
                        {cambio.diferencia}
                    </span>
                )}
            </div>
            <div className="personas">
                {equipo.participantes.map((p, i) => (
                    <figure key={p.id}>
                        <Personaje personaje={p.personaje} color={color} pasos={pasos} vez={baile.vez} desfase={i * 110} />
                        <figcaption>{p.nombre}</figcaption>
                    </figure>
                ))}
                {equipo.participantes.length === 0 && <p className="vacio">Sin jugadores</p>}
            </div>
            <div className="botones">
                {terminada ? (
                    (gana || empate) && <b className="cartel">{gana ? '¡GANADOR!' : '¡EMPATE!'}</b>
                ) : (
                    <>
                        <button disabled={ocupado || puntos < 1} onClick={() => cambiar(equipo, -1)} aria-label={`Quitar un punto a ${equipo.nombre}`}>-1</button>
                        <button disabled={ocupado} onClick={() => cambiar(equipo, 1)} aria-label={`Sumar un punto a ${equipo.nombre}`}>+1</button>
                    </>
                )}
            </div>
        </section>
    )
}
