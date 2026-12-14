import { useState } from 'react'
import Oficina from '../componentes/Oficina.jsx'
import { cerrarSesion, iniciarSesion, registrar, usuarioActual } from '../api/api.js'
import { inicio } from '../rutas/rutas.js'

// Después de entrar vuelve a la pantalla de donde vino. Solo acepta direcciones de esta misma página.
function destino() {
    const volver = new URLSearchParams(location.search).get('volver')
    try {
        const url = new URL(volver ?? inicio, location.origin)
        if (url.origin === location.origin) return url.pathname + url.search
    } catch { /* dirección mal escrita */ }
    return inicio
}

export default function Entrar() {
    const [usuario, setUsuario] = useState(usuarioActual)

    return (
        <main className="sala">
            <div className="escena">
                <Oficina />
                {usuario ? <Cuenta usuario={usuario} alSalir={() => setUsuario(null)} /> : <Formulario />}
            </div>
        </main>
    )
}

function Formulario() {
    const [nueva, setNueva] = useState(false)
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [enviando, setEnviando] = useState(false)

    async function enviar(e) {
        e.preventDefault()
        if (enviando) return
        if (!username.trim()) return setError('Escribe tu usuario')
        if (!password) return setError('Escribe tu contraseña')
        if (nueva && password.length < 6) return setError('La contraseña debe tener al menos 6 caracteres')
        setEnviando(true)
        setError('')
        try {
            await (nueva ? registrar : iniciarSesion)(username.trim(), password)
            location.replace(destino())
        } catch (problema) {
            setError(problema.message)
            setEnviando(false)
        }
    }

    return (
        <form className="pizarra crear" onSubmit={enviar} noValidate>
            <h1>{nueva ? 'CREAR CUENTA' : 'ENTRAR'}</h1>
            <label>
                Usuario
                <input value={username} onChange={(e) => setUsername(e.target.value)} maxLength={255} autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus />
            </label>
            <label>
                Contraseña
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={nueva ? 'new-password' : 'current-password'} />
            </label>
            <button disabled={enviando}>{enviando ? 'ESPERA...' : nueva ? 'CREAR CUENTA' : 'ENTRAR'}</button>
            <p className="error" role="alert">{error}</p>
            <button type="button" className="enlace" onClick={() => { setNueva(!nueva); setError('') }}>{nueva ? 'Ya tengo cuenta' : 'No tengo cuenta'}</button>
            <a className="volver" href={inicio}>Volver al inicio</a>
        </form>
    )
}

function Cuenta({ usuario, alSalir }) {
    const [saliendo, setSaliendo] = useState(false)

    async function salir() {
        setSaliendo(true)
        await cerrarSesion()
        alSalir()
    }

    return (
        <section className="pizarra crear">
            <h1>MI CUENTA</h1>
            <p>Entraste como {usuario.username}</p>
            <button onClick={salir} disabled={saliendo}>{saliendo ? 'SALIENDO...' : 'CERRAR SESIÓN'}</button>
            <a className="volver" href={inicio}>Volver al inicio</a>
        </section>
    )
}
