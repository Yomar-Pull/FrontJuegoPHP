# Front de Juegos

Pantalla VS en pixel art, conectada a la API de JuegosPHP.

Usa React con Vite para las pantallas y [Phaser 4](https://phaser.io) para lo que se ve como juego. Están en Phaser el inicio, la sala de espera, la ruleta y la pelea. Los formularios, los botones y las listas son de React.

```bash
npm install
npm run dev
```

La API debe estar encendida en el puerto 8100. En la carpeta de JuegosPHP: `php artisan serve --port=8100`.

| Dirección | Pantalla |
|---|---|
| `/` | Inicio. Sin cuenta, lleva a `/entrar` |
| `/sala` | Crear una jornada |
| `/sala/2` | Sala de espera de la jornada 2 |
| `/unirse` y `/unirse/ABC123` | Elegir oso; con el código ya escrito |
| `/elegir/2` | Votación y ruleta del juego |
| `/partidas` | Todas las partidas en curso |
| `/partida/2` | La pelea. Quien no juega ahí la ve como espectador, sin los botones de puntos |
| `/historial` | Partidas terminadas |
| `/juegos` | Catálogo: crear juegos, ocultarlos o mostrarlos |
| `/entrar` | Entrar, crear una cuenta o cerrar sesión |

Los enlaces de antes (`/?unirse&codigo=ABC123`, `/?jornada=2`...) siguen funcionando.

Con `?demo` al final se usan datos de mentira, sin API. Por ejemplo `/?demo` o `/partida/0?demo`.

Las rutas usan [React Router](https://reactrouter.com). Al publicar el front, el servidor tiene que responder `index.html` en todas las direcciones que no sean archivos ni `/api`.

## Carpetas

```
src/
  pantallas/     una por cada pantalla (React)
  componentes/   piezas que usan las pantallas (React)
  juego/         todo lo de Phaser
    Lienzo.jsx     el puente: pasa los datos de React a Phaser
    crearJuego.js  la configuración del juego y la lista de escenas
    acomodo.js     calcula las filas y el tamaño de los osos
    escenas/       Inicio, Sala, Ruleta y Pelea. EscenaViva es la base de todas
    objetos/       Oso, Osito (visto desde arriba), Marcador y textos
    dibujos/       el pixel art de los osos, el estadio, la ciudad...
  api/           llamadas a Laravel, sesión y tipos de juegos
  rutas/
    rutas.jsx        qué pantalla abre cada dirección
    direcciones.js   para armar los enlaces
    Base.jsx         lo que comparten todas las pantallas
```

### Cómo se agrega una escena

1. Crear la clase en `escenas/`, a partir de `EscenaViva`. `armar` dibuja todo y `cambiar` anima lo que cambió.
2. Agregarla a la lista de `crearJuego.js`.
3. Ponerla en la pantalla con `<Lienzo escena="Nombre" datos={...} />`. Phaser pesa unos 425 KB, así que `Lienzo` se carga con `lazy`.

Los osos se dibujan en `src/juego/dibujos/oso.js`. La letra es Press Start 2P (licencia OFL).

Otras pruebas: `/partida/0?demo&juego=billar` cambia el fondo y `/partida/0?demo&final` muestra la celebración.

## Carteles de los juegos

Billar, Arcade y Futbolín van siempre primero y tienen su propio dibujo. Jenga y Monopolio también tienen dibujo propio.
Los juegos nuevos usan una escena según su campo `tipo`: `mesa`, `cartas`, `pelota`, `punteria`, `videojuego`, `destreza` u `otro`.

En el catálogo, Billar, Arcade y Futbolín no tienen botón para ocultarse.

## Cuentas

Para crear una jornada hay que entrar con una cuenta. Quien la crea la organiza: reparte equipos, elige el juego, inicia y termina. Para unirse, votar y anotar puntos no hace falta cuenta.
El token de Sanctum se guarda en el navegador (`src/api/cuenta.js`) y `src/api/api.js` lo manda en cada llamada.

## Pendiente en el backend (JuegosPHP)

- Crear el juego Arcade.
- Que solo un admin pueda cambiar el catálogo de juegos.
- Votar, sortear y armar equipos solo antes de empezar; puntos solo mientras se juega.
- Registro de cambios de puntos.
