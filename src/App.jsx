import { useCallback, useEffect, useRef, useState } from 'react'
import Equipo, { puntosDe } from './Equipo.jsx'
import { esDemo, guardarPuntos, traerTodo } from './api.js'
import Victoria from './Victoria.jsx'
import Fondo from './Fondo.jsx'
import { escenaDe } from './juegos.js'
import { colorDeEquipo } from './personajes.js'

const chispas = [0, 1, 2, 3, 4, 5, 6, 7]

export default function App() {
    const [datos, setDatos] = useState(null)
    const [error, setError] = useState('')
    const [ocupado, setOcupado] = useState(false)
    const [entrada, setEntrada] = useState(0)
    const guardando = useRef(false)

    const cargar = useCallback(async () => {
        try {
            setDatos(await traerTodo())
            setError('')
        } catch (e) {
            setError(e.message)
        }
    }, [])

    // Consulta la API cada 2 segundos
    useEffect(() => {
        cargar()
        const reloj = setInterval(() => {
            if (!guardando.current) cargar()
        }, 2000)
        return () => clearInterval(reloj)
    }, [cargar])

    async function cambiar(equipo, cantidad) {
        guardando.current = true
        setOcupado(true)
        try {
            await guardarPuntos(equipo.id, puntosDe(equipo) + cantidad)
            await cargar()
        } catch (e) {
            setError(e.message)
        }
        guardando.current = false
        setOcupado(false)
    }

    if (!datos) return <main className="espera">{error || 'CARGANDO...'}</main>

    const { jornada, juego, equipos } = datos
    const terminada = jornada.estado === 'finalizada'
    const maximo = Math.max(...equipos.map(puntosDe))
    const empate = equipos.filter((e) => puntosDe(e) === maximo).length > 1
    const ganador = terminada && equipos.length > 0 && !empate ? equipos.find((e) => puntosDe(e) === maximo) : null
    const escena = escenaDe(juego)
    const dos = equipos.length === 2

    return (
        <main key={entrada} className="pantalla">
            <div className={dos ? 'arena dos' : 'arena'}>
                {dos && equipos.map((equipo, i) => (
                    <Fondo key={equipo.id} color={colorDeEquipo(equipo.nombre, i)} escena={escena} turno={i} />
                ))}
                {dos && <div className="rayo" />}
                {equipos.map((equipo, i) => (
                    <Equipo
                        key={equipo.id}
                        equipo={equipo}
                        turno={i}
                        gana={puntosDe(equipo) === maximo && !empate}
                        terminada={terminada}
                        perdio={Boolean(ganador) && ganador !== equipo}
                        puntosRival={equipos.filter((e) => e !== equipo).reduce((suma, e) => suma + puntosDe(e), 0)}
                        ocupado={ocupado}
                        cambiar={cambiar}
                    />
                ))}
                {dos && (
                    <div className="vs" aria-label="contra">
                        <span className="onda" />
                        {chispas.map((n) => <i key={n} style={{ '--giro': `${n * 45 + 20}deg` }} />)}
                        <span className="v">V</span>
                        <span className="s">S</span>
                    </div>
                )}
                {equipos.length === 0 && <p className="vacio">Esta jornada no tiene equipos</p>}
            </div>
            <h1>
                {jornada.nombre}
                <small>{juego ? juego.nombre : 'Juego por elegir'}{esDemo && ' (DEMO)'}</small>
            </h1>
            <p className="aviso" role="status">{error || (terminada && empate ? 'EMPATE' : '')}</p>
            <button className="repetir" onClick={() => setEntrada(entrada + 1)} aria-label="Repetir entrada" title="Repetir entrada">↻</button>
            <div className="destello" />
            {ganador && <Victoria equipo={ganador} color={colorDeEquipo(ganador.nombre, equipos.indexOf(ganador))} />}
        </main>
    )
}
