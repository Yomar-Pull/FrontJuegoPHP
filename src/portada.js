// La portada: la oficina vista desde arriba y un poco inclinada.
// Los escritorios van contra tres paredes, con las sillas por dentro y los osos mirando hacia afuera.
// En el centro hay tres mesas redondas vacías, una debajo de otra.
import { caja, mezclar } from './escenas.js'
import { mini } from './mini.js'
import { osos } from './osos.js'
import { colores } from './personajes.js'

const lista = Object.values(osos)
const tonos = ['rojo', 'azul', 'verde', 'amarillo', 'morado'].map((c) => colores[c])
const BORDE = '#2a1410'

// Grosor de las paredes y de los escritorios
const PARED = { arriba: 34, lado: 10, abajo: 9 }
const MESA = 18
const ESQUINA = PARED.lado + 34

// Reparte puestos iguales y pegados entre dos puntos
function puestos(desde, hasta, largo) {
    const cantidad = Math.max(1, Math.floor((hasta - desde) / largo))
    const paso = (hasta - desde) / cantidad
    return Array.from({ length: cantidad }, (_, i) => ({ centro: Math.round(desde + paso * (i + 0.5)), largo: Math.floor(paso) - 1 }))
}

function crearBase(W, H) {
    const base = document.createElement('canvas')
    base.width = W
    base.height = H
    const c = base.getContext('2d')
    const p = (x, y, w, h, tono) => {
        c.fillStyle = tono
        c.fillRect(x, y, w, h)
    }
    // Piso de madera
    for (let y = 0, fila = 0; y < H; y += 10, fila++) {
        p(0, y, W, 10, fila % 2 ? '#cfa876' : '#d6b081')
        p(0, y + 9, W, 1, '#bd9563')
        for (let x = (fila * 37) % 70; x < W; x += 70) p(x, y, 1, 9, '#bd9563')
    }
    // Paredes: la de arriba se ve de frente y las otras inclinadas
    const { arriba, lado, abajo } = PARED
    c.fillStyle = '#d9bd8a'
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(lado, arriba)
    c.lineTo(lado, H - abajo)
    c.lineTo(0, H)
    c.fill()
    c.beginPath()
    c.moveTo(W, 0)
    c.lineTo(W - lado, arriba)
    c.lineTo(W - lado, H - abajo)
    c.lineTo(W, H)
    c.fill()
    for (let y = 4; y < arriba; y++) {
        const margen = Math.round((y / arriba) * lado)
        p(margen, y, W - margen * 2, 1, '#efdcb2')
    }
    for (let x = lado + 8; x < W - lado; x += 16) p(x, 4, 8, arriba - 4, '#e8d1a0')
    p(lado, arriba - 5, W - lado * 2, 5, '#8a5a30')
    p(lado, arriba - 5, W - lado * 2, 1, '#b98552')
    p(lado - 2, arriba, 2, H - arriba - abajo, '#8a5a30')
    p(W - lado, arriba, 2, H - arriba - abajo, '#8a5a30')
    for (let y = 0; y < abajo; y++) p(lado - y, H - abajo + y, W - (lado - y) * 2, 1, y < 2 ? '#8a5a30' : '#c9a873')
    p(0, 0, W, 4, '#5b3a20')
    p(0, 0, 3, H, '#5b3a20')
    p(W - 3, 0, 3, H, '#5b3a20')
    p(0, H - 4, W, 4, '#5b3a20')
    return base
}

// Cosas de la pared de arriba
function pared(c, W, t) {
    const cada = 88
    const cantidad = Math.max(1, Math.floor((W - 60) / cada))
    const inicio = W / 2 - (cantidad * cada) / 2
    for (let i = 0; i < cantidad; i++) {
        const x = Math.round(inicio + i * cada)
        caja(c, x + 8, 7, 42, 17, '#8a5a30', '#b98552')
        c.fillStyle = '#9ed8f0'
        c.fillRect(x + 10, 9, 38, 13)
        c.fillStyle = '#ffffff'
        c.fillRect(x + 10 + ((Math.floor(t / 4) + i * 9) % 28), 12, 9, 2)
        c.fillStyle = '#7aa6c2'
        for (let e = 0; e < 5; e++) c.fillRect(x + 11 + e * 8, 17 - ((e * 5 + i) % 4), 6, 5 + ((e * 5 + i) % 4))
        c.fillStyle = '#8a5a30'
        c.fillRect(x + 28, 8, 2, 15)
        if (i % 2 === 0) {
            caja(c, x + 60, 8, 15, 14, '#c98f58', '#e0b07c')
            ;['#ffe9a8', '#ff8ab0', '#b8f3ff', '#7dff9a'].forEach((tono, n) => {
                c.fillStyle = tono
                c.fillRect(x + 62 + (n % 2) * 6, 10 + Math.floor(n / 2) * 6, 4, 4)
            })
        } else {
            caja(c, x + 61, 8, 13, 13, '#ffffff', '#ffffff')
            c.fillStyle = BORDE
            c.fillRect(x + 67, 10, 1, 5)
            c.fillRect(x + 67, 14, t % 8 < 4 ? 4 : 3, 1)
        }
    }
}

