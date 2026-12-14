import { esDemo } from '../api/api.js'

const demo = esDemo ? '&demo' : ''
export const inicio = esDemo ? '/?inicio&demo' : '/'
export const nuevaPartida = `/?sala${demo}`
export const unirme = `/?unirse${demo}`
export const verJuegos = `/?juegos${demo}`
export const verHistorial = `/?historial${demo}`
// Para entrar con la cuenta y después volver a donde estaba
export const entrar = (volver) => `/?entrar${demo}${volver ? `&volver=${encodeURIComponent(volver)}` : ''}`
export const verPartida = (id) => (esDemo ? '/?demo' : `/?jornada=${id}`)
