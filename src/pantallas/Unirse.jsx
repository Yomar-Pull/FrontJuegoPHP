import { useEffect, useState } from 'react'
import Personaje from '../componentes/Personaje.jsx'
import { participantesDe, unirse } from '../api/api.js'
import { osos } from '../juego/dibujos/osos.js'
import { colores } from '../juego/dibujos/personajes.js'
import { inicio } from '../rutas/rutas.js'
import { borrarUnido, guardarUnido, leerUnido } from '../api/sesion.js'

const claves = Object.keys(osos)
const color = colores.rojo
const parametros = new URLSearchParams(location.search)

export default function Unirse() {
    const [unido, setUnido] = useState(leerUnido)

    function entrar(datos) {
        guardarUnido(datos)
        setUnido(datos)
    }

    function salir() {
        borrarUnido()
        setUnido(null)
    }

    return (
        <main className="unirse">
            <div className="rayos" />
            {unido ? <Listo unido={unido} salir={salir} /> : <Elegir entrar={entrar} />}
        </main>
    )
}

function Elegir({ entrar }) {
    const [codigo, setCodigo] = useState((parametros.get('codigo') ?? '').toUpperCase())
    const [nombre, setNombre] = useState('')
    const [elegido, setElegido] = useState({ clave: 'normal', vez: 0 })
    const [error, setError] = useState('')
    const [enviando, setEnviando] = useState(false)
    const oso = osos[elegido.clave]

    async function enviar(e) {
        e.preventDefault()
        if (enviando) return
        if (!codigo.trim()) return setError('Escribe el código de la jornada')
        if (!nombre.trim()) return setError('Escribe tu nombre')
        setEnviando(true)
        setError('')
        try {
            entrar(await unirse(codigo.trim(), nombre.trim(), elegido.clave))
        } catch (problema) {
            setError(problema.message)
            setEnviando(false)
        }
    }

    return (
        <form className="elegir" onSubmit={enviar} noValidate>
            <h1>ELIGE TU OSO</h1>
            <div className="vista">
                <Personaje personaje={elegido.clave} color={color} pasos={elegido.vez ? 'golpe celebra guardia' : 'guardia'} vez={elegido.vez} />
                <p aria-live="polite">
                    <b>{oso.nombre}</b>
                    <span>{oso.ataque}</span>
                </p>
            </div>
            <fieldset className="casillas">
                <legend>Osos</legend>
                {claves.map((clave, i) => (
                    <label key={clave} className="casilla">
                        <input
                            type="radio"
                            name="oso"
                            checked={clave === elegido.clave}
                            onChange={() => setElegido({ clave, vez: elegido.vez + 1 })}
                        />
                        <Personaje personaje={clave} color={color} pasos="guardia" desfase={i * 130} />
                        <span>{osos[clave].nombre}</span>
                    </label>
                ))}
            </fieldset>
            <div className="datos">
                <label>
                    Código
                    <input value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase())} maxLength={12} autoComplete="off" autoCapitalize="characters" spellCheck="false" />
                </label>
                <label>
                    Tu nombre
                    <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={20} autoComplete="off" />
                </label>
                <button disabled={enviando}>{enviando ? 'UNIENDO...' : '¡UNIRME!'}</button>
            </div>
            <p className="error" role="alert">{error}</p>
            <a className="volver" href={inicio}>Volver al inicio</a>
        </form>
    )
}

function Listo({ unido, salir }) {
    const [personas, setPersonas] = useState([])

    // Muestra quién más se va uniendo
    useEffect(() => {
        let sigue = true
        const cargar = () => participantesDe(unido.jornada.id).then((lista) => sigue && setPersonas(lista)).catch(() => {})
        cargar()
        const reloj = setInterval(cargar, 2000)
        return () => {
            sigue = false
            clearInterval(reloj)
        }
    }, [unido])

    return (
        <div className="listo">
            <h1>¡LISTO, {unido.participante.nombre}!</h1>
            <p>Ya estás en {unido.jornada.nombre}</p>
            <div className="vista">
                <Personaje personaje={unido.participante.personaje} color={color} pasos="golpe salto celebra" />
            </div>
            <ul aria-label="Personas unidas">
                {personas.map((p) => (
                    <li key={p.id}>
                        <Personaje personaje={p.personaje} color={color} pasos="guardia" />
                        <span>{p.nombre}</span>
                    </li>
                ))}
            </ul>
            <div className="datos">
                <a className="boton" href={`/?sala&${parametros.has('demo') ? 'demo&' : ''}jornada=${unido.jornada.id}`}>IR A LA SALA</a>
                <a className="boton suave" href={`/?elegir&${parametros.has('demo') ? 'demo' : `jornada=${unido.jornada.id}`}`}>ELEGIR JUEGO</a>
                <button className="suave" onClick={salir}>UNIR A OTRA PERSONA</button>
            </div>
        </div>
    )
}
