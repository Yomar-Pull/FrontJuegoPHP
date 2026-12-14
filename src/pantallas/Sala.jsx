import { useCallback, useEffect, useRef, useState } from 'react'
import Oficina from '../componentes/Oficina.jsx'
import Personaje from '../componentes/Personaje.jsx'
import { crearJornada, esDemo, iniciarJornada, jornadasAbiertas, miParticipante, puedeOrganizar, repartirEquipos, traerSala, usuarioActual } from '../api/api.js'
import { colorDeEquipo, colores } from '../juego/dibujos/personajes.js'
import { entrar, inicio, nuevaPartida } from '../rutas/rutas.js'

const parametros = new URLSearchParams(location.search)
const dir = (pantalla, id) => `/?${pantalla}${esDemo ? '&demo' : ''}&jornada=${id}`

export default function Sala() {
    const id = parametros.get('jornada')
    return (
        <main className="sala">
            {id === null ? <div className="escena"><Oficina /><Crear /></div> : <Espera id={id} />}
        </main>
    )
}

// Cada quien pasa el descanso a su manera. El polar siempre toma café
const espera = (p) => (p.personaje === 'audifonos' ? 'cafe' : ['cafe', 'celular', 'siesta'][p.id % 3])

// Crear una jornada o volver a una que no empezó
function Crear() {
    const [nombre, setNombre] = useState('')
    const [abiertas, setAbiertas] = useState([])
    const [error, setError] = useState('')
    const [enviando, setEnviando] = useState(false)

    useEffect(() => {
        jornadasAbiertas().then(setAbiertas).catch((e) => setError(e.message))
    }, [])

    async function enviar(e) {
        e.preventDefault()
        if (enviando) return
        if (!nombre.trim()) return setError('Escribe el nombre de la jornada')
        setEnviando(true)
        setError('')
        try {
            const jornada = await crearJornada(nombre.trim())
            location.href = dir('sala', jornada.id)
        } catch (problema) {
            setError(problema.message)
            setEnviando(false)
        }
    }

    return (
        <form className="pizarra crear" onSubmit={enviar} noValidate>
            <h1>NUEVA JORNADA</h1>
            {usuarioActual() ? (
                <>
                    <label>
                        Nombre
                        <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={40} placeholder="Viernes de juegos" autoComplete="off" autoFocus />
                    </label>
                    <button disabled={enviando}>{enviando ? 'CREANDO...' : 'CREAR'}</button>
                </>
            ) : (
                <>
                    <p>Para organizar una partida necesitas una cuenta.</p>
                    <a className="boton" href={entrar(nuevaPartida)}>ENTRAR</a>
                </>
            )}
            <p className="error" role="alert">{error}</p>
            {abiertas.length > 0 && (
                <div className="abiertas">
                    <p>O vuelve a una que no empezó:</p>
                    {abiertas.map((j) => <a key={j.id} href={dir('sala', j.id)}>{j.nombre}</a>)}
                </div>
            )}
            <a className="volver" href={inicio}>Volver al inicio</a>
        </form>
    )
}