function silla(c, x, y, color, lado) {
    const oscuro = mezclar(color.b, '#1a1026', 0.35)
    c.fillStyle = 'rgb(0 0 0 / .2)'
    c.fillRect(x - 9, y - 2, 18, 4)
    c.fillStyle = '#3d3847'
    c.fillRect(x - 8, y - 2, 17, 2)
    c.fillRect(x - 1, y - 6, 3, 5)
    if (lado) caja(c, x - 13, y - 20, 8, 17, oscuro, color.b)
    else caja(c, x - 10, y - 20, 21, 17, oscuro, color.b)
}

function tabla(c, x, y, w, h) {
    c.fillStyle = BORDE
    c.fillRect(x, y, w, h)
    c.fillStyle = '#e8d2a6'
    c.fillRect(x + 1, y + 1, w - 2, h - 2)
    c.fillStyle = '#f5e6c4'
    c.fillRect(x + 1, y + 1, w - 2, 1)
}

// Monitor largo y curvo. Se arma con tiras, siguiendo la curva
function monitorHorizontal(c, x, y, largo, t, n) {
    const mitad = Math.floor(largo / 2)
    const curva = (d) => Math.round((d / mitad) ** 2 * 4)
    c.fillStyle = '#1a1622'
    c.fillRect(x - 6, y - 1, 13, 3)
    for (let d = -mitad; d <= mitad; d++) {
        const base = y + curva(d)
        c.fillStyle = '#14111b'
        c.fillRect(x + d, base - 16, 1, 16)
        if (Math.abs(d) >= mitad) continue
        c.fillStyle = ['#12324a', '#14402a', '#2b1b4a', '#3d1a24'][n % 4]
        c.fillRect(x + d, base - 15, 1, 13)
    }
    pantalla(c, x, y, mitad, curva, t, n)
}

// Lo que se ve en cada pantalla
function pantalla(c, x, y, mitad, curva, t, n) {
    const p = (d, alto, w, h, tono) => {
        c.fillStyle = tono
        for (let i = 0; i < w; i++) if (Math.abs(d + i) < mitad - 1) c.fillRect(x + d + i, y + curva(d + i) - 15 + alto, 1, h)
    }
    if (n % 4 === 0) {
        for (let f = 0; f < 4; f++) {
            p(-mitad + 3 + (f % 2) * 3, 2 + f * 3, 6 + ((t + f * 5) % 9), 1, '#7dff9a')
            p(2, 2 + f * 3, 5 + ((f * 7) % 10), 1, '#6fe3ff')
        }
    } else if (n % 4 === 1) {
        // Partido de fútbol
        p(-mitad + 2, 1, mitad * 2 - 4, 11, '#2f8f4f')
        p(0, 1, 1, 11, '#d7ecc8')
        p(Math.round(Math.sin(t / 5 + n) * (mitad - 6)), 6 + (t % 3), 2, 2, '#ffffff')
        p(-mitad + 4, 5 + Math.round(Math.sin(t / 4) * 3), 2, 4, '#ff5a5f')
        p(mitad - 6, 5 + Math.round(Math.cos(t / 4) * 3), 2, 4, '#6fa8ff')
    } else if (n % 4 === 2) {
        // Marcianitos
        for (let f = 0; f < 4; f++) p(-12 + f * 7 + Math.floor(t / 4) % 4, 2 + (f % 2) * 3, 4, 2, '#ff7ab8')
        p(Math.round(Math.sin(t / 6 + n) * 10), 10, 4, 2, '#7dff9a')
        p(2, 9 - (t % 6), 1, 2, '#ffffff')
    } else {
        // Gráfico
        for (let i = 0; i < 8; i++) {
            const alto = 3 + Math.round(Math.abs(Math.sin(t / 14 + i)) * 7)
            p(-mitad + 4 + i * 5, 12 - alto, 3, alto, '#ffb347')
        }
    }
}

