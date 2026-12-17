import * as T from 'three'
import { crearOso, gestos } from './oso.js'
import { caja, color, grupo, pintado, tubo } from './piezas.js'

// La mesa mide 12 x 6. El paño está en y = 0 y el piso más abajo.
const LARGO = 6
const ANCHO = 3
const R = 0.28 // radio de cada bola
const PISO = -1.8
// Los cortes de cámara, en segundos
const CHOCA = 0.8
const CAE = 1.75
const ABRE = 2.35
export const DURA = 3

const limitar = (n) => Math.min(1, Math.max(0, n))
const suave = (n) => n * n * (3 - 2 * n)

// La bola que entra va desde "salida" hasta la tronera de la esquina, empujada por la blanca
const tronera = new T.Vector3(LARGO - 0.14, 0, -ANCHO + 0.14)
const entrada = new T.Vector3(LARGO - 0.32, R, -ANCHO + 0.32)
const salida = new T.Vector3(2.5, R, -1)
const rumbo = entrada.clone().sub(salida).normalize()
const costado = new T.Vector3(-rumbo.z, 0, rumbo.x) // perpendicular, hacia el frente de la mesa
const blancaSale = salida.clone().addScaledVector(rumbo, -3)
const blancaChoca = salida.clone().addScaledVector(rumbo, -2 * R)
// Donde quedan las otras bolas, lejos del tiro
const lugares = [[-3, 0.8], [-2.2, -1.6], [-4.4, -0.4], [-1.6, -0.9], [1.2, 2], [-4.6, 1.9], [0.6, -2.2], [3.8, 1.4]]

// La repetición de una bola que entra, como un golpe especial: tres cortes de cámara en cámara lenta.
// Los datos que recibe de React, una sola vez:
// { numero, tono, rayada, equipo: { b, guante }, osos: [personaje], mesa: [{ numero, tono, rayada }] }
export function crearTronera() {
    const escena = new T.Scene()
    escena.background = new T.Color('#0d0616')
    let obra = null

    return {
        escena,
        letreros: [],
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
    }
}

