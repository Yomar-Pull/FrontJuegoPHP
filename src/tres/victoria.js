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
// Los momentos, en segundos de la escena
const REMATE = 1.3
const SUBEN = 2.1
export const CELEBRAN = 3.3
const FILMA = CELEBRAN + 2.6 // hasta acá, las tomas de la entrada; después, las tomas de la fiesta, una tras otra
const ALTURA = PISO + 2.9 // bien arriba de las cuerdas, para que no tapen las caras
// El golpe final va en cámara lenta: medio segundo de la escena dura dos de verdad.
// Por eso, con remate, la celebración empieza a los 3,3 + 1,5 = 4,8 s (el título, en estilos.css, también).
const LENTO = 0.5
const LENTITUD = 4
// Las tomas de la fiesta y cuánto dura cada una. En "comun" vuelve la cámara de siempre y se ven los nombres.
const FIESTA = [['comun', 4], ['vuelta', 3], ['arriba', 3], ['cerca', 3]]
const CICLO = FIESTA.reduce((suma, [, dura]) => suma + dura, 0)

// Pasa del reloj de verdad al de la escena, que va más despacio durante el golpe final
function aEscena(real) {
    if (real <= REMATE) return real
    if (real <= REMATE + LENTO * LENTITUD) return REMATE + (real - REMATE) / LENTITUD
    return real - LENTO * (LENTITUD - 1)
}

// Qué toma de la fiesta va en el segundo t, y cuánto avanzó (de 0 a 1)
function tomaDe(t) {
    let resto = (t - FILMA) % CICLO
    for (const [toma, dura] of FIESTA) {
        if (resto < dura) return [toma, resto / dura]
        resto -= dura
    }
    return ['comun', 0]
}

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
        filmar(camara, t, cabe) {
            return obra.filmar(camara, cabe)
        },
        mover(t) {
            obra.mover(t)
            for (const letrero of this.letreros) letrero.visible = obra.conNombres
        },
    }
}

