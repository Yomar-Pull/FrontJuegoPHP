import { Link } from 'react-router'
import Oficina from '../componentes/Oficina.jsx'
import { inicio } from '../rutas/direcciones.js'

// Para direcciones que no existen y errores que nadie esperaba
export default function Aviso({ titulo, recargar }) {
    return (
        <main className="sala">
            <div className="escena">
                <Oficina />
                <section className="pizarra crear">
                    <h1>{titulo}</h1>
                    {recargar && <button onClick={() => location.reload()}>REINTENTAR</button>}
                    <Link className={recargar ? 'volver' : 'boton'} to={inicio} reloadDocument={recargar}>{recargar ? 'Volver al inicio' : 'INICIO'}</Link>
                </section>
            </div>
        </main>
    )
}
