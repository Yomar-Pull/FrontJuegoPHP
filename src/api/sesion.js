import { esDemo, miParticipante, puedeOrganizar } from './api.js'

// Recuerda quién se unió en esta pestaña. La demo se guarda aparte.
const clave = esDemo ? 'unido-demo' : 'unido'

export function leerUnido() {
    try {
        return JSON.parse(sessionStorage.getItem(clave))
    } catch {
        return null
    }
}

// Las jornadas a las que se unió este navegador: { idJornada: [idParticipante] }. Siguen aunque se cierre la pestaña.
const claveMias = `${clave}-jornadas`
function leerMias() {
    try {
        return JSON.parse(localStorage.getItem(claveMias)) ?? {}
    } catch {
        return {}
    }
}

export function guardarUnido(datos) {
    sessionStorage.setItem(clave, JSON.stringify(datos))
    const mias = leerMias()
    const { id } = datos.jornada
    localStorage.setItem(claveMias, JSON.stringify({ ...mias, [id]: [...(mias[id] ?? []), datos.participante.id] }))
}

// Mi rol en una partida: 'organiza', 'juega' o 'mira' (espectador)
export function miRol(jornadaId, personas) {
    if (puedeOrganizar(personas)) return 'organiza'
    const mios = leerMias()[jornadaId] ?? []
    return miParticipante(personas) || personas.some((p) => mios.includes(p.id)) ? 'juega' : 'mira'
}

export const borrarUnido = () => sessionStorage.removeItem(clave)