function armar(escena, { ganan, pierden, empate, fondo, juego, numero, celebracion, espera = 0 }) {
    escena.background = new T.Color(fondo).lerp(new T.Color('#0d0616'), 0.75)
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
    const luces = iluminar(escena, ganan[0].color.b, (pierden[0] ?? ganan.at(-1)).color.b)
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
            const real = Math.max(0, reloj - espera)
            const t = rival ? aEscena(real) : real + SUBEN
            angulo = t
            this.conNombres = t >= FILMA && (quieto || tomaDe(t)[0] === 'comun')
            publico(t)
            luces(t, rival && !quieto ? limitar(1 - Math.abs(t - REMATE - 0.3) / 0.15) : 0)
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
        // Cuatro tomas, como en la tele: la pelea, el golpe final, sube el equipo y la vuelta alrededor de la celebración.
        // Después, las tomas de la fiesta. Devuelve false cuando va la cámara de siempre.
        filmar(camara, cabe) {
            const t = angulo
            if (t >= FILMA) return fiesta(camara, cabe, t)
            if (rival && t < REMATE) {
                // 1. La pelea, de cerca y por arriba de las cuerdas, girando despacio
                const giro = 0.6 - t * 0.3
                tomar(camara, 30)
                const lejos = cabe(4.6, 2.8)
                const golpe = (t % 0.43) / 0.4 > 0.75 ? 0.05 : 0
                camara.position.set(Math.sin(giro) * lejos, ALTURA, 0.6 + Math.cos(giro) * lejos)
                camara.lookAt(0, PISO + 1, 0.6)
                return sacudir(camara, golpe, t)
            }
            if (rival && t < SUBEN) {
                // 2. El golpe final en cámara lenta, de cerca y por detrás del que gana.
                // Cuando vuelve la velocidad, la cámara se abre y sigue al que sale volando.
                const pasa = t - REMATE
                tomar(camara, 30 + 12 * limitar((pasa - LENTO) / 0.25))
                camara.position.set(-5 - pasa * 1.6, PISO + 2 + pasa * 0.8, 3.4 + pasa)
                if (empate) mira.set(0, PISO + 1.2, 0.6)
                else mira.copy(rival.position).setY(rival.position.y + 1).lerp(punto.set(0, PISO + 1.2, 0.6), 0.35)
                camara.lookAt(mira)
                return sacudir(camara, pasa > 0.12 && pasa < 0.4 ? 0.12 : 0, t)
            }
            if (t < CELEBRAN) {
                // 3. Sube el equipo: la toma abierta y baja, casi desde la lona
                tomar(camara, 30)
                const lejos = cabe(15, 6.5) * (1.05 - (t - SUBEN) * 0.1)
                camara.position.set(-1.6, 1.3, 0.4 + lejos)
                camara.lookAt(-1.4, PISO + 1.8, 0.4)
                return true
            }
            // 4. La celebración: la cámara da la vuelta y sube
            const alto = elegida.vista(enRing.length)
            const avance = (t - CELEBRAN) / (FILMA - CELEBRAN)
            const giro = -0.85 + avance * 1.2
            tomar(camara, 30)
            const lejos = cabe(8.5, alto + 0.5)
            camara.position.set(Math.sin(giro) * lejos, PISO + 0.6 + avance * alto, 0.4 + Math.cos(giro) * lejos)
            camara.lookAt(0, alto / 2 + 0.5, 0.4)
            return true
        },
    }

    // Las tomas de la fiesta, en vuelta: la de siempre, una vuelta baja, desde arriba y de cerca al capitán
    function fiesta(camara, cabe, t) {
        const [toma, avance] = tomaDe(t)
        if (toma === 'comun') return false
        const alto = elegida.vista(enRing.length)
        tomar(camara, toma === 'arriba' ? 36 : 30)
        if (toma === 'vuelta') {
            const giro = 0.9 - avance * 1.8
            const lejos = cabe(7, alto) * 0.9
            camara.position.set(Math.sin(giro) * lejos, PISO + 2.4, 0.4 + Math.cos(giro) * lejos)
            camara.lookAt(0, alto * 0.45 + 0.5, 0.4)
        } else if (toma === 'arriba') {
            // Se ven los reflectores moviéndose por la lona
            const giro = avance * 1.2 - 0.6
            camara.position.set(Math.sin(giro) * 5, alto + 10, 0.4 + Math.cos(giro) * 5)
            camara.lookAt(0, PISO, 0.4)
        } else {
            // A altura fija: si lanzan al capitán (Al aire), sale volando por el cuadro y la cámara no lo persigue
            const { x, z } = capitan.position
            const lejos = cabe(3.6, 3.6) * (1.15 - avance * 0.15)
            camara.position.set(x + lejos * 0.25, PISO + 1.5, z + lejos)
            camara.lookAt(x, PISO + 1.5, z)
        }
        return true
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

const mira = new T.Vector3()
const punto = new T.Vector3()

// Cambia la apertura de la cámara (más chica, más de cerca)
function tomar(camara, apertura) {
    if (camara.fov === apertura) return
    camara.fov = apertura
    camara.updateProjectionMatrix()
}

// Tiembla la cámara cuando algo pega. Siempre devuelve true, la cámara ya está puesta.
function sacudir(camara, fuerza, t) {
    camara.position.x += Math.sin(t * 90) * fuerza
    camara.position.y += Math.cos(t * 77) * fuerza
    return true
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

// Las luces cambian con la fiesta. Devuelve luces(t, golpe): "golpe" (de 0 a 1) es el destello del golpe final.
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
    const blanco = new T.Color('#cdbcff')
    const tinte = new T.Color()
    const cielo = new T.HemisphereLight(blanco, '#4a2a5c', 1.5)
    escena.add(cielo, foco, izquierda, derecha)

    // Cuatro reflectores sobre el ring: el color del equipo y tres que van cambiando de color.
    // Se prenden cuando sube el equipo, se mueven por la lona y laten como música.
    const reflectores = [tono, '#ffd23f', '#ff4fa3', '#3fe0d0'].map((color, i) => {
        const luz = new T.SpotLight(color, 0, 0, 0.3, 0.45, 0)
        luz.position.set(Math.cos((i * Math.PI) / 2) * 7, 13, 0.6 + Math.sin((i * Math.PI) / 2) * 5)
        escena.add(luz, luz.target)
        return luz
    })
    const brillo = (t, desde, cuanto) => limitar((t - desde) / cuanto)

    return (t, golpe) => {
        const fiesta = brillo(t, SUBEN, 0.6)
        // En el remate baja la luz general, para que se note el destello del golpe.
        // En la fiesta baja más y va cambiando de color, así mandan los reflectores.
        const late = Math.abs(Math.sin(t * Math.PI * 2))
        cielo.intensity = 1.5 - 0.4 * brillo(t, 0.2, 0.8) * (1 - fiesta) - 0.8 * fiesta + 0.3 * late * fiesta
        cielo.color.copy(blanco).lerp(tinte.setHSL((t * 0.06) % 1, 0.8, 0.7), fiesta * 0.7)
        foco.intensity = 2.5 + golpe * 6 - fiesta * 1.4
        izquierda.intensity = 1.6 * (1 - fiesta * 0.5 + fiesta * 0.5 * Math.sin(t * 2))
        derecha.intensity = 1.2 * (1 - fiesta * 0.5 - fiesta * 0.5 * Math.sin(t * 2))
        reflectores.forEach((luz, i) => {
            luz.intensity = fiesta * (3.5 + 3.5 * Math.max(0, Math.sin(t * Math.PI * 2 + i * 1.6)))
            luz.target.position.set(Math.cos(t * 1.3 + i * 1.6) * 3, PISO, 0.6 + Math.sin(t * 1.7 + i) * 2.5)
            if (i) luz.color.setHSL((i * 0.27 + t * 0.07) % 1, 1, 0.5)
        })
    }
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
    const modelos = ['normal', 'bandana', 'audifonos', 'lentes', 'gorra', 'corona', 'koala', 'pandarojo', 'peluche', 'negro'].flatMap((personaje, i) => ['festeja', 'parado'].map((gesto, n) => {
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