function armar(escena, { numero, tono, rayada, equipo, osos = [], mesa = [], festejan = false }) {
    iluminar(escena, equipo.b)
    caja(escena, [60, 0.4, 60], '#1f1230', [0, PISO - 0.2, 0])
    ponerMesa(escena)
    ponerLampara(escena)

    mesa.slice(0, lugares.length).forEach((otra, i) => {
        const bola = crearBola(escena, otra)
        bola.position.set(lugares[i][0], R, lugares[i][1])
        bola.rotation.set(i, i * 2, 0)
    })
    const blanca = crearBola(escena, { tono: '#fff6e0' })
    const bola = crearBola(escena, { numero, tono, rayada })
    const taco = crearTaco(escena)

    // El equipo de la bola mira desde atrás de la tronera: la pierde (todos contra todos) o la mete y festeja (bola 8)
    const testigos = osos.slice(0, 3).map((personaje, i) => {
        const oso = crearOso(escena, personaje, equipo)
        oso.position.set(LARGO - 3.4 + i * 1.6, PISO, -ANCHO - 1.5)
        return oso
    })

    const eje = new T.Vector3()
    const punto = new T.Vector3()
    const mira = new T.Vector3()

    return {
        mover(t) {
            // El taco se echa para atrás y golpea
            const atras = t < 0.35 ? suave(t / 0.35) : 1 - limitar((t - 0.35) / 0.1)
            apuntar(taco, blancaSale, 0.1 + atras * 1.2)
            taco.visible = t < CHOCA + 0.2

            // La blanca corre hasta la otra bola y después casi se frena
            const corre = limitar((t - 0.45) / (CHOCA - 0.45))
            blanca.position.lerpVectors(blancaSale, blancaChoca, corre)
            blanca.position.addScaledVector(rumbo, 0.5 * Math.sqrt(limitar((t - CHOCA) / 1.5)))
            rodar(blanca, blanca.position.distanceTo(blancaSale))

            // La bola rueda en cámara lenta hasta la tronera y cae
            const va = limitar((t - CHOCA) / (CAE - CHOCA))
            bola.position.lerpVectors(salida, entrada, va * (1.15 - 0.15 * va))
            const cae = limitar((t - CAE) / 0.4)
            if (cae > 0) {
                bola.position.lerpVectors(entrada, punto.set(tronera.x, R, tronera.z), limitar(cae * 2))
                bola.position.y = R - cae * cae * 1.6
            }
            rodar(bola, salida.distanceTo(bola.position))

            testigos.forEach((oso, i) => {
                if (t < CAE + 0.2) gestos.guardia(oso, t + i)
                else if (festejan) gestos.festeja(oso, t + i * 0.2)
                else gestos.dano(oso, t, (t - CAE - 0.2) * 2)
            })
        },
        filmar(camara, t) {
            camara.near = 0.1
            camara.up.set(0, 1, 0)
            if (t < CHOCA) {
                // 1. Detrás del taco, bien abajo, acercándose
                const acerca = suave(t / CHOCA)
                camara.fov = 42
                camara.position.copy(blancaSale).addScaledVector(rumbo, -4.2 + acerca * 1.4).addScaledVector(costado, 0.5)
                camara.position.y = R + 0.75 - acerca * 0.3
                mira.copy(salida)
            } else if (t < CAE) {
                // 2. Al lado de la bola, en cámara lenta y con la cámara ladeada
                const va = (t - CHOCA) / (CAE - CHOCA)
                camara.fov = 38
                camara.position.copy(bola.position).addScaledVector(costado, 2.3 - va * 0.5).addScaledVector(rumbo, -1.1)
                camara.position.y = R + 0.55
                mira.copy(bola.position).lerp(entrada, 0.35)
                camara.up.set(Math.sin(0.2) * rumbo.z, Math.cos(0.2), -Math.sin(0.2) * rumbo.x)
            } else if (t < ABRE) {
                // 3. Desde arriba de la tronera, girando, mientras la bola cae
                const gira = (t - CAE) * 0.7
                camara.fov = 34
                camara.position.set(tronera.x - Math.cos(gira) * 1.1, 2.6 - (t - CAE) * 0.6, tronera.z + Math.sin(gira) * 1.1)
                mira.copy(tronera)
            } else {
                // 4. Toda la mesa, con el equipo que perdió la bola
                const abre = suave(limitar((t - ABRE) / 0.4))
                camara.fov = 40
                camara.position.set(-2 - abre * 2, 3.6 + abre, 6.5 + abre * 1.5)
                mira.set(3, 0, -1.6)
            }
            // Cada golpe sacude la cámara un momento
            const sacude = Math.max(0, 1 - (t - CHOCA) / 0.25) * (t >= CHOCA ? 0.07 : 0) + Math.max(0, 1 - (t - CAE - 0.3) / 0.3) * (t >= CAE + 0.3 ? 0.06 : 0)
            camara.position.x += Math.sin(t * 93) * sacude
            camara.position.y += Math.cos(t * 71) * sacude
            camara.updateProjectionMatrix()
            camara.lookAt(mira)
        },
    }

    // Gira la bola como si rodara por el paño
    function rodar(cual, recorrido) {
        eje.set(rumbo.z, 0, -rumbo.x)
        cual.quaternion.setFromAxisAngle(eje, -recorrido / R)
    }
}

// Las bolas lisas van del 1 al 7 y la 8. Las rayadas, del 9 al 15, son blancas con una franja.
function crearBola(padre, { numero, tono, rayada }) {
    const dibujo = pintado(128, 64, (c) => {
        c.fillStyle = rayada ? '#fff6e0' : tono
        c.fillRect(0, 0, 128, 64)
        if (rayada) {
            c.fillStyle = tono
            c.fillRect(0, 18, 128, 28)
        }
        if (!numero) return
        for (const x of [32, 96]) {
            c.fillStyle = '#fff6e0'
            c.beginPath()
            c.arc(x, 32, 14, 0, Math.PI * 2)
            c.fill()
            c.fillStyle = '#1a1026'
            c.font = `${numero > 9 ? 10 : 14}px "Press Start 2P"`
            c.textAlign = 'center'
            c.textBaseline = 'middle'
            c.fillText(String(numero), x, 34)
        }
    })
    const bola = new T.Mesh(new T.SphereGeometry(R, 20, 14), dibujo)
    bola.castShadow = true
    padre.add(bola)
    return bola
}

