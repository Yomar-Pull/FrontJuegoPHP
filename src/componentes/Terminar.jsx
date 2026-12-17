import { useEffect, useRef, useState } from 'react'
import { puntosDe } from './Equipo.jsx'

// Pregunta antes de terminar, porque no se puede deshacer
// "titulo" cambia la pregunta: en el torneo se termina un partido y no la partida entera.
export default function Terminar({ equipos, ganador, terminar, cerrar, titulo = '¿Terminar la partida?' }) {
    const ventana = useRef(null)
    const [enviando, setEnviando] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        const abierta = ventana.current
        abierta.showModal()
        return () => abierta.close()
    }, [])

    async function aceptar() {
        if (enviando) return
        setEnviando(true)
        setError('')
        try {
            await terminar()
        } catch (e) {
            setError(e.message)
            setEnviando(false)
        }
    }

    return (
        <dialog ref={ventana} className="terminar" aria-labelledby="terminar-titulo" onCancel={(e) => { e.preventDefault(); if (!enviando) cerrar() }}>
            <p id="terminar-titulo" className="terminar-titulo">{titulo}</p>
            <ul>
                {equipos.map((equipo) => (
                    <li key={equipo.id} className={equipo === ganador ? 'primero' : ''}>
                        <span>{equipo.nombre}</span>
                        <b>{puntosDe(equipo)}</b>
                    </li>
                ))}
            </ul>
            <p>{ganador ? `Gana ${ganador.nombre}.` : 'Quedan en empate.'} Después no se pueden cambiar los puntos.</p>
            <p className="error" role="alert">{error}</p>
            <div className="terminar-botones">
                <button type="button" onClick={cerrar} disabled={enviando} autoFocus>SEGUIR</button>
                <button type="button" className="si" onClick={aceptar} disabled={enviando}>{enviando ? 'ESPERA...' : 'TERMINAR'}</button>
            </div>
        </dialog>
    )
}
