import { letreroCompleto, letreroCorto } from './objetos/textos.js'

// Cómo se paran los osos de un grupo en filas. Un grupo es { letreros, ancho, alto }:
// los nombres de su gente y el lugar que tiene. Si hay pared detrás, "suelo" es el alto del piso
// { alto, vecinos, cartel }: cuántos grupos se apilan ahí y cuánto mide el cartel de cada uno.

function filas({ letreros, ancho, apretado }, pixel, movil) {
    const cuantos = letreros.length
    const altoLetrero = Math.max(...letreros.map((l) => l.height))
    if (apretado) return { w: ancho / apretado, h: 54 * pixel + altoLetrero + 6, porFila: apretado, total: Math.ceil(cuantos / apretado), altoLetrero }
    const w = Math.max(42 * pixel, ...letreros.map((l) => l.width)) + (movil ? 10 : 20)
    const h = 60 * pixel + altoLetrero + 14
    const porFila = Math.min(Math.max(1, Math.floor((ancho + 20) / w)), cuantos)
    return { w, h, porFila, total: Math.ceil(cuantos / porFila), altoLetrero }
}

// El tamaño de pixel con el que entran todos. Empieza por el ideal y lo achica si hace falta.
export function medirGrupo(grupo, { ideal, nitidez, movil }) {
    const { letreros, ancho, alto, suelo } = grupo
    grupo.apretado = 0
    if (!letreros.length) return ideal
    letreros.forEach((l) => letreroCompleto(l, ancho))
    const entran = (pixel) => {
        const { h, total, altoLetrero } = filas(grupo, pixel, movil)
        // Los pies de la última fila también tienen que pisar el suelo
        const sube = suelo ? (suelo.vecinos - 1) * (total * h + suelo.cartel) + (total - 1) * h + altoLetrero + 6 : 0
        return h * total <= alto && (!suelo || sube <= suelo.alto)
    }
    let pixel = ideal
    while (pixel > 1 && !entran(pixel)) pixel = Math.max(1, pixel - 1 / nitidez)
    if (pixel >= Math.min(2, ideal) && entran(pixel)) return pixel

    // Quedarían muy chicos o no entran: letra más chica, nombres cortados y filas más juntas.
    // De las formas de repartirlos, elige la que deja los osos más grandes sin cortar demasiado los nombres.
    const opciones = [1, 2, 3].map((cuantas) => {
        const porFila = Math.ceil(letreros.length / cuantas)
        const celda = ancho / porFila
        const detras = suelo ? suelo.vecinos * cuantas - 1 : 0
        const porSuelo = detras ? ((suelo.alto - 28 - (suelo.vecinos - 1) * suelo.cartel) / detras - 28) / 54 : Infinity
        return { porFila, celda, pixel: Math.min(celda / 42, (alto / cuantas - 28) / 54, porSuelo) }
    })
    const legibles = opciones.filter((o) => o.celda >= 70 && o.pixel >= 1)
    const mejor = (legibles.length ? legibles : opciones).reduce((a, b) => (b.pixel > a.pixel ? b : a))
    letreros.forEach((l) => letreroCorto(l, mejor.celda))
    grupo.apretado = mejor.porFila
    return Math.max(1, Math.floor(Math.min(ideal, mejor.pixel) * nitidez) / nitidez)
}

// Dónde se para cada uno, contando desde el centro y el piso del grupo. El nombre va justo debajo.
export function puestosDe(grupo, pixel, movil) {
    const cuantos = grupo.letreros.length
    if (!cuantos) return { puestos: [], alto: 0 }
    const { w, h, porFila, total, altoLetrero } = filas(grupo, pixel, movil)
    const puestos = grupo.letreros.map((_, n) => {
        const fila = Math.floor(n / porFila)
        const enFila = Math.min(porFila, cuantos - fila * porFila)
        return { x: ((n % porFila) - (enFila - 1) / 2) * w, y: -(total - 1 - fila) * h - altoLetrero - 6 }
    })
    return { puestos, alto: total * h, altoLetrero }
}
