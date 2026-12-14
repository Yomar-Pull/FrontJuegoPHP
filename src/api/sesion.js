import { esDemo } from './api.js'

// Recuerda quién se unió en esta pestaña. La demo se guarda aparte.
const clave = esDemo ? 'unido-demo' : 'unido'

export function leerUnido() {
    try {
        return JSON.parse(sessionStorage.getItem(clave))
    } catch {
        return null
    }
}

export const guardarUnido = (datos) => sessionStorage.setItem(clave, JSON.stringify(datos))
export const borrarUnido = () => sessionStorage.removeItem(clave)
