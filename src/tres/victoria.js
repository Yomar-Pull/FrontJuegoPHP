import * as T from 'three'
import { ALTO, ANCHO, crearCartel } from '../juego/dibujos/carteles.js'
import { colores } from '../juego/dibujos/personajes.js'
import { celebraciones, elegirCelebracion } from './celebraciones.js'
import { crearOso, gestos } from './oso.js'
import { caja, compactar, grupo, pintado } from './piezas.js'
import { crearChispas, PISO, ponerRing } from './ring.js'

const BORDE = 4.2
const EN_RING = 6 // los demás festejan al lado
const COSTADO = 6.4
// Los momentos, en segundos
const REMATE = 1.3
const SUBEN = 2.1
export const CELEBRAN = 3.3

const limitar = (n) => Math.min(1, Math.max(0, n))

// El ring de noche, con público. Tiene tres partes: el remate, sube el equipo y la celebración.
// Los datos que recibe de React, una sola vez:
// { ganan, pierden, empate, fondo, juego, numero, celebracion, espera }
// "ganan" y "pierden" son listas de { nombre, personaje, color }. "celebracion" es opcional: si falta, se elige sola.
export function crearVictoria() {
    const escena = new T.Scene()
    let obra = null

    return {
        escena,
        desde: [2.6, 5.4, 15],
        quieto: 60, // el segundo que se ve cuando no se quieren animaciones
        letreros: [],
        cambiar(datos) {
            if (obra) return
            obra = armar(escena, datos)
            this.letreros = obra.letreros
        },
        mirar(angosto) {
            return obra.mirar(angosto)
        },
        mover(t) {
            obra.mover(t)
            for (const letrero of this.letreros) letrero.visible = obra.conNombres
        },
    }
}

function armar(escena, { ganan, pierden, empate, fondo, juego, numero, celebracion, espera = 0 }) {
    escena.background = new T.Color(fondo).lerp(new T.Color('#0d0616'), 0.75)
    iluminar(escena, ganan[0].color.b, (pierden[0] ?? ganan.at(-1)).color.b)
    caja(escena, [80, 0.4, 80], `#${new T.Color(fondo).lerp(new T.Color('#0d0616'), 0.35).getHexString()}`, [0, -0.2, 0])
    ponerBanderas(escena, juego)
    const publico = ponerPublico(escena)
    const ring = ponerRing(escena, [0, 0, 0], BORDE)

    const enRing = ganan.slice(0, EN_RING)
    const elegida = celebraciones[celebracion] ?? elegirCelebracion(enRing.length, empate, numero)
    const puestos = elegida.puestos(enRing.length, BORDE)
    const alCostado = (lado, i) => [lado * (COSTADO + Math.floor(i / 5) * 1.7), 0, 2.6 - (i % 5) * 1.75, (-lado * Math.PI) / 2]

    const nacer = ({ personaje, color: tonos }, lugar) => {
        const oso = crearOso(ring, personaje, tonos)
        oso.inicio = lugar
        poner(oso, lugar)
        return oso
    }
    const ganadores = enRing.map((quien, i) => Object.assign(nacer(quien, alCostado(-1, i)), { puesto: puestos[i] }))
    const extras = ganan.slice(EN_RING).map((quien, i) => nacer(quien, alCostado(-1, i)))
    const perdedores = pierden.slice(0, 10).map((quien, i) => nacer(quien, alCostado(1, i)))

    // Uno de cada lado hace el remate. En un empate son los dos primeros, y ninguno cae
    const capitan = ganadores[0]
    const rival = empate ? ganadores[1] : perdedores[0]
    const centroA = [-0.95, PISO, 0.6, Math.PI / 2]
    const centroB = [0.95, PISO, 0.6, -Math.PI / 2]
    if (rival) {
        capitan.inicio = centroA
        if (empate) rival.inicio = centroB
    }

    const chispas = crearChispas(ring, 1.8)
    let celebrar = null
    let angulo = 0

    return {
        conNombres: false,
        letreros: ganadores.map((oso, i) => ({ oso, texto: enRing[i].nombre, visible: false })),
        mirar(angosto) {
            if (angulo < SUBEN && rival) return { centro: [0, PISO + 1.5, 0.6], ancho: angosto ? 6 : 9, alto: 5 }
            const alto = elegida.vista(enRing.length)
            return { centro: [0, alto / 2 + 0.5, 0.4], ancho: angosto ? 8 : 13, alto }
        },
        mover(reloj) {
            // Sin rival no hay remate: empieza cuando sube el equipo
            const t = Math.max(0, reloj - espera) + (rival ? 0 : SUBEN)
            angulo = t
            this.conNombres = t > CELEBRAN
            publico(reloj)
            extras.forEach((oso) => gestos.festeja(oso, t))
            perdedores.forEach((oso) => gestos[t > CELEBRAN ? 'aplaude' : 'parado'](oso, t))
            chispas(rival ? (t - REMATE - 0.1) / 0.5 : 0, [empate ? 0 : 0.6, PISO + 1.9, 0.9])

            if (t < CELEBRAN) {
                ganadores.forEach((oso, i) => {
                    // Suben de a uno, saltando las cuerdas
                    const avance = limitar((t - SUBEN - i * 0.1) / 0.6)
                    gestos[avance > 0 ? 'festeja' : 'parado'](oso, t)
                    viajar(oso, oso.inicio, oso.puesto, avance, 2.6)
                })
                if (rival && t < SUBEN) remate(t)
                return
            }
            if (!empate && rival) poner(rival, rival.inicio)
            if (!celebrar) {
                ganadores.forEach((oso) => poner(oso, oso.puesto))
                celebrar = elegida.crear(ring, ganadores)
            }
            celebrar(t - CELEBRAN)
        },
    }

    // Dos golpes de cada uno y el último, que lo manda afuera del ring
    function remate(t) {
        poner(capitan, centroA)
        poner(rival, centroB)
        if (t < REMATE) {
            const turno = Math.floor(t / 0.43) % 2
            const avance = (t % 0.43) / 0.4
            gestos.golpe(turno ? rival : capitan, t, avance)
            gestos.dano(turno ? capitan : rival, t, avance * 1.4 - 0.4)
            return
        }
        const avance = limitar((t - REMATE) / 0.4)
        gestos.golpe(capitan, t, avance)
        if (empate) return gestos.golpe(rival, t, avance)
        gestos.dano(rival, t, 0.5)
        const vuelo = limitar((t - REMATE - 0.15) / 0.65)
        viajar(rival, centroB, rival.inicio, vuelo, 2.8)
        rival.rotation.z = -vuelo * Math.PI * 2
    }
}