// Los de los lados se ven de canto, con la pantalla hacia el centro
function monitorVertical(c, x, y, largo, derecha, t, n) {
    const mitad = Math.floor(largo / 2)
    const s = derecha ? -1 : 1
    const fondo = ['#1d5f8a', '#2f8f4f', '#5a3a9a', '#a3472f'][n % 4]
    const brillo = ['#7dff9a', '#ffffff', '#ff7ab8', '#ffd23f'][n % 4]
    const tira = (px, ancho, yy, alto, tono) => {
        c.fillStyle = tono
        c.fillRect(s > 0 ? px : px - ancho + 1, yy, ancho, alto)
    }
    for (let d = -mitad; d <= mitad; d++) {
        const px = x + s * Math.round((d / mitad) ** 2 * 3)
        const punta = Math.abs(d) >= mitad - 1
        tira(px - s * 4, 11, y + d - 10, 13, '#14111b')
        tira(px - s * 3, 3, y + d - 10, 12, punta ? '#14111b' : '#e9ebf0')
        tira(px, 6, y + d - 10, 12, punta ? '#14111b' : fondo)
        if (!punta && (d + Math.floor(t / 3) + 90) % 9 === 0) tira(px + s * 2, 2, y + d - 10, 1, brillo)
    }
}

// Qué hace cada oso: escribe, parpadea, celebra o duerme
function animo(n, t) {
    const serio = lista[n % lista.length].serio
    const reloj = (t + n * 37) % 130
    if (n % 9 === 4 && !serio) return { gesto: 'dormido', salto: 0, manos: 0 }
    if (reloj < 12 && !serio) return { gesto: 'feliz', salto: [0, 2, 4, 2][reloj % 4], manos: reloj }
    return { gesto: reloj % 34 === 0 ? 'parpadeo' : '', salto: 0, manos: Math.floor(t / 2) + n }
}

// Mesa redonda
function mesaRedonda(c, x, y, rx, ry) {
    const disco = (dy, ax, ay, tono) => {
        c.fillStyle = tono
        for (let j = -ay; j <= ay; j++) {
            const w = Math.round(ax * Math.sqrt(1 - (j / (ay + 0.5)) ** 2))
            c.fillRect(x - w, y + dy + j, w * 2 + 1, 1)
        }
    }
    disco(9, rx - 3, ry - 2, 'rgb(0 0 0 / .18)')
    disco(4, rx + 1, ry + 1, BORDE)
    disco(4, rx, ry, '#a8703f')
    disco(0, rx + 1, ry + 1, BORDE)
    disco(0, rx, ry, '#dcb27a')
    disco(-1, rx - 2, ry - 2, '#ebc892')
}

function comida(c, x, y, n, t) {
    if (n % 3 === 0) {
        // Pizza
        c.fillStyle = BORDE
        c.fillRect(x - 10, y - 6, 20, 11)
        c.fillStyle = '#e0a03c'
        c.fillRect(x - 9, y - 5, 18, 9)
        c.fillStyle = '#f5c96a'
        c.fillRect(x - 8, y - 4, 16, 7)
        c.fillStyle = '#d5303c'
        for (const [dx, dy] of [[-6, -3], [0, -1], [4, -3], [-3, 1], [5, 1]]) c.fillRect(x + dx, y + dy, 2, 2)
    } else if (n % 3 === 1) {
        // Cartas
        for (const [dx, tono] of [[-9, '#ffffff'], [-2, '#ff8a8a'], [5, '#8ab8ff']]) caja(c, x + dx, y - 4, 6, 8, tono, '#ffffff')
    } else {
        // Dado saltando
        const salto = [0, 2, 4, 3, 1, 0, 0, 0][t % 8]
        caja(c, x - 4, y - 4 - salto, 8, 8, '#ffffff', '#ffffff')
        c.fillStyle = BORDE
        c.fillRect(x - 2, y - 2 - salto, 1, 1)
        c.fillRect(x + 1, y + 1 - salto, 1, 1)
    }
    for (const dx of [-17, 13]) {
        caja(c, x + dx, y - 2, 5, 5, '#ffffff', '#ffffff')
        c.fillStyle = '#ffffff'
        c.fillRect(x + dx + 2, y - 5 - (t % 4), 1, 1)
    }
}

function planta(c, x, base) {
    for (const [dx, alto] of [[-5, 9], [-2, 13], [1, 14], [4, 10]]) {
        c.fillStyle = dx % 2 ? '#4f8a43' : '#3d6b34'
        c.fillRect(x + dx, base - 8 - alto, 3, alto)
    }
    caja(c, x - 5, base - 9, 11, 9, '#c2693f', '#e08c5c')
}

