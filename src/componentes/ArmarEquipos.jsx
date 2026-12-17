import { useEffect, useRef, useState } from 'react'
import { borrarEquipo, crearEquipo, ponerEnEquipo, quitarDeEquipo } from '../api/api.js'
import { colorDeEquipo } from '../juego/dibujos/personajes.js'

// Los nombres que se ofrecen para el próximo equipo. Con estos colores, el equipo se pinta de ese color.
const sugeridos = ['Equipo Rojo', 'Equipo Azul', 'Equipo Verde', 'Equipo Morado', 'Equipo Amarillo', 'Equipo Negro']

// Quien organiza arma los equipos a mano: crea los que quiera y toca el equipo de cada persona que no tiene.
// Para cambiar a alguien de equipo, primero lo quita (X) y después lo pone en otro. Un equipo vacío se puede borrar.
// La lista se actualiza sola, porque la sala consulta la API cada 2 segundos.
export default function ArmarEquipos({ jornadaId, equipos, personas, actualizar, cerrar }) {
    const ventana = useRef(null)
    const listo = useRef(null)
    const proximo = () => sugeridos.find((n) => !equipos.some((e) => e.nombre === n)) ?? `Equipo ${equipos.length + 1}`
    const [nombre, setNombre] = useState(proximo)
    const [ocupado, setOcupado] = useState(false)
    const [error, setError] = useState('')
    const conEquipo = new Set(equipos.flatMap((e) => e.participantes.map((p) => p.id)))
    const sinEquipo = personas.filter((p) => !conEquipo.has(p.id))
    const color = (equipo) => colorDeEquipo(equipo.nombre, equipos.indexOf(equipo))

    useEffect(() => {
        const abierta = ventana.current
        abierta.showModal()
        // El foco va a LISTO y no al nombre, para que en el celular no salga el teclado al abrir
        listo.current.focus()
        return () => abierta.close()
    }, [])

    // Hace el cambio en la API y vuelve a cargar la sala
    async function hacer(accion) {
        setOcupado(true)
        setError('')
        try {
            await accion()
            await actualizar()
            return true
        } catch (e) {
            setError(e.message)
            return false
        } finally {
            setOcupado(false)
        }
    }

    async function crear(e) {
        e.preventDefault()
        const limpio = nombre.trim()
        if (!limpio) return setError('Escribe el nombre del equipo')
        if (equipos.some((eq) => eq.nombre === limpio)) return setError('Ese equipo ya existe en la partida')
        if (await hacer(() => crearEquipo(jornadaId, limpio))) setNombre(sugeridos.find((n) => n !== limpio && !equipos.some((eq) => eq.nombre === n)) ?? `Equipo ${equipos.length + 2}`)
    }

    return (
        <dialog ref={ventana} className="terminar cambios armar" aria-labelledby="armar-titulo" onCancel={(e) => { e.preventDefault(); cerrar() }}>
            <p id="armar-titulo" className="terminar-titulo">Armar equipos</p>
            <p>Crea los equipos y toca el equipo de cada persona. Con la X la sacas de su equipo.</p>

            <form className="armar-nuevo" onSubmit={crear} noValidate>
                <label>
                    <span className="solo-lector">Nombre del equipo nuevo</span>
                    <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={25} autoComplete="off" />
                </label>
                <button disabled={ocupado}>CREAR EQUIPO</button>
            </form>

            <ul aria-label="Personas sin equipo">
                {sinEquipo.length === 0 && <li className="armar-nadie">{personas.length ? 'Todos tienen equipo.' : 'Todavía no llegó nadie.'}</li>}
                {sinEquipo.map((persona) => (
                    <li key={persona.id} className="armar-persona">
                        <span>{persona.nombre}<small>Sin equipo</small></span>
                        {equipos.length === 0 ? <small>Primero crea un equipo</small> : (
                            <div className="armar-opciones">
                                {equipos.map((equipo) => (
                                    <button
                                        key={equipo.id}
                                        type="button"
                                        style={{ '--equipo': color(equipo).b, '--sombra': color(equipo).fondo }}
                                        disabled={ocupado}
                                        onClick={() => hacer(() => ponerEnEquipo(equipo.id, persona))}
                                        aria-label={`Poner a ${persona.nombre} en ${equipo.nombre}`}
                                    >
                                        {equipo.nombre}
                                    </button>
                                ))}
                            </div>
                        )}
                    </li>
                ))}
                {equipos.map((equipo) => (
                    <li key={equipo.id} className="armar-equipo" style={{ '--equipo': color(equipo).b }}>
                        <span>
                            {equipo.nombre}
                            {equipo.participantes.length === 0 && <small>Sin jugadores</small>}
                        </span>
                        {equipo.participantes.length ? <b>{equipo.participantes.length}</b> : (
                            <button type="button" className="armar-borrar" disabled={ocupado} onClick={() => hacer(() => borrarEquipo(equipo.id))} aria-label={`Borrar ${equipo.nombre}`}>BORRAR</button>
                        )}
                        {equipo.participantes.length > 0 && (
                            <div className="armar-jugadores">
                                {equipo.participantes.map((persona) => (
                                    <button key={persona.id} type="button" disabled={ocupado} onClick={() => hacer(() => quitarDeEquipo(equipo.id, persona))} aria-label={`Quitar a ${persona.nombre} de ${equipo.nombre}`}>
                                        {persona.nombre}<span aria-hidden="true">X</span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </li>
                ))}
            </ul>

            <p className="error" role="alert">{error}</p>
            <div className="terminar-botones uno">
                <button ref={listo} type="button" onClick={cerrar}>LISTO</button>
            </div>
        </dialog>
    )
}
