import { useEffect, useRef } from 'react'

const ORO = ['#8a5208', '#d98e12', '#ffd23f', '#fff0a8']
const PLATA = ['#5a6270', '#97a1b0', '#d3dae3', '#ffffff']
const BORDE = '#2a1410'

// La copa (24 x 34): x, y, ancho, alto y tono
const copa = [
    [2, 4, 20, 1, BORDE], [1, 5, 22, 7, BORDE], [2, 12, 20, 2, BORDE], [5, 14, 14, 3, BORDE], [7, 17, 10, 2, BORDE], [10, 19, 4, 5, BORDE], [7, 23, 10, 2, BORDE],
    [2, 6, 2, 5, 1], [20, 6, 2, 5, 1], [4, 7, 1, 4, BORDE], [19, 7, 1, 4, BORDE], [3, 11, 3, 2, 1], [18, 11, 3, 2, 1],
    [5, 5, 14, 9, 2], [6, 14, 12, 2, 2], [8, 16, 8, 2, 1], [11, 18, 2, 6, 1], [8, 24, 8, 1, 0],
    [16, 6, 3, 8, 1], [15, 14, 3, 2, 1], [6, 6, 2, 7, 3], [5, 5, 14, 1, 3],
]

export default function Trofeo({ colores, empate }) {
    const lienzo = useRef(null)
    const [uno, dos] = [colores[0], colores.at(-1)]

    useEffect(() => {
        const c = lienzo.current.getContext('2d')
        const metal = empate ? PLATA : ORO
        c.clearRect(0, 0, 24, 34)
        for (const [x, y, w, h, tono] of copa) {
            c.fillStyle = typeof tono === 'number' ? metal[tono] : tono
            c.fillRect(x, y, w, h)
        }
        // Base con el color del equipo, o de los dos si empataron
        c.fillStyle = BORDE
        c.fillRect(4, 25, 16, 9)
        c.fillStyle = uno
        c.fillRect(5, 26, 7, 7)
        c.fillStyle = dos
        c.fillRect(12, 26, 7, 7)
        c.fillStyle = metal[2]
        c.fillRect(9, 28, 6, 3)
    }, [uno, dos, empate])

    return <canvas ref={lienzo} width={24} height={34} className="trofeo" aria-hidden="true" />
}