// El taco es un grupo largo: la punta en el origen y el mango hacia atrás (eje Y)
function crearTaco(padre) {
    const taco = grupo(padre, [0, 0, 0])
    tubo(taco, 0.05, 0.05, 0.08, '#3b82f6', [0, 0.04, 0])
    tubo(taco, 0.05, 0.08, 4.6, '#e8c08a', [0, 2.38, 0])
    tubo(taco, 0.08, 0.11, 2.6, '#3d2014', [0, 5.98, 0])
    return taco
}

// Pone la punta del taco detrás de la blanca, inclinado hacia arriba
function apuntar(taco, blanca, distancia) {
    const atras = rumbo.clone().negate()
    atras.y = 0.2
    atras.normalize()
    taco.position.copy(blanca).addScaledVector(atras, R + distancia)
    taco.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), atras)
}

function ponerMesa(escena) {
    const madera = '#6b3a1f'
    caja(escena, [LARGO * 2 + 1.4, 0.9, ANCHO * 2 + 1.4], '#4a2514', [0, -0.5, 0], 0.1)
    caja(escena, [LARGO * 2, 0.1, ANCHO * 2], '#1d7a4a', [0, -0.05, 0])
    // Las barandas de madera, con sus puntos blancos
    for (const lado of [-1, 1]) {
        caja(escena, [LARGO * 2 + 1.4, 0.4, 0.6], madera, [0, 0.15, lado * (ANCHO + 0.4)], 0.06)
        caja(escena, [0.6, 0.4, ANCHO * 2 + 1.4], madera, [lado * (LARGO + 0.4), 0.15, 0], 0.06)
        for (const x of [-4.5, -3, -1.5, 1.5, 3, 4.5]) caja(escena, [0.12, 0.04, 0.12], '#fff6e0', [x, 0.37, lado * (ANCHO + 0.4)])
        for (const z of [-1.5, 0, 1.5]) caja(escena, [0.12, 0.04, 0.12], '#fff6e0', [lado * (LARGO + 0.4), 0.37, z])
    }
    // Las bandas verdes, cortadas donde están las troneras
    for (const lado of [-1, 1]) {
        for (const x of [-3.15, 3.15]) caja(escena, [5.2, 0.24, 0.24], '#155c37', [x, 0.12, lado * (ANCHO - 0.02)])
        caja(escena, [0.24, 0.24, ANCHO * 2 - 1.3], '#155c37', [lado * (LARGO - 0.02), 0.12, 0])
    }
    // Las seis troneras son discos negros: lo que baja de y = 0 queda tapado
    for (const x of [-1, 0, 1]) {
        for (const z of [-1, 1]) {
            const hondo = tubo(escena, x ? 0.46 : 0.4, x ? 0.46 : 0.4, 0.6, '#0b0612', [x * (LARGO - 0.14), -0.29, z * (ANCHO - 0.14 + (x ? 0 : 0.12))])
            hondo.receiveShadow = false
        }
    }
    for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) caja(escena, [0.7, 1.4, 0.7], '#3d2014', [x * (LARGO - 0.5), PISO + 0.7, z * (ANCHO - 0.5)])
}

// La lámpara verde que cuelga sobre la mesa
function ponerLampara(escena) {
    const lampara = grupo(escena, [0, 4.4, 0])
    caja(lampara, [8, 0.5, 1.8], '#1d5a3a', [0, 0, 0], 0.08)
    caja(lampara, [7.6, 0.08, 1.4], color('#fff1c4', 1.2), [0, -0.27, 0])
    for (const x of [-3, 3]) caja(lampara, [0.06, 4, 0.06], '#3a3244', [x, 2.2, 0])
    // La luz sale de ella: si hiciera sombra, taparía la mesa
    lampara.traverse((parte) => { parte.castShadow = false })
}

function iluminar(escena, tono) {
    const foco = new T.DirectionalLight('#fff1d6', 2.8)
    foco.position.set(1, 12, 2)
    foco.castShadow = true
    foco.shadow.mapSize.set(2048, 2048)
    foco.shadow.normalBias = 0.03
    Object.assign(foco.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, far: 30 })
    // Una luz del color del equipo, de costado, para que se note de quién era la bola
    const borde = new T.DirectionalLight(tono, 1.8)
    borde.position.set(10, 3, -8)
    escena.add(new T.HemisphereLight('#8c7ab8', '#1a1026', 1.1), foco, borde)
}
