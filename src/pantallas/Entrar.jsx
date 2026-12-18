import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { cerrarSesion, iniciarSesion, registrar, usuarioActual } from '../api/api.js'
import { entrar, inicio, unirme } from '../rutas/direcciones.js'

// Con cuenta muestra MI CUENTA y sin cuenta, el formulario. La sala 3D que se ve detrás está en Bienvenida.jsx
export default function Entrar() {
    // Al cerrar sesión se vuelve a esta misma dirección y se dibuja otra vez
    useLocation()
    const usuario = usuarioActual()
    return usuario ? <Cuenta usuario={usuario} /> : <Formulario />
}

// Las mismas reglas que el back (RegistrarUsuarioRequest), para avisar antes de mandar.
// La contraseña tiene máximo 72 porque el back la cifra con bcrypt, que no usa lo que pase de 72.
const USUARIO_MIN = 3
const CLAVE_MIN = 6
const CLAVE_MAX = 72
// Letras (también con acento y ñ), números, guiones y guiones bajos: lo mismo que alpha_dash en Laravel
const USUARIO_VALIDO = /^[\p{L}\p{M}\p{N}_-]+$/u

// Lo que está mal al crear la cuenta, o '' si todo está bien
function problemaAlCrear(usuario, clave, repetida) {
    if (usuario.length < USUARIO_MIN) return `El usuario debe tener al menos ${USUARIO_MIN} caracteres`
    if (!USUARIO_VALIDO.test(usuario)) return 'El usuario solo puede tener letras, números, guiones (-) y guiones bajos (_)'
    if (clave.length < CLAVE_MIN) return `La contraseña debe tener al menos ${CLAVE_MIN} caracteres`
    if (clave.length > CLAVE_MAX) return `La contraseña puede tener máximo ${CLAVE_MAX} caracteres`
    if (clave !== repetida) return 'Las contraseñas no son iguales'
    return ''
}

// Quien manda a esta pantalla dice a dónde volver con state={{ volver }}
function Formulario() {
    const navegar = useNavigate()
    const volver = useLocation().state?.volver ?? inicio
    const [nueva, setNueva] = useState(false)
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [repetida, setRepetida] = useState('')
    const [error, setError] = useState('')
    const [enviando, setEnviando] = useState(false)

    async function enviar(e) {
        e.preventDefault()
        if (enviando) return
        if (!username.trim()) return setError('Escribe tu usuario')
        if (!password) return setError('Escribe tu contraseña')
        const problema = nueva ? problemaAlCrear(username.trim(), password, repetida) : ''
        if (problema) return setError(problema)
        setEnviando(true)
        setError('')
        try {
            if (nueva) await registrar(username.trim(), password, repetida)
            else await iniciarSesion(username.trim(), password)
            navegar(volver, { replace: true })
        } catch (problema) {
            setError(problema.message)
            setEnviando(false)
        }
    }

    return (
        <form className="panel crear" onSubmit={enviar} noValidate>
            <h2>{nueva ? 'CREAR CUENTA' : 'ENTRAR'}</h2>
            <label>
                Usuario
                <input value={username} onChange={(e) => setUsername(e.target.value)} maxLength={255} autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus />
            </label>
            <label>
                Contraseña
                <Clave value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={nueva ? 'new-password' : 'current-password'} maxLength={nueva ? CLAVE_MAX : undefined} />
            </label>
            {nueva && (
                <label>
                    Repite la contraseña
                    <Clave value={repetida} onChange={(e) => setRepetida(e.target.value)} autoComplete="new-password" maxLength={CLAVE_MAX} />
                </label>
            )}
            <button disabled={enviando}>{enviando ? 'ESPERA...' : nueva ? 'CREAR CUENTA' : 'ENTRAR'}</button>
            <p className="error" role="alert">{error}</p>
            <button type="button" className="enlace" onClick={() => { setNueva(!nueva); setError('') }}>{nueva ? 'Ya tengo cuenta' : 'No tengo cuenta'}</button>
            <Link className="volver" to={unirme()}>Tengo un código para unirme</Link>
        </form>
    )
}

// Un campo de contraseña con un ojo para ver lo que escribiste. Recibe lo mismo que un <input>.
function Clave(props) {
    const [ver, setVer] = useState(false)
    return (
        <span className="clave">
            <input {...props} type={ver ? 'text' : 'password'} autoCapitalize="none" spellCheck={false} />
            <button type="button" onClick={() => setVer(!ver)} aria-pressed={ver} aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                <Ojo tachado={ver} />
            </button>
        </span>
    )
}

// Un ojo en pixeles. Tachado cuando la contraseña se ve, para ocultarla otra vez
function Ojo({ tachado }) {
    return (
        <svg viewBox="0 0 16 16" width="24" height="24" aria-hidden="true" shapeRendering="crispEdges" fill="currentColor" fillRule="evenodd">
            <path d="M5 4h6v1h2v1h1v1h1v2h-1v1h-1v1h-2v1H5v-1H3v-1H2V9H1V7h1V6h1V5h2zM5 6v1H4v2h1v1h6V9h1V7h-1V6z" />
            <path d="M7 6h2v1h1v2H9v1H7V9H6V7h1z" />
            {tachado && <path d="M2 1h2v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v2h-2v-1h-1v-1h-1v-1h-1v-1h-1v-1H9V9H8V8H7V7H6V6H5V5H4V4H3V3H2z" />}
        </svg>
    )
}

function Cuenta({ usuario }) {
    const navegar = useNavigate()
    const [saliendo, setSaliendo] = useState(false)

    async function salir() {
        setSaliendo(true)
        await cerrarSesion()
        navegar(entrar, { replace: true })
    }

    return (
        <section className="panel crear">
            <h2>MI CUENTA</h2>
            <p>Entraste como {usuario.username}</p>
            <button onClick={salir} disabled={saliendo}>{saliendo ? 'SALIENDO...' : 'CERRAR SESIÓN'}</button>
            <Link className="volver" to={inicio}>Volver al inicio</Link>
        </section>
    )
}
