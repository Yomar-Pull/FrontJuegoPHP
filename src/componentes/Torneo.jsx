import { useEffect, useRef } from 'react'
import { puntosDe } from './Equipo.jsx'

// La tabla del torneo de todos contra todos: las posiciones (partidos ganados) y cada partido con su resultado.
// Se actualiza sola, porque la partida consulta la API cada 2 segundos.
export default function Torneo({ equipos, partidos, cerrar }) {
    const ventana = useRef(null)
    const nombre = (id) => equipos.find((e) => e.id === id)?.nombre ?? 'Un equipo'
    const posiciones = [...equipos].sort((a, b) => puntosDe(b) - puntosDe(a))

    useEffect(() => {
        const abierta = ventana.current
        abierta.showModal()
        return () => abierta.close()
    }, [])

    function estado(partido) {
        if (partido.estado === 'en_juego') return 'Jugando ahora'
        if (partido.estado === 'pendiente') return 'Por jugar'
        return partido.ganador_id ? `Ganó ${nombre(partido.ganador_id)}` : 'Empate'
    }

    return (
        <dialog ref={ventana} className="terminar cambios torneo" aria-labelledby="torneo-titulo" onCancel={(e) => { e.preventDefault(); cerrar() }}>
            <p id="torneo-titulo" className="terminar-titulo">Torneo</p>
            <p className="torneo-parte">Partidos ganados</p>
            <ol className="torneo-posiciones">
                {posiciones.map((equipo) => (
                    <li key={equipo.id} className={puntosDe(equipo) === puntosDe(posiciones[0]) ? 'primero' : ''}>
                        <span>{equipo.nombre}</span>
                        <b>{puntosDe(equipo)}</b>
                    </li>
                ))}
            </ol>
            <p className="torneo-parte">Partidos</p>
            <ul>
                {partidos.map((partido) => (
                    <li key={partido.id} className={partido.estado === 'en_juego' ? 'jugando' : ''}>
                        <span>
                            {nombre(partido.equipo_a_id)} <em>vs</em> {nombre(partido.equipo_b_id)}
                            <small>{partido.desempate && 'Desempate · '}{estado(partido)}</small>
                        </span>
                        {partido.estado !== 'pendiente' && <b>{partido.puntos_a} - {partido.puntos_b}</b>}
                    </li>
                ))}
            </ul>
            <div className="terminar-botones uno">
                <button type="button" onClick={cerrar} autoFocus>LISTO</button>
            </div>
        </dialog>
    )
}
