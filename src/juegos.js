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
