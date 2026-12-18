import * as T from 'three'
import { caja, grupo, pintado, tubo } from './piezas.js'

// El sello del fixture: cuando termina un partido del torneo, el fixture aparece en 3D sobre una mesa,
// la cámara se acerca a la casilla de ese partido, un sello del color del ganador la marca (con un golpe de
// cámara y un destello) y después la cámara se va al partido que sigue, que se prende.
// Los datos que recibe de React, una sola vez:
// { equipos: [{ id, color: { b, fondo } }], partidos: [primera vuelta, en orden], jugado: id, siguiente: id | null,
//   ganador: lugar del equipo ganador en "equipos", o null si fue empate }

// Los tiempos, en segundos. Dura lo mismo que la animación de la página (ver .sello en estilos.css)
const BAJA = 1.35 // el sello toca la casilla
const SIGUE = 2.7 // la cámara se va al partido que sigue
export const DURA = 4.3

const PASO = 1.16 // de una casilla a la otra
const LADO = 1 // lo que mide una casilla
const ALTO = 0.14 // lo que sobresale una casilla

const limitar = (n) => Math.min(1, Math.max(0, n))
const suave = (n) => n * n * (3 - 2 * n)

// Un cuadrado con un texto al medio, para las casillas y los números de los equipos
const rotulo = (fondo, letra, texto, tam = 8) => pintado(40, 40, (c) => {
    c.fillStyle = fondo
    c.fillRect(0, 0, 40, 40)
    if (!texto) return
    c.fillStyle = letra
    c.font = `${tam}px "Press Start 2P"`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(texto, 20, 21)
})

// La marca de un sello: "GANA", el número del ganador y el marcador, o "EMPATE". Va sobre la casilla, como tinta.
function marcaDe(tinta, numero, marcador) {
    const marca = new T.Mesh(new T.PlaneGeometry(LADO * 1.02, LADO * 1.02), new T.MeshBasicMaterial({
        transparent: true,
        map: pintado(64, 64, (c) => {
            c.strokeStyle = tinta
            c.lineWidth = 4
            c.strokeRect(4, 4, 56, 56)
            c.fillStyle = tinta
            c.textAlign = 'center'
            c.textBaseline = 'middle'
            c.font = '8px "Press Start 2P"'
            if (numero) {
                c.fillText('GANA', 32, 16)
                c.font = '16px "Press Start 2P"'
                c.fillText(String(numero), 32, 33)
            } else {
                c.fillText('EMPATE', 32, 26)
            }
            c.font = '8px "Press Start 2P"'
            c.fillText(marcador, 32, numero ? 50 : 42)
        }).map,
    }))
    marca.rotation.set(-Math.PI / 2, 0, 0.2)
    return marca
}

export function crearSello() {
    const escena = new T.Scene()
    escena.background = new T.Color('#0d0616')
    let obra = null

    return {
        escena,
        letreros: [],
        desde: [0, 1.4, 1],
        quieto: DURA,
        cambiar(datos) {
            obra ??= armar(escena, datos)
        },
        mover(t) {
            obra?.mover(t)
        },
        filmar(camara, t) {
            obra?.filmar(camara, t)
            return true
        },
        // Sin movimiento: todo el fixture de una vez, ya sellado
        mirar() {
            const n = (obra?.cuantos ?? 4) + 1
            return { centro: [0, 0, 0], ancho: n * PASO + 1, alto: n * PASO + 1 }
        },
    }
}

