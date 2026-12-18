import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import Cartel from '../componentes/Cartel.jsx'
import FondoCiudad from '../componentes/FondoCiudad.jsx'
import { cambiarDisponible, crearJuego, editarJuego, eliminarJuego, esDemo, refrescarCuenta, traerJuegos, usuarioActual } from '../api/api.js'
import { estiloDe, nombresTipo, ordenar } from '../api/juegos.js'
import { inicio, nuevaPartida } from '../rutas/direcciones.js'

// Catálogo de juegos. El admin de la plataforma crea, edita, oculta, muestra o elimina cualquier juego;
// los demás solo ven los que están disponibles. El back también lo revisa.
export default function Juegos() {
    const [juegos, setJuegos] = useState(null)
    const [error, setError] = useState('')
    const [intento, setIntento] = useState(0)
    // El juego que se está editando en el formulario (null: el formulario crea uno nuevo)
    const [editando, setEditando] = useState(null)
    // En la demo se ve todo, como si fueras admin
    const [admin, setAdmin] = useState(() => esDemo || Boolean(usuarioActual()?.es_admin))

    useEffect(() => {
        let vigente = true
        traerJuegos()
            .then((lista) => { if (vigente) { setJuegos(ordenar(lista)); setError('') } })
            .catch((e) => { if (vigente) setError(e.message) })
        return () => { vigente = false }
    }, [intento])

    // Si te hicieron admin (o te lo quitaron) después de entrar, se actualiza aquí
    useEffect(() => {
        let vigente = true
        refrescarCuenta()
            .then((user) => { if (vigente && !esDemo) setAdmin(Boolean(user?.es_admin)) })
            .catch(() => {})
        return () => { vigente = false }
    }, [])

    const recargar = () => setIntento((n) => n + 1)
    const visibles = juegos?.filter((j) => j.disponible).length ?? 0
    const enEstante = admin ? juegos : juegos?.filter((j) => j.disponible)

    return (
        <main className="catalogo">
            <FondoCiudad />
            <header>
                <div className="letrero">
                    <h1>Juegos</h1>
                    {juegos?.length > 0 && <p>{admin ? `${visibles} de ${juegos.length} disponibles para votar` : `${visibles} ${visibles === 1 ? 'juego disponible' : 'juegos disponibles'} para votar`}</p>}
                </div>
                <nav>
                    <Link className="boton suave" to={inicio}>INICIO</Link>
                    <Link className="boton" to={nuevaPartida}>NUEVA PARTIDA</Link>
                </nav>
            </header>
            <div className={admin ? 'catalogo-cuerpo' : 'catalogo-cuerpo solo-ver'}>
                {admin && (
                    <NuevoJuego
                        key={editando?.id ?? 'nuevo'}
                        juego={editando}
                        alGuardar={() => { setEditando(null); recargar() }}
                        alCancelar={() => setEditando(null)}
                    />
                )}
                <section aria-label="Juegos del catálogo">
                    {error && (
                        <div className="nota" role="alert">
                            <p>{error}</p>
                            <button onClick={() => { setError(''); recargar() }}>REINTENTAR</button>
                        </div>
                    )}
                    {!juegos && !error && <p className="nota">CARGANDO...</p>}
                    {enEstante?.length === 0 && <p className="nota">{admin ? 'Todavía no hay juegos. Crea el primero.' : 'Todavía no hay juegos disponibles.'}</p>}
                    {enEstante?.length > 0 && (
                        <ul className="estante">
                            {enEstante.map((juego) => (
                                <Ficha
                                    key={juego.id}
                                    juego={juego}
                                    admin={admin}
                                    alCambiar={recargar}
                                    alEditar={() => setEditando(juego)}
                                    alEliminar={() => { if (editando?.id === juego.id) setEditando(null); recargar() }}
                                />
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </main>
    )
}

// Un juego del catálogo: el cartel se mueve al pasar por encima. Solo el admin lo oculta, lo muestra, lo edita o lo elimina.
function Ficha({ juego, admin, alCambiar, alEditar, alEliminar }) {
    const [activa, setActiva] = useState(false)
    const [ocupado, setOcupado] = useState(false)
    const [error, setError] = useState('')
    // Eliminar pide confirmar antes
    const [borrar, setBorrar] = useState(false)
    // Si tiene dibujo propio y no le pusieron tipo, no hace falta la etiqueta
    const conTipo = juego.tipo !== 'otro' || estiloDe(juego) === 'otro'

    async function alternar() {
        setOcupado(true)
        setError('')
        try {
            await cambiarDisponible(juego.id)
            alCambiar()
        } catch (e) {
            setError(e.message)
        }
        setOcupado(false)
    }

    async function eliminar() {
        setOcupado(true)
        setError('')
        try {
            await eliminarJuego(juego.id)
            alEliminar()
        } catch (e) {
            // Por ejemplo, si ya se eligió en una jornada: el back pide ocultarlo
            setError(e.message)
            setBorrar(false)
            setOcupado(false)
        }
    }

    return (
        <li
            className={juego.disponible ? 'ficha' : 'ficha oculta'}
            onMouseEnter={() => setActiva(true)}
            onMouseLeave={() => setActiva(false)}
            onFocus={() => setActiva(true)}
            onBlur={() => setActiva(false)}
        >
            <Cartel estilo={estiloDe(juego)} variante={juego.id} activo={activa && juego.disponible} />
            {!juego.disponible && <em>OCULTO</em>}
            <div className="ficha-datos">
                <b>{juego.nombre}</b>
                {conTipo && <span className="tipo">{nombresTipo[juego.tipo] ?? nombresTipo.otro}</span>}
                {juego.descripcion && <p>{juego.descripcion}</p>}
                {admin && !borrar && (
                    <div className="ficha-botones">
                        <button className="suave" disabled={ocupado} onClick={alternar} aria-label={`${juego.disponible ? 'Ocultar' : 'Mostrar'} ${juego.nombre}`}>
                            {juego.disponible ? 'OCULTAR' : 'MOSTRAR'}
                        </button>
                        <button className="suave" disabled={ocupado} onClick={alEditar} aria-label={`Editar ${juego.nombre}`}>EDITAR</button>
                        <button className="peligro" disabled={ocupado} onClick={() => { setError(''); setBorrar(true) }} aria-label={`Eliminar ${juego.nombre}`}>ELIMINAR</button>
                    </div>
                )}
                {admin && borrar && (
                    <div className="ficha-botones" role="group" aria-label={`Confirmar si se elimina ${juego.nombre}`}>
                        <p className="pregunta">¿Eliminar {juego.nombre}? No se puede deshacer.</p>
                        <button className="peligro" disabled={ocupado} onClick={eliminar}>{ocupado ? 'ELIMINANDO...' : 'CONFIRMAR'}</button>
                        <button className="suave" disabled={ocupado} onClick={() => setBorrar(false)}>CANCELAR</button>
                    </div>
                )}
                <p className="error" role="alert">{error}</p>
            </div>
        </li>
    )
}

// Formulario para un juego nuevo, con el cartel que le tocará. Con "juego" edita ese juego.
function NuevoJuego({ juego, alGuardar, alCancelar }) {
    const [nombre, setNombre] = useState(juego?.nombre ?? '')
    const [descripcion, setDescripcion] = useState(juego?.descripcion ?? '')
    const [tipo, setTipo] = useState(juego?.tipo ?? 'mesa')
    const formulario = useRef(null)
    const [ocupado, setOcupado] = useState(false)
    const [error, setError] = useState('')
    const [aviso, setAviso] = useState('')
    const borrador = { nombre, tipo }

    // Al tocar EDITAR, el formulario se muestra (en el celular está arriba de todo) y queda listo para escribir
    useEffect(() => {
        if (!juego) return
        formulario.current.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
        formulario.current.querySelector('input').focus({ preventScroll: true })
    }, [juego])

    async function enviar(e) {
        e.preventDefault()
        const limpio = nombre.trim()
        if (!limpio) return setError('Escribe el nombre del juego.')
        setOcupado(true)
        setError('')
        setAviso('')
        const datos = { nombre: limpio, descripcion: descripcion.trim() || null, tipo }
        try {
            if (juego) {
                // Al guardar, el formulario vuelve a ser el de juego nuevo
                await editarJuego(juego.id, datos)
                return alGuardar()
            }
            await crearJuego(datos)
            setAviso(`¡${limpio} ya está en el catálogo!`)
            setNombre('')
            setDescripcion('')
            alGuardar()
        } catch (problema) {
            setError(problema.message)
        }
        setOcupado(false)
    }

    return (
        <form className={juego ? 'nuevo-juego editando' : 'nuevo-juego'} onSubmit={enviar} ref={formulario}>
            <h2>{juego ? 'EDITAR JUEGO' : 'NUEVO JUEGO'}</h2>
            <div className="vista-cartel">
                <Cartel estilo={estiloDe(borrador)} variante={nombre.length} activo />
                <b>{nombre.trim() || 'Tu juego'}</b>
            </div>
            <label>
                NOMBRE
                <input value={nombre} maxLength={255} required onChange={(e) => setNombre(e.target.value)} placeholder="Ping pong" />
            </label>
            <label>
                DETALLE (OPCIONAL)
                <input value={descripcion} onChange={(e) => setDescripcion(e.target.value)} placeholder="Mesa al fondo del pasillo" />
            </label>
            <fieldset className="tipos">
                <legend>TIPO</legend>
                {Object.entries(nombresTipo).map(([clave, texto]) => (
                    <label key={clave} className={tipo === clave ? 'tipo-opcion activa' : 'tipo-opcion'}>
                        <input type="radio" name="tipo" value={clave} checked={tipo === clave} onChange={() => setTipo(clave)} />
                        {texto}
                    </label>
                ))}
            </fieldset>
            <p className="error" role="alert">{error}</p>
            <p className="aviso-ok" role="status">{aviso}</p>
            <button disabled={ocupado}>{ocupado ? 'GUARDANDO...' : juego ? 'GUARDAR CAMBIOS' : 'AGREGAR JUEGO'}</button>
            {juego && <button type="button" className="suave" disabled={ocupado} onClick={alCancelar}>CANCELAR</button>}
        </form>
    )
}
