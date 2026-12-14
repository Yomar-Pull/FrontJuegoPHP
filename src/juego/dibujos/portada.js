// La portada: la oficina vista desde arriba y un poco inclinada.
// Los escritorios van contra tres paredes, con las sillas por dentro y los osos mirando hacia afuera.
// Es angosta y alta. En el centro hay tres mesas redondas, una debajo de otra.
// Aquí están los muebles y el techo. Los osos los mueve la escena Inicio.
import { caja, mezclar } from './estadio.js'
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
function puestos(desde, hasta, cantidad) {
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

// Silla vista de atrás o de costado. El punto de apoyo está en (15, 24)
export function crearSilla(color, lado) {
    const lienzo = document.createElement('canvas')
    lienzo.width = 30
    lienzo.height = 28
    const c = lienzo.getContext('2d')
    const [x, y] = [15, 24]
    const oscuro = mezclar(color.b, '#1a1026', 0.35)
    c.fillStyle = 'rgb(0 0 0 / .2)'
    c.fillRect(x - 9, y - 2, 18, 4)
    c.fillStyle = '#3d3847'
    c.fillRect(x - 8, y - 2, 17, 2)
    c.fillRect(x - 1, y - 6, 3, 5)
    if (lado) {
        caja(c, x - 8, y - 9, 14, 5, oscuro, color.b)
        caja(c, x - 13, y - 20, 8, 17, oscuro, color.b)
    }
    else caja(c, x - 10, y - 20, 21, 17, oscuro, color.b)
    return lienzo
}

// El techo del edificio, con una canchita pintada
export function crearTecho(W, H) {
    const lienzo = document.createElement('canvas')
    lienzo.width = W
    lienzo.height = H
    const c = lienzo.getContext('2d')
    const p = (x, y, w, h, tono) => {
        c.fillStyle = tono
        c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
    }
    const marco = (x, y, w, h) => {
        c.strokeStyle = '#f7f4e4'
        c.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(w) - 1, Math.round(h) - 1)
    }
    p(0, 0, W, H, '#2f2739')
    p(1, 1, W - 2, H - 2, '#e6d6ab')
    p(6, 6, W - 12, H - 12, '#4b3d45')
    p(9, 9, W - 15, H - 15, '#a5786a')
    for (let i = 0; i < 90; i++) p(12 + ((i * 73) % (W - 30)), 12 + ((i * 131) % (H - 28)), 3 + (i % 5), 2 + (i % 3), i % 2 ? '#94695d' : '#b08476')

    // La canchita
    const [x, y, w, h] = [W * 0.2, H * 0.2, W * 0.6, H * 0.6]
    p(x - 5, y - 5, w + 10, h + 10, '#3f6b3a')
    for (let i = 0; i < 8; i++) p(x - 4, y - 4 + (i * (h + 8)) / 8, w + 8, (h + 8) / 8 + 1, i % 2 ? '#5d9a4c' : '#69a856')
    marco(x, y, w, h)
    p(x, y + h / 2, w, 1, '#f7f4e4')
    for (let a = 0; a < 80; a++) p(x + w / 2 + Math.cos(a) * 17, y + h / 2 + Math.sin(a) * 17, 1, 1, '#f7f4e4')
    p(x + w / 2 - 1, y + h / 2 - 1, 3, 3, '#f7f4e4')
    marco(x + w * 0.25, y, w * 0.5, 22)
    marco(x + w * 0.25, y + h - 22, w * 0.5, 22)

    // Aire acondicionado
    for (const [ax, ay] of [[16, 16], [32, 16], [W - 30, 18], [17, H - 32], [W - 46, H - 30], [W - 30, H - 30]]) {
        p(ax + 3, ay + 3, 12, 10, '#4b3d45')
        p(ax, ay, 12, 9, '#b9c0c6')
        p(ax, ay, 12, 1, '#eef1f3')
        p(ax + 3, ay + 3, 5, 4, '#77808a')
    }
    return lienzo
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
        c.fillStyle = '#1b2233'
        c.fillRect(x + d, base - 15, 1, 13)
    }
    pantalla(c, x, y, mitad, curva, t, n)
}