function armar(escena, { equipos, partidos, jugado, siguiente, ganador }) {
    const n = equipos.length
    // La fila y la columna 0 son los números de los equipos; las casillas empiezan en 1
    const lugar = (k) => (k - n / 2) * PASO
    const tinta = ganador === null ? '#7a5a3a' : equipos[ganador].color.b

    iluminar(escena)
    caja(escena, [60, 0.4, 60], '#1f1230', [0, -2.4, 0])
    // La mesa y la hoja del fixture
    const hoja = (n + 1) * PASO + 0.7
    caja(escena, [hoja + 2.4, 0.5, hoja + 2.4], '#6b3a1f', [0, -0.45, 0], 0.08)
    caja(escena, [hoja, 0.1, hoja], '#fff6e0', [0, -0.05, 0], 0.03)
    for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) caja(escena, [0.6, 1.8, 0.6], '#3d2014', [x * (hoja / 2 + 0.6), -1.5, z * (hoja / 2 + 0.6)])

    // Los números de los equipos, arriba y a la izquierda
    equipos.forEach((equipo, i) => {
        const numero = rotulo(equipo.color.b, '#fff6e0', String(i + 1), 16)
        caja(escena, [0.7, ALTO, 0.7], numero, [lugar(i + 1), ALTO / 2, lugar(0)])
        caja(escena, [0.7, ALTO, 0.7], numero, [lugar(0), ALTO / 2, lugar(i + 1)])
    })

    const pareja = (p, a, b) => (p.equipo_a_id === a && p.equipo_b_id === b) || (p.equipo_a_id === b && p.equipo_b_id === a)
    let objetivo = null
    let proximo = null
    let casillaJugada = null
    let resultado = null
    let jugando = null
    let marcaNueva = null

    equipos.forEach((fila, i) => {
        equipos.forEach((columna, j) => {
            const x = lugar(j + 1)
            const z = lugar(i + 1)
            if (j === i) {
                caja(escena, [LADO, ALTO * 0.6, LADO], fila.color.fondo, [x, ALTO * 0.3, z])
                return
            }
            if (j < i) {
                // Lo que no se juega queda más bajo y oscuro
                caja(escena, [LADO, 0.04, LADO], rayado(), [x, 0.02, z])
                return
            }
            const partido = partidos.find((p) => pareja(p, fila.id, columna.id))
            const cual = `P${partidos.indexOf(partido) + 1}`
            const suyos = partido?.equipo_a_id === fila.id ? partido.puntos_a : partido?.puntos_b
            const otros = partido?.equipo_a_id === fila.id ? partido.puntos_b : partido?.puntos_a
            // Los partidos jugados son papel con el sello de su ganador (con la tinta de su color)
            const jugadoYa = partido?.estado === 'finalizado'
            const material = jugadoYa ? rotulo('#fff6e0') : rotulo('#e2ddd2', '#5a4a3a', cual)
            const casilla = caja(escena, [LADO, ALTO, LADO], material, [x, ALTO / 2, z], 0.04)
            let marca = null
            if (jugadoYa) {
                const lugarGanador = equipos.findIndex((e) => e.id === partido.ganador_id)
                marca = marcaDe(lugarGanador < 0 ? '#7a5a3a' : equipos[lugarGanador].color.b, lugarGanador + 1, `${suyos}-${otros}`)
                marca.position.set(x, ALTO + 0.012, z)
                escena.add(marca)
            }
            if (partido?.id === jugado) {
                // Hasta que baja el sello se ve como "jugando", sin marca
                objetivo = new T.Vector3(x, ALTO, z)
                casillaJugada = casilla
                resultado = material
                jugando = rotulo('#ffd23f', '#3d2014', cual)
                casilla.material = jugando
                marcaNueva = marca
            }
            if (partido?.id === siguiente) proximo = new T.Vector3(x, ALTO, z)
        })
    })
    objetivo ??= new T.Vector3()

    // El sello: mango, cuello y la goma con la tinta del ganador
    const sello = grupo(escena, [objetivo.x, 6, objetivo.z])
    caja(sello, [0.98, 0.08, 0.98], tinta, [0, 0.04, 0], 0.02)
    caja(sello, [0.92, 0.3, 0.92], '#a8764a', [0, 0.23, 0], 0.06)
    tubo(sello, 0.12, 0.16, 0.55, '#3d2014', [0, 0.65, 0])
    caja(sello, [0.5, 0.42, 0.5], tinta, [0, 1.1, 0], 0.18)

    // La marca que deja el sello es la de su casilla, que aparece al golpear
    const marca = marcaNueva ?? new T.Object3D()
    marca.visible = false

    // El partido que sigue se prende con un marco que parpadea
    const marco = grupo(escena, proximo ? [proximo.x, ALTO, proximo.z] : [0, -10, 0])
    for (const [ancho, fondo, x, z] of [[1.24, 0.1, 0, -0.57], [1.24, 0.1, 0, 0.57], [0.1, 1.24, -0.57, 0], [0.1, 1.24, 0.57, 0]]) {
        caja(marco, [ancho, 0.1, fondo], new T.MeshLambertMaterial({ color: '#ffd23f', emissive: '#ffd23f', emissiveIntensity: 0.9 }), [x, 0.03, z])
    }
    marco.visible = false

    // Un foco que sigue lo que importa y un destello del color del ganador cuando golpea
    const foco = new T.SpotLight('#fff1d6', 90, 14, 0.42, 0.55, 1.2)
    foco.castShadow = true
    foco.shadow.mapSize.set(1024, 1024)
    foco.shadow.normalBias = 0.02
    escena.add(foco, foco.target)
    const destello = new T.PointLight(tinta, 0, 8, 1.5)
    destello.position.set(objetivo.x, 0.9, objetivo.z)
    escena.add(destello)

    const mira = new T.Vector3()
    const hacia = new T.Vector3()
    const ancho = new T.Vector3(0, 7 + n * 1.1, 5 + n * 0.9)

    return {
        cuantos: n,
        mover(t) {
            // Baja cada vez más rápido, aprieta un momento y se va hacia arriba y a un costado
            const cae = limitar((t - (BAJA - 0.5)) / 0.5)
            const sube = limitar((t - BAJA - 0.35) / 0.6)
            sello.position.y = t < BAJA ? ALTO + (1 - cae * cae) * 5 : ALTO + suave(sube) * 5
            sello.position.x = objetivo.x + suave(sube) * 2.5
            sello.rotation.z = -suave(sube) * 0.5
            const aprieta = t >= BAJA && t < BAJA + 0.35
            sello.scale.set(1, aprieta ? 0.9 : 1, 1)
            sello.visible = t > BAJA - 0.7 && sube < 1

            const golpeo = t >= BAJA
            if (casillaJugada) casillaJugada.material = golpeo ? resultado : jugando
            marca.visible = golpeo
            marca.scale.setScalar(golpeo ? 1 + Math.max(0, 0.35 - (t - BAJA) * 3) : 1)
            destello.intensity = golpeo ? 45 * Math.exp(-(t - BAJA) * 5) : 0

            // El foco va de la casilla jugada a la que sigue
            const pasa = proximo ? suave(limitar((t - SIGUE) / 0.8)) : 0
            hacia.copy(objetivo).lerp(proximo ?? objetivo, pasa)
            foco.position.set(hacia.x + 0.8, 6.5, hacia.z + 1.6)
            foco.target.position.copy(hacia)
            foco.intensity = 90 + (golpeo ? 60 * Math.exp(-(t - BAJA) * 4) : 0)

            marco.visible = Boolean(proximo) && t > SIGUE + 0.5 && Math.floor(t * 4) % 2 === 0
        },
        filmar(camara, t) {
            camara.near = 0.1
            camara.fov = 40
            // En una pantalla angosta (celular parado) la cámara va más lejos, para que entre la casilla y sus vecinas
            const lejos = camara.aspect < 1 ? 1.8 : 1
            const punto = (desde, x, y, z) => new T.Vector3(desde.x + x * lejos, desde.y + y * lejos, desde.z + z * lejos)
            if (t < BAJA - 0.55) {
                // 1. Todo el fixture desde arriba, y se acerca a la casilla del partido
                const va = suave(limitar(t / (BAJA - 0.55)))
                camara.position.copy(ancho).lerp(punto(objetivo, 0.9, 3.6, 3.1), va)
                mira.set(0, 0, 0).lerp(objetivo, va)
            } else if (t < BAJA + 0.9) {
                // 2. Bien cerca y de costado, para ver bajar el sello
                const va = (t - BAJA + 0.55) / 1.45
                camara.position.copy(punto(objetivo, 1.9 - va * 0.4, 1.3 + va * 0.2, 2.4 - va * 0.3))
                mira.copy(objetivo).setY(0.45 - va * 0.3)
            } else if (t < SIGUE) {
                // 3. Sube un poco para que se lea la marca
                const va = suave(limitar((t - BAJA - 0.9) / 0.4))
                camara.position.copy(punto(objetivo, 1.5, 1.5, 2.1)).lerp(punto(objetivo, 0.3, 3.2, 2.2), va)
                mira.copy(objetivo)
            } else if (proximo) {
                // 4. Se va al partido que sigue
                const va = suave(limitar((t - SIGUE) / 0.8))
                camara.position.copy(punto(objetivo, 0.3, 3.2, 2.2)).lerp(punto(proximo, 0.2, 3.6, 2.6), va)
                mira.copy(objetivo).lerp(proximo, va)
            } else {
                // 4. Sin partido que siga (espera el desempate): vuelve a todo el fixture
                const va = suave(limitar((t - SIGUE) / 0.9))
                camara.position.copy(punto(objetivo, 0.3, 3.2, 2.2)).lerp(ancho, va)
                mira.copy(objetivo).lerp(new T.Vector3(), va)
            }
            // El golpe del sello sacude la cámara
            const sacude = t >= BAJA ? Math.max(0, 1 - (t - BAJA) / 0.3) * 0.08 : 0
            camara.position.x += Math.sin(t * 93) * sacude
            camara.position.y += Math.cos(t * 71) * sacude
            camara.updateProjectionMatrix()
            camara.lookAt(mira)
        },
    }
}

let rayas = null
// Las casillas que no se juegan, con rayas como en el fixture de la página
function rayado() {
    rayas ??= pintado(16, 16, (c) => {
        c.fillStyle = '#1a1026'
        c.fillRect(0, 0, 16, 16)
        c.fillStyle = '#2a1d3a'
        for (let i = -16; i < 16; i += 6) {
            for (let k = 0; k < 16; k++) c.fillRect(i + k, k, 3, 1)
        }
    })
    return rayas
}

function iluminar(escena) {
    // Una luz baja para todo, así lo que importa lo marca el foco
    const luz = new T.DirectionalLight('#fff1d6', 0.7)
    luz.position.set(-3, 10, 6)
    escena.add(new T.HemisphereLight('#8c7ab8', '#1a1026', 0.7), luz)
}
