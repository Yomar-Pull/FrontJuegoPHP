import { esDemo } from '../api/api.js'

const demo = esDemo ? '&demo' : ''
export const inicio = esDemo ? '/?inicio&demo' : '/'
export const nuevaPartida = `/?sala${demo}`
export const unirme = `/?unirse${demo}`
export const verJuegos = `/?juegos${demo}`
export const verHistorial = `/?historial${demo}`
export const verPartida = (id) => (esDemo ? '/?demo' : `/?jornada=${id}`)