// Todos programan: líneas de código que se van escribiendo
const sintaxis = ['#7dff9a', '#6fe3ff', '#ff9ad5', '#ffd667']
function pantalla(c, x, y, mitad, curva, t, n) {
    const p = (d, fila, w, tono) => {
        c.fillStyle = tono
        for (let i = 0; i < w; i++) if (Math.abs(d + i) < mitad - 1) c.fillRect(x + d + i, y + curva(d + i) - 13 + fila * 2, 1, 1)
    }
    const sube = Math.floor((t + n * 11) / 26)
    const escribe = (t + n * 11) % 26
    for (const [inicio, seccion] of [[-mitad + 3, 0], [2, 1]]) {
        for (let fila = 0; fila < 5; fila++) {
            const k = fila + sube + seccion * 5 + n
            const sangria = (k * 2) % 6
            const largo = 5 + ((k * 7) % (mitad - 13))
            const actual = fila === 4 && seccion === 0
            p(inicio + sangria, fila, actual ? Math.min(largo, escribe) : largo, sintaxis[k % 4])
            if (actual && t % 4 < 2) p(inicio + sangria + Math.min(largo, escribe) + 1, fila, 1, '#ffffff')
        }
    }
}

// Los de los lados se ven de canto, con la pantalla hacia el centro
function monitorVertical(c, x, y, largo, derecha, t, n) {
    const mitad = Math.floor(largo / 2)
    const s = derecha ? -1 : 1
    const tira = (px, ancho, yy, alto, tono) => {
        c.fillStyle = tono
        c.fillRect(s > 0 ? px : px - ancho + 1, yy, ancho, alto)
    }
    for (let d = -mitad; d <= mitad; d++) {
        const px = x + s * Math.round((d / mitad) ** 2 * 3)
        const punta = Math.abs(d) >= mitad - 1
        tira(px - s * 4, 11, y + d - 10, 13, '#14111b')
        tira(px - s * 3, 3, y + d - 10, 12, punta ? '#14111b' : '#e9ebf0')
        tira(px, 6, y + d - 10, 12, punta ? '#14111b' : '#1b2233')
        // Líneas de código
        const k = d + mitad + Math.floor((t + n * 11) / 10)
        if (!punta && k % 3 === 0) tira(px + s, 2 + (k % 4), y + d - 10, 1, sintaxis[(k / 3) % 4])
    }
}

// Todos programan: mueven las manos y a veces parpadean
export function animo(n, t) {
    const reloj = (t + n * 37) % 34
    return { gesto: reloj === 0 ? 'parpadeo' : '', manos: Math.floor(t / 2) + n }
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

// Los muebles de la oficina. Devuelve:
//   puestos  dónde se sienta cada oso, hacia dónde mira, quién es y de qué color
//   mesas    las mesas redondas { x, y, rx }
//   dibujar  pinta los muebles en el momento t, con las pantallas encendidas
export function crearPortada(lienzo, W, H) {
    lienzo.width = W
    lienzo.height = H
    const c = lienzo.getContext('2d')
    c.imageSmoothingEnabled = false
    const base = crearBase(W, H)
    const { arriba, lado, abajo } = PARED

    const filas = puestos(ESQUINA, W - ESQUINA, 2)
    const columnas = puestos(arriba + MESA + 22, H - abajo - 10, 4)
    const total = filas.length + columnas.length

    // Tres mesas redondas en el centro, con la misma separación
    const zona = { arriba: arriba + 56, abajo: H - abajo - 10 }
    const tercio = (zona.abajo - zona.arriba) / 3
    const ry = Math.max(8, Math.min(13, Math.floor((tercio - 17) / 2)))
    const rx = Math.min(Math.round(ry * 2.1), Math.floor((W - 130) / 2))
    const mesas = [0, 1, 2].map((i) => ({ x: Math.round(W / 2), y: Math.round(zona.arriba + tercio * (i + 0.5)) - 2, rx }))

    const color = (n) => tonos[(n * 3 + Math.floor(n / 5)) % tonos.length]
    // "espejo" es para los que miran a la izquierda
    const puesto = (n, x, y, mira, espejo = false) => ({ x, y, mira, espejo, oso: lista[n % lista.length], color: color(n) })
    const lugares = filas.map(({ centro }, i) => puesto(i, centro, arriba + 49, 'arriba'))
    columnas.forEach(({ centro }, i) => {
        const x = lado + MESA + 16
        lugares.push(puesto(filas.length + i, x, centro + 19, 'lado', true), puesto(total + i, W - x, centro + 19, 'lado'))
    })

    const raya = (x, y, w, h) => {
        c.fillStyle = '#8a5a30'
        c.fillRect(Math.round(x), Math.round(y), w, h)
    }

    const dibujar = (t) => {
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

        // Lados
        columnas.forEach(({ centro, largo }, i) => {
            monitorVertical(c, lado + 6, centro + 6, largo - 2, false, t, i)
            monitorVertical(c, W - lado - 7, centro + 6, largo - 2, true, t, i + 2)
        })

        mesas.forEach(({ x, y }, i) => {
            mesaRedonda(c, x, y, rx, ry)
            comida(c, x, y, i, t)
        })
    }
    return { puestos: lugares, mesas, dibujar }
}
