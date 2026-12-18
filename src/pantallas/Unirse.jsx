import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import Personaje from '../componentes/Personaje.jsx'
import { participantesDe, unirse, usuarioActual } from '../api/api.js'
import { osos } from '../juego/dibujos/osos.js'
import { colores } from '../juego/dibujos/personajes.js'
import { elegirJuego, inicio, verSala } from '../rutas/direcciones.js'
import { borrarUnido, guardarUnido, leerUnido } from '../api/sesion.js'

const claves = Object.keys(osos)
const color = colores.rojo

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
    const { codigo: delEnlace = '' } = useParams()
    const [codigo, setCodigo] = useState(delEnlace.toUpperCase())
    // Si entraste con tu cuenta, tu usuario viene puesto. Lo puedes cambiar
    const [nombre, setNombre] = useState(() => usuarioActual()?.username?.slice(0, 20) ?? '')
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
            <Link className="volver" to={inicio}>Volver al inicio</Link>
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
                <Link className="boton" to={verSala(unido.jornada.id)}>IR A LA SALA</Link>
                <Link className="boton suave" to={elegirJuego(unido.jornada.id)}>ELEGIR JUEGO</Link>
                <button className="suave" onClick={salir}>UNIR A OTRA PERSONA</button>
            </div>
        </div>
    )
}