function poner(oso, [x, y, z, giro]) {
    oso.piso = y
    oso.position.set(x, y, z)
    oso.rotation.set(0, giro, 0)
}

// Un salto de un lugar a otro
function viajar(oso, [x, y, z, giro], [x2, y2, z2, giro2], avance, altura) {
    if (avance <= 0) return poner(oso, [x, y, z, giro])
    const entre = (a, b) => a + (b - a) * avance
    poner(oso, [entre(x, x2), entre(y, y2), entre(z, z2), entre(giro, giro2)])
    oso.position.y += Math.sin(avance * Math.PI) * altura
}

function iluminar(escena, tono, otro) {
    const foco = new T.DirectionalLight('#fff1d6', 2.5)
    foco.position.set(5, 16, 11)
    foco.castShadow = true
    foco.shadow.mapSize.set(2048, 2048)
    foco.shadow.normalBias = 0.04
    Object.assign(foco.shadow.camera, { left: -10, right: 10, top: 12, bottom: -8, far: 40 })
    const izquierda = new T.DirectionalLight(tono, 1.6)
    izquierda.position.set(-14, 6, -2)
    const derecha = new T.DirectionalLight(otro, 1.2)
    derecha.position.set(14, 6, -4)
    escena.add(new T.HemisphereLight('#cdbcff', '#4a2a5c', 1.5), foco, izquierda, derecha)
}

// El cartel del juego cuelga a los dos lados del ring
function ponerBanderas(escena, { estilo, variante }) {
    const dibujo = pintado(ANCHO, ALTO, (c) => crearCartel(c.canvas, estilo, variante)(0), 0.55)
    for (const lado of [-1, 1]) {
        const bandera = grupo(escena, [lado * 8.6, 4.6, -7.6], -lado * 0.35)
        caja(bandera, [3.9, 6.7, 0.1], '#ffd23f')
        caja(bandera, [3.6, 6.3, 0.16], dibujo)
    }
}

// Tres filas de osos detrás del ring. Cada oso es una sola pieza, para que sean muchos sin costar.
function ponerPublico(escena) {
    const tonos = Object.values(colores)
    const modelos = ['normal', 'bandana', 'audifonos', 'lentes', 'gorra', 'corona'].flatMap((personaje, i) => ['festeja', 'parado'].map((gesto, n) => {
        const modelo = crearOso(new T.Group(), personaje, tonos[(i + n) % tonos.length])
        gestos[gesto](modelo, 0)
        modelo.position.y = 0
        return compactar(modelo, '#8468a8')
    }))
    const osos = []
    for (let fila = 0; fila < 3; fila++) {
        const cuantos = 15 + fila * 3
        const radio = 10.5 + fila * 2.1
        for (let i = 0; i < cuantos; i++) {
            const giro = Math.PI * (1 + (i + 0.5) / cuantos)
            const oso = modelos[(i * 7 + fila * 5) % modelos.length].clone()
            oso.position.set(Math.cos(giro) * radio * 1.15, fila * 1.2, Math.sin(giro) * radio * 0.8)
            oso.rotation.y = -giro - Math.PI / 2
            escena.add(oso)
            osos.push({ oso, alto: oso.position.y, ritmo: 3 + ((i * 3 + fila) % 4) })
        }
    }
    return (t) => osos.forEach(({ oso, alto, ritmo }, i) => { oso.position.y = alto + Math.abs(Math.sin(t * ritmo + i)) * 0.45 })
}
