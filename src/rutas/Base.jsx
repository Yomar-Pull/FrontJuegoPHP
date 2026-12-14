import { Navigate, Outlet, ScrollRestoration, useSearchParams } from 'react-router'
import Inicio from '../pantallas/Inicio.jsx'
import { usuarioActual } from '../api/api.js'
import { direccionNueva, entrar } from './direcciones.js'

// Lo que comparten todas las pantallas. Outlet es la pantalla que toca.
export default function Base() {
    return (
        <>
            <Outlet />
            <ScrollRestoration />
        </>
    )
}

// El inicio. Si llega un enlace de los de antes, lo manda a su dirección nueva.
// El menú es para quien tiene cuenta: los demás pasan primero por ENTRAR.
export function Portada() {
    const [parametros] = useSearchParams()
    const nueva = direccionNueva(parametros)
    if (nueva) return <Navigate to={nueva} replace />
    return usuarioActual() ? <Inicio /> : <Navigate to={entrar} replace />
}
