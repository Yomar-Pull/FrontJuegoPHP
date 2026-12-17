import { useEffect, useRef, useState } from 'react'
import { cambiarPermiso } from '../api/api.js'

// Quien organiza decide quién anota puntos. Quien se unió sin cuenta no puede anotar, porque no se sabría quién cambió el punto.
export default function Permisos({ jornadaId, inscritos, actualizar, cerrar }) {
    const ventana = useRef(null)
    const [cambiando, setCambiando] = useState(null)
    const [error, setError] = useState('')
    const jugadores = inscritos.filter((p) => p.pivot?.rol !== 'organizador')

    useEffect(() => {
        const abierta = ventana.current
        abierta.showModal()
        return () => abierta.close()
    }, [])

    async function cambiar(persona, puede) {
        setCambiando(persona.id)
        setError('')
        try {
            await cambiarPermiso(jornadaId, persona.id, puede)
            await actualizar()
        } catch (e) {
            setError(e.message)
        }
        setCambiando(null)
    }

    return (
        <dialog ref={ventana} className="terminar cambios permisos" aria-labelledby="permisos-titulo" onCancel={(e) => { e.preventDefault(); cerrar() }}>
            <p id="permisos-titulo" className="terminar-titulo">Quién anota puntos</p>
            <p>Quien organiza siempre puede anotar.</p>
            {jugadores.length === 0 && <p>No hay más personas en esta partida.</p>}
            {jugadores.length > 0 && (
                <ul>
                    {jugadores.map((persona) => {
                        const puede = Boolean(Number(persona.pivot?.puede_puntuar))
                        return (
                            <li key={persona.id}>
                                <span>
                                    {persona.nombre}
                                    <small>{!persona.user_id ? 'Se unió sin cuenta' : puede ? 'Puede anotar' : 'Solo mira los puntos'}</small>
                                </span>
                                {persona.user_id ? (
                                    <button
                                        type="button"
                                        className={puede ? 'si-anota' : 'no-anota'}
                                        aria-pressed={puede}
                                        aria-label={`${persona.nombre} anota puntos`}
                                        disabled={cambiando !== null}
                                        onClick={() => cambiar(persona, !puede)}
                                    >
                                        {cambiando === persona.id ? '...' : puede ? 'ANOTA' : 'NO ANOTA'}
                                    </button>
                                ) : <b className="sin-cuenta">NO ANOTA</b>}
                            </li>
                        )
                    })}
                </ul>
            )}
            <p className="error" role="alert">{error}</p>
            <div className="terminar-botones uno">
                <button type="button" onClick={cerrar} autoFocus>LISTO</button>
            </div>
        </dialog>
    )
}
