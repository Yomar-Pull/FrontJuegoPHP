import { useEffect, useRef, useState } from 'react'
import { cambiosDePuntos } from '../api/api.js'

const hora = (texto) => new Date(texto).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })

// La lista de cambios de puntos: quién, a qué equipo y de cuánto a cuánto. Se actualiza mientras está abierta.
// En billar son las bolas que se perdieron (o se metieron) o volvieron a la mesa. "billar" es el modo: "todos" o "bola8".
export default function Cambios({ jornadaId, billar, equipos, cerrar }) {
    const ventana = useRef(null)
    const [cambios, setCambios] = useState(null)
    const [error, setError] = useState('')

    useEffect(() => {
        const abierta = ventana.current
        abierta.showModal()
        return () => abierta.close()
    }, [])

    useEffect(() => {
        let vigente = true
        async function cargar() {
            try {
                const nuevos = await cambiosDePuntos(jornadaId, billar)
                if (!vigente) return
                setCambios(nuevos)
                setError('')
            } catch (e) {
                if (vigente) setError(e.message)
            }
        }
        cargar()
        const reloj = setInterval(cargar, 3000)
        return () => {
            vigente = false
            clearInterval(reloj)
        }
    }, [jornadaId, billar])

    return (
        <dialog ref={ventana} className="terminar cambios" aria-labelledby="cambios-titulo" onCancel={(e) => { e.preventDefault(); cerrar() }}>
            <p id="cambios-titulo" className="terminar-titulo">Cambios de puntos</p>
            {!cambios && !error && <p>Cargando...</p>}
            {cambios?.length === 0 && <p>Todavía nadie cambió los puntos.</p>}
            {cambios?.length > 0 && (
                <ul>
                    {cambios.map((c) => {
                        const diferencia = c.diferencia ?? c.despues - c.antes
                        return (
                            <li key={c.id}>
                                <span>
                                    {c.equipo ?? equipos.find((e) => e.id === c.equipoId)?.nombre ?? 'Un equipo'}: {c.texto ?? `de ${c.antes} a ${c.despues}`}
                                    <small>{c.quien} · {hora(c.fecha)}</small>
                                </span>
                                <b className={diferencia < 0 ? 'baja' : ''}>{diferencia > 0 ? `+${diferencia}` : diferencia}</b>
                            </li>
                        )
                    })}
                </ul>
            )}
            <p className="error" role="alert">{error}</p>
            <div className="terminar-botones uno">
                <button type="button" onClick={cerrar} autoFocus>CERRAR</button>
            </div>
        </dialog>
    )
}
