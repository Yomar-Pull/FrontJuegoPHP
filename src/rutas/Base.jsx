import { Navigate, Outlet, ScrollRestoration, useSearchParams } from 'react-router'
import Inicio from '../pantallas/Inicio.jsx'
import { direccionNueva } from './direcciones.js'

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
export function Portada() {
    const [parametros] = useSearchParams()
    const nueva = direccionNueva(parametros)
    return nueva ? <Navigate to={nueva} replace /> : <Inicio />
}
