import { lazy, Suspense, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { usuarioActual } from '../api/api.js'

const Lienzo3D = lazy(() => import('../tres/Lienzo3D.jsx'))

// La sala 3D con el título. Outlet es lo que va adelante: ENTRAR, el menú o MI CUENTA.
// Como la sala es una sola, no se carga otra vez al pasar de uno a otro.
export default function Bienvenida() {
    const hueco = useRef(null)
    const [opcion, setOpcion] = useState('')
    const [enCurso, setEnCurso] = useState(0)
    const enCuenta = useLocation().pathname.startsWith('/entrar')
    const dentro = Boolean(usuarioActual())
    const mira = enCuenta ? (dentro ? 'cuenta' : '') : opcion

    return (
        <main className="inicio">
            <Suspense fallback={null}><Lienzo3D mundo="sala" hueco={hueco} datos={{ opcion: mira, enCurso: enCurso > 0, dentro }} /></Suspense>
            <div className="portada">
                <h1 aria-label="Mundialito de Canchitas">
                    <span>MUNDIALITO</span>
                    <small>DE CANCHITAS</small>
                </h1>
                <Outlet context={{ enCurso, setEnCurso, setOpcion }} />
            </div>
            <div ref={hueco} className="hueco-3d" />
        </main>
    )
}