function Espera({ id }) {
    const [datos, setDatos] = useState(null)
    const [error, setError] = useState('')
    const [aviso, setAviso] = useState('')
    const [ocupado, setOcupado] = useState(false)
    const [cuenta, setCuenta] = useState(null)
    const ocupadoRef = useRef(false)
    const turno = useRef(0)
    const estadoAntes = useRef(null)

    const cargar = useCallback(async () => {
        if (ocupadoRef.current) return
        const mio = turno.current
        try {
            const nuevos = await traerSala(id)
            if (mio !== turno.current) return
            // Si alguien inicia la partida, empieza la cuenta en todas las pantallas
            if (estadoAntes.current === 'creada' && nuevos.jornada.estado === 'en_juego') setCuenta(3)
            estadoAntes.current = nuevos.jornada.estado
            setDatos(nuevos)
            setError((antes) => (antes.startsWith('La API') ? '' : antes))
        } catch (e) {
            if (mio === turno.current) setError(e.message)
        }
    }, [id])

    // Consulta la API cada 2 segundos
    useEffect(() => {
        cargar()
        const reloj = setInterval(cargar, 2000)
        return () => clearInterval(reloj)
    }, [cargar])

    // 3, 2, 1, ¡PELEA!
    useEffect(() => {
        if (cuenta === null) return
        const reloj = setTimeout(() => {
            if (cuenta > 0) setCuenta(cuenta - 1)
            else location.href = esDemo ? '/?demo' : `/?jornada=${id}`
        }, 800)
        return () => clearTimeout(reloj)
    }, [cuenta, id])

    async function hacer(accion) {
        if (ocupadoRef.current) return
        turno.current++
        ocupadoRef.current = true
        setOcupado(true)
        setError('')
        try {
            await accion()
        } catch (e) {
            setError(e.message)
        }
        ocupadoRef.current = false
        setOcupado(false)
        cargar()
    }

    if (!datos) return <div className="escena"><Oficina /><p className="pizarra">{error || 'CARGANDO...'}</p></div>

    const { jornada, juego, personas, equipos } = datos
    const abierta = jornada.estado === 'creada'
    const organiza = puedeOrganizar(personas)
    const conEquipo = new Set(equipos.flatMap((e) => e.participantes.map((p) => p.id)))
    const sinEquipo = personas.filter((p) => !conEquipo.has(p.id))
    const repartidos = conEquipo.size > 0
    const vacios = equipos.filter((e) => e.participantes.length === 0)
    const listo = abierta && personas.length > 1 && equipos.length > 1 && sinEquipo.length === 0 && vacios.length === 0 && Boolean(juego)

    // Cada lado de la mesa tiene grupos de osos
    const lados = [[], []]
    equipos.forEach((equipo, i) => {
        if (equipo.participantes.length) lados[i % 2].push({ clave: equipo.id, nombre: equipo.nombre, color: colorDeEquipo(equipo.nombre, i), personas: equipo.participantes })
    })
    // Antes de repartir se sientan a los dos lados. Después, quien llega tarde va al centro
    const centro = []
    if (repartidos) {
        if (sinEquipo.length) centro.push({ clave: 'sueltos', nombre: 'Sin equipo', color: colores.amarillo, personas: sinEquipo })
    } else {
        lados.forEach((grupos, lado) => {
            const gente = sinEquipo.filter((_, i) => i % 2 === lado)
            if (gente.length) grupos.push({ clave: 'sueltos', nombre: '', color: colores.amarillo, personas: gente })
        })
    }
    const mayor = Math.max(...lados.map((grupos) => grupos.reduce((n, g) => n + g.personas.length, 0)))
    const apretado = mayor > 4 || lados.some((grupos) => grupos.length > 1)
    const tamaño = apretado ? 'chicos' : mayor > 3 ? 'medianos' : 'grandes'

    let paso = '¡Todo listo! Ya pueden iniciar.'
    if (jornada.estado === 'en_juego') paso = 'La partida ya empezó.'
    else if (jornada.estado === 'finalizada') paso = 'Esta jornada ya terminó.'
    else if (personas.length < 2) paso = 'Esperando jugadores. Se necesitan al menos 2.'
    else if (!organiza) paso = 'Quien organiza reparte los equipos y empieza la partida.'
    else if (!repartidos) paso = 'Cuando lleguen todos, reparte los equipos.'
    else if (sinEquipo.length) paso = `${sinEquipo.map((p) => p.nombre).join(', ')} ${sinEquipo.length > 1 ? 'no tienen' : 'no tiene'} equipo. Reparte otra vez.`
    else if (vacios.length) paso = `${vacios[0].nombre} no tiene jugadores. Reparte otra vez.`
    else if (!juego) paso = 'Falta elegir el juego.'

    async function copiar() {
        const enlace = `${location.origin}/?unirse&codigo=${encodeURIComponent(jornada.codigo_acceso)}${esDemo ? '&demo' : ''}`
        try {
            await navigator.clipboard.writeText(enlace)
            setAviso('¡Enlace copiado!')
        } catch {
            setAviso(enlace)
        }
    }

    const repartir = () => hacer(async () => setDatos({ ...datos, equipos: await repartirEquipos(jornada.id, equipos) }))
    const iniciar = () => hacer(async () => {
        await iniciarJornada(jornada.id)
        estadoAntes.current = 'en_juego'
        setCuenta(3)
    })

    return (
        <>
            <div className="escena">
                <Oficina mesa={centro.length === 0} />
                <header className="pizarra">
                    <p>{jornada.nombre}</p>
                    <small>Código para unirse</small>
                    <h1>{jornada.codigo_acceso}</h1>
                    {abierta && <button type="button" className="copiar" onClick={copiar}>COPIAR ENLACE</button>}
                    <small role="status">{aviso}</small>
                </header>
                <div className={`descanso ${tamaño}`}>
                    {[lados[0], centro, lados[1]].map((grupos, i) => (
                        <div key={i} className={['lado', 'lado centro', 'lado derecha-sala'][i]}>
                            {grupos.map((grupo) => (
                                <section key={grupo.clave} style={{ '--equipo': grupo.color.b }}>
                                    {grupo.nombre && <h2>{grupo.nombre}</h2>}
                                    <ul>
                                        {grupo.personas.map((p) => (
                                            <li key={p.id}>
                                                <Personaje personaje={p.personaje} color={grupo.color} pasos={cuenta !== null ? 'golpe guardia' : repartidos && grupo.clave !== 'sueltos' ? `celebra ${espera(p)}` : espera(p)} desfase={(p.id % 5) * 130} />
                                                <span>{p.nombre}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            ))}
                        </div>
                    ))}
                </div>
            </div>
            <footer>
                <p>
                    <b>{personas.length} {personas.length === 1 ? 'jugador' : 'jugadores'} · {juego ? juego.nombre : 'Sin juego'}</b>
                    <span role="status">{paso}</span>
                    {error && <span className="error" role="alert">{error}</span>}
                </p>
                <div className="datos">
                    {abierta ? (
                        <>
                            {!usuarioActual() && <a className="boton suave" href={entrar(dir('sala', jornada.id))}>ENTRAR</a>}
                            {!miParticipante(personas) && <a className="boton suave" href={`/?unirse${esDemo ? '&demo' : ''}&codigo=${encodeURIComponent(jornada.codigo_acceso)}`}>UNIRME</a>}
                            <a className="boton suave" href={dir('elegir', jornada.id)}>{!organiza ? 'VOTAR JUEGO' : juego ? 'CAMBIAR JUEGO' : 'ELEGIR JUEGO'}</a>
                            {organiza && <button className={listo ? 'suave' : ''} disabled={ocupado || personas.length < 2} onClick={repartir}>{repartidos ? 'REPARTIR OTRA VEZ' : 'REPARTIR EQUIPOS'}</button>}
                            {organiza && <button disabled={ocupado || !listo} onClick={iniciar}>INICIAR</button>}
                        </>
                    ) : (
                        <a className="boton" href={esDemo ? '/?demo' : `/?jornada=${jornada.id}`}>VER PARTIDA</a>
                    )}
                </div>
            </footer>
            {cuenta !== null && <div className="cuenta" role="alert"><b key={cuenta}>{cuenta || '¡PELEA!'}</b></div>}
        </>
    )
}
