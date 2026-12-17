// Estos tres siempre van primero
const fijos = ['billar', 'arcade', 'futbolin']

// Tipos para los juegos nuevos (campo "tipo" de la API) y el escenario que usan en la pelea
const tipos = {
    mesa: 'mesa',
    cartas: 'arena',
    pelota: 'arena',
    punteria: 'arena',
    videojuego: 'arcade',
    destreza: 'jenga',
    otro: 'arena',
}

// Nombres para mostrar de cada tipo, en el orden del formulario
export const nombresTipo = {
    mesa: 'De mesa',
    cartas: 'Cartas',
    pelota: 'Pelota',
    punteria: 'Puntería',
    videojuego: 'Videojuego',
    destreza: 'Destreza',
    otro: 'Otro',
}

const limpiar = (texto) => (texto ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

// Primero busca un dibujo propio por el nombre, después usa el tipo
export function estiloDe(juego) {
    const nombre = limpiar(juego?.nombre)
    const propio = [...fijos, 'jenga', 'monopol'].find((clave) => nombre.includes(clave))
    if (propio) return propio === 'monopol' ? 'monopolio' : propio
    const tipo = limpiar(juego?.tipo)
    return Object.hasOwn(tipos, tipo) ? tipo : 'otro'
}

// Billar: cada equipo protege un rango de bolas (campo "modalidad" de la API)
export const BOLAS = 15
export const esBillar = (juego) => juego?.modalidad === 'billar'

// Los colores de las bolas: del 1 al 7 lisas, la 8 negra, y del 9 al 15 rayadas con los mismos colores
const tonos = ['#f5b82e', '#2463c9', '#d5303c', '#7b3fb8', '#f07f1e', '#1d8a4a', '#8a2232']
export const tonoBola = (numero) => (numero === 8 ? '#1a1026' : tonos[(numero > 8 ? numero - 8 : numero) - 1])
export const esRayada = (numero) => numero > 8

// Cuántas bolas recibe cada equipo, igual que en el back: las que sobran se excluyen o se dan a los primeros
export function repartoBolas(equipos, sobrantes) {
    if (equipos < 1) return []
    const sobran = BOLAS % equipos
    return Array.from({ length: equipos }, (_, i) => Math.floor(BOLAS / equipos) + (sobrantes === 'repartir' && i < sobran ? 1 : 0))
}

// Billar, Arcade y Futbolín no se pueden ocultar
export const esFijo = (juego) => fijos.includes(estiloDe(juego))

export function escenaDe(juego) {
    const estilo = estiloDe(juego)
    if (estilo === 'monopolio') return 'mesa'
    return tipos[estilo] ?? estilo
}

export function ordenar(juegos) {
    const lugar = (juego) => {
        const n = fijos.indexOf(estiloDe(juego))
        return n < 0 ? fijos.length : n
    }
    return [...juegos].sort((a, b) => lugar(a) - lugar(b) || a.id - b.id)
}