export function crearPortada(lienzo, W, H) {
    lienzo.width = W
    lienzo.height = H
    const c = lienzo.getContext('2d')
    c.imageSmoothingEnabled = false
    const base = crearBase(W, H)
    const { arriba, lado, abajo } = PARED

    const filas = puestos(ESQUINA, W - ESQUINA, 44)
    const columnas = puestos(arriba + MESA + 17, H - abajo - 8, 33)
    const total = filas.length + columnas.length

    // Tres mesas redondas en el centro, con la misma separación
    const zona = { arriba: arriba + 56, abajo: H - abajo - 10 }
    const tercio = (zona.abajo - zona.arriba) / 3
    const ry = Math.max(8, Math.min(15, Math.floor((tercio - 17) / 2)))
    const rx = Math.min(Math.round(ry * 2.1), Math.floor((W - 130) / 2))
    const mesas = [0, 1, 2].map((i) => ({ x: Math.round(W / 2), y: Math.round(zona.arriba + tercio * (i + 0.5)) - 2 }))

    const color = (n) => tonos[(n * 3 + Math.floor(n / 5)) % tonos.length]
    function oso(n, x, y, mira, t, espejo = false) {
        const { gesto, salto, manos } = animo(n, t)
        c.save()
        c.translate(x, y - salto)
        if (espejo) c.scale(-1, 1)
        c.drawImage(mini(lista[n % lista.length], color(n), mira, gesto, manos % 2), -16, -32)
        if (gesto === 'dormido' && mira !== 'arriba') {
            const r = [1, 2, 2, 3, 2, 2][Math.floor(t / 4) % 6]
            c.fillStyle = '#4f9fc4'
            c.fillRect(6, -17 - r, r * 2 + 2, r * 2 + 2)
            c.fillStyle = '#c9eefb'
            c.fillRect(7, -16 - r, r * 2, r * 2)
        }
        c.restore()
    }
    // Para los que miran a la izquierda, se da vuelta todo
    function alReves(x, pintar) {
        c.save()
        c.translate(x * 2, 0)
        c.scale(-1, 1)
        pintar()
        c.restore()
    }
    const raya = (x, y, w, h) => {
        c.fillStyle = '#8a5a30'
        c.fillRect(Math.round(x), Math.round(y), w, h)
    }

    return (t) => {
        c.drawImage(base, 0, 0)
        pared(c, W, t)
        const ancho = W - lado * 2

        // Escritorios de arriba y de los lados, pegados a la pared
        tabla(c, lado, arriba - 2, ancho, MESA)
        c.fillStyle = BORDE
        c.fillRect(lado, arriba + MESA - 3, ancho, 8)
        c.fillStyle = '#b98149'
        c.fillRect(lado + 1, arriba + MESA - 2, ancho - 2, 6)
        c.fillStyle = 'rgb(0 0 0 / .16)'
        c.fillRect(lado, arriba + MESA + 5, ancho, 4)
        for (const x of [lado, W - lado - MESA]) {
            tabla(c, x, arriba + 8, MESA, H - arriba - abajo - 8)
            c.fillStyle = '#e8d2a6'
            c.fillRect(x + 1, arriba + 4, MESA - 2, 10)
        }
        planta(c, lado + 12, arriba + 12)
        planta(c, W - lado - 12, arriba + 12)

        filas.forEach(({ centro, largo }, i) => {
            if (i) raya(centro - largo / 2 - 1, arriba - 1, 1, MESA + 6)
            monitorHorizontal(c, centro, arriba + 5, largo - 1, t, i)
            caja(c, centro - 8, arriba + 9, 17, 5, '#4a4552', '#7b7585')
            caja(c, centro + 13, arriba + 9, 5, 5, '#ffffff', '#ffffff')
        })
        filas.forEach(({ centro }, i) => {
            oso(i, centro, arriba + 49, 'arriba', t)
            silla(c, centro, arriba + 51, color(i), false)
        })

        // Lados
        columnas.forEach(({ centro, largo }, i) => {
            monitorVertical(c, lado + 6, centro + 6, largo - 2, false, t, i)
            monitorVertical(c, W - lado - 7, centro + 6, largo - 2, true, t, i + 2)
        })
        columnas.forEach(({ centro }, i) => {
            const y = centro + 19
            const n = filas.length + i
            const x = lado + MESA + 16
            alReves(x, () => silla(c, x, y, color(n), true))
            oso(n, x, y, 'lado', t, true)
            silla(c, W - x, y, color(total + i), true)
            oso(total + i, W - x, y, 'lado', t)
        })

        mesas.forEach(({ x, y }, i) => {
            mesaRedonda(c, x, y, rx, ry)
            comida(c, x, y, i, t)
        })
    }
}
