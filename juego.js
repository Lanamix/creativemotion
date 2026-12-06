// =====================================
// CONFIGURACIÓN GENERAL
// =====================================

const canvas = document.getElementById("juego");
const ctx = canvas.getContext("2d");

const celda = 32;

const columnas = 21;
const filas = 15;

const TOTAL_MONEDAS = 10;

let jugando = false;
let victoria = false;

let puntos = 0;
let vidas = 3;
let nivel = 1;

let tiempoRestante = 60;
let inicioTiempo = 0;
let ultimoGolpe = 0;

let mapa = [];
let monedas = [];
let gatos = [];

let monedasRecogidas = 0;
let teclas = {};

let temporizadorEntrada = null;
let temporizadorSalida = null;


// =====================================
// ELEMENTOS HTML
// =====================================

const pantallaGameOver =
    document.getElementById("pantallaGameOver");

const transicionNivel =
    document.getElementById("transicionNivel");

const ratonTransicion =
    document.getElementById("ratonTransicion");

const textoTransicion =
    document.getElementById("textoTransicion");


// =====================================
// PERSONAJE PRINCIPAL
// =====================================

let jugador = {
    x: 48,
    y: 48,
    tamaño: 24,
    velocidad: 3
};


// =====================================
// CONFIGURACIÓN DE NIVELES
// =====================================

function obtenerTiempoNivel() {

    if (nivel === 1) return 60;
    if (nivel === 2) return 45;

    return 40;
}


function obtenerCantidadGatos() {

    if (nivel === 1) return 3;
    if (nivel === 2) return 4;

    return Math.min(4 + nivel - 2, 6);
}


function obtenerVelocidadGatos() {

    if (nivel === 1) return 1.5;
    if (nivel === 2) return 2.2;

    return Math.min(2.2 + (nivel - 2) * 0.2, 3);
}


function obtenerCaminosExtra() {

    if (nivel === 1) return 14;
    if (nivel === 2) return 4;

    return 2;
}


// =====================================
// CONTROLES DEL TECLADO
// =====================================

document.addEventListener("keydown", function(event) {

    let tecla = event.key.toLowerCase();

    if (
        ["arrowup", "arrowdown",
         "arrowleft", "arrowright"].includes(tecla)
    ) {
        event.preventDefault();
    }

    teclas[tecla] = true;

});


document.addEventListener("keyup", function(event) {

    teclas[event.key.toLowerCase()] = false;

});


// =====================================
// GENERAR LABERINTO ALEATORIO
// =====================================

function generarLaberinto() {

    mapa = [];

    for (let f = 0; f < filas; f++) {

        mapa[f] = [];

        for (let c = 0; c < columnas; c++) {
            mapa[f][c] = 1;
        }

    }

    let inicio = {
        col: 1,
        fila: 1
    };

    let pila = [inicio];

    mapa[1][1] = 0;

    while (pila.length > 0) {

        let actual = pila[pila.length - 1];

        let vecinos = [];

        let direcciones = [

            { dc: 0, df: -2 },
            { dc: 0, df: 2 },
            { dc: -2, df: 0 },
            { dc: 2, df: 0 }

        ];

        for (let d of direcciones) {

            let nc = actual.col + d.dc;
            let nf = actual.fila + d.df;

            if (
                nc > 0 &&
                nc < columnas - 1 &&
                nf > 0 &&
                nf < filas - 1 &&
                mapa[nf][nc] === 1
            ) {

                vecinos.push({
                    col: nc,
                    fila: nf,
                    dc: d.dc,
                    df: d.df
                });

            }

        }

        if (vecinos.length > 0) {

            let elegido =
                vecinos[Math.floor(Math.random() * vecinos.length)];

            let paredCol =
                actual.col + elegido.dc / 2;

            let paredFila =
                actual.fila + elegido.df / 2;

            mapa[paredFila][paredCol] = 0;

            mapa[elegido.fila][elegido.col] = 0;

            pila.push({
                col: elegido.col,
                fila: elegido.fila
            });

        } else {

            pila.pop();

        }

    }

    // Abrir caminos adicionales según el nivel.

    let caminosExtra = obtenerCaminosExtra();

    for (let i = 0; i < caminosExtra; i++) {

        let intentos = 0;

        while (intentos < 30) {

            intentos++;

            let c = 2 + Math.floor(
                Math.random() * (columnas - 3)
            );

            let f = 2 + Math.floor(
                Math.random() * (filas - 3)
            );

            if (mapa[f][c] !== 1) continue;

            let horizontal =
                mapa[f][c - 1] === 0 &&
                mapa[f][c + 1] === 0;

            let vertical =
                mapa[f - 1][c] === 0 &&
                mapa[f + 1][c] === 0;

            if (horizontal || vertical) {

                mapa[f][c] = 0;

                break;

            }

        }

    }

    mapa[1][1] = 0;
    mapa[filas - 2][columnas - 2] = 0;

}


// =====================================
// COMPROBAR CELDAS LIBRES
// =====================================

function celdaLibre(col, fila) {

    if (
        col < 0 ||
        col >= columnas ||
        fila < 0 ||
        fila >= filas
    ) {
        return false;
    }

    return mapa[fila][col] === 0;

}


// =====================================
// MOVIMIENTO DEL RATÓN
// =====================================

function puedeMover(nx, ny) {

    let mitad = jugador.tamaño / 2 - 2;

    let esquinas = [

        [nx - mitad, ny - mitad],
        [nx + mitad, ny - mitad],
        [nx - mitad, ny + mitad],
        [nx + mitad, ny + mitad]

    ];

    for (let esquina of esquinas) {

        let col = Math.floor(esquina[0] / celda);
        let fila = Math.floor(esquina[1] / celda);

        if (!celdaLibre(col, fila)) {
            return false;
        }

    }

    return true;

}


function actualizarJugador() {

    let dx = 0;
    let dy = 0;

    if (teclas["arrowup"] || teclas["w"]) {
        dy -= jugador.velocidad;
    }

    if (teclas["arrowdown"] || teclas["s"]) {
        dy += jugador.velocidad;
    }

    if (teclas["arrowleft"] || teclas["a"]) {
        dx -= jugador.velocidad;
    }

    if (teclas["arrowright"] || teclas["d"]) {
        dx += jugador.velocidad;
    }

    if (dx !== 0 && dy !== 0) {
        dx *= 0.707;
        dy *= 0.707;
    }

    if (puedeMover(jugador.x + dx, jugador.y)) {
        jugador.x += dx;
    }

    if (puedeMover(jugador.x, jugador.y + dy)) {
        jugador.y += dy;
    }

}


// =====================================
// DIBUJAR RATÓN
// =====================================

function dibujarJugador() {

    ctx.save();

    ctx.font = "27px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.shadowColor = "#ffffff";
    ctx.shadowBlur = 8;

    ctx.fillText("🐭", jugador.x, jugador.y);

    ctx.restore();

}


// =====================================
// OBTENER CELDAS VECINAS
// =====================================

function obtenerVecinos(col, fila) {

    let vecinos = [];

    let direcciones = [

        { dc: 0, df: -1 },
        { dc: 0, df: 1 },
        { dc: -1, df: 0 },
        { dc: 1, df: 0 }

    ];

    for (let d of direcciones) {

        let nc = col + d.dc;
        let nf = fila + d.df;

        if (celdaLibre(nc, nf)) {

            vecinos.push({
                col: nc,
                fila: nf
            });

        }

    }

    return vecinos;

}


// =====================================
// BUSCAR CAMINO PARA LOS GATOS
// =====================================

function buscarCamino(
    inicioCol,
    inicioFila,
    destinoCol,
    destinoFila
) {

    let cola = [];

    let visitados = new Set();

    cola.push({
        col: inicioCol,
        fila: inicioFila,
        camino: []
    });

    visitados.add(inicioCol + "," + inicioFila);

    while (cola.length > 0) {

        let actual = cola.shift();

        if (
            actual.col === destinoCol &&
            actual.fila === destinoFila
        ) {

            return actual.camino;

        }

        let vecinos = obtenerVecinos(
            actual.col,
            actual.fila
        );

        for (let vecino of vecinos) {

            let clave =
                vecino.col + "," + vecino.fila;

            if (!visitados.has(clave)) {

                visitados.add(clave);

                cola.push({

                    col: vecino.col,
                    fila: vecino.fila,

                    camino: [
                        ...actual.camino,
                        vecino
                    ]

                });

            }

        }

    }

    return [];

}


// =====================================
// CREAR GATOS
// =====================================

function crearGatos() {

    gatos = [];

    let posiciones = [];

    let cantidadGatos = obtenerCantidadGatos();

    let intentos = 0;

    while (
        posiciones.length < cantidadGatos &&
        intentos < 3000
    ) {

        intentos++;

        let col = 1 + Math.floor(
            Math.random() * (columnas - 2)
        );

        let fila = 1 + Math.floor(
            Math.random() * (filas - 2)
        );

        if (!celdaLibre(col, fila)) continue;

        let distanciaInicio =
            Math.abs(col - 1) +
            Math.abs(fila - 1);

        let distanciaSalida =
            Math.abs(col - (columnas - 2)) +
            Math.abs(fila - (filas - 2));

        if (
            distanciaInicio < 6 ||
            distanciaSalida < 3
        ) {
            continue;
        }

        let repetido = posiciones.some(function(p) {

            return p.col === col && p.fila === fila;

        });

        if (repetido) continue;

        posiciones.push({ col, fila });

    }

    let colores = [

        "#ff4fd8",
        "#a879ff",
        "#ff9b55",
        "#55eaff",
        "#f5d76e",
        "#ff6688"

    ];

    for (let i = 0; i < posiciones.length; i++) {

        let p = posiciones[i];

        gatos.push({

            x: p.col * celda + celda / 2,
            y: p.fila * celda + celda / 2,

            destinoX: null,
            destinoY: null,

            velocidad: obtenerVelocidadGatos(),

            color: colores[i % colores.length],

            emoji: "🐱"

        });

    }

}


// =====================================
// ACTUALIZAR GATOS
// =====================================

function actualizarGatos() {

    let jugadorCol = Math.floor(jugador.x / celda);
    let jugadorFila = Math.floor(jugador.y / celda);

    for (let gato of gatos) {

        if (
            gato.destinoX === null ||
            gato.destinoY === null
        ) {

            let gatoCol = Math.round(
                (gato.x - celda / 2) / celda
            );

            let gatoFila = Math.round(
                (gato.y - celda / 2) / celda
            );

            let camino = buscarCamino(
                gatoCol,
                gatoFila,
                jugadorCol,
                jugadorFila
            );

            if (camino.length > 0) {

                let siguiente = camino[0];

                gato.destinoX =
                    siguiente.col * celda + celda / 2;

                gato.destinoY =
                    siguiente.fila * celda + celda / 2;

            } else {

                gato.destinoX = gato.x;
                gato.destinoY = gato.y;

            }

        }

        let dx = gato.destinoX - gato.x;
        let dy = gato.destinoY - gato.y;

        let distancia = Math.sqrt(dx * dx + dy * dy);

        if (distancia <= gato.velocidad) {

            gato.x = gato.destinoX;
            gato.y = gato.destinoY;

            gato.destinoX = null;
            gato.destinoY = null;

        } else {

            gato.x +=
                (dx / distancia) * gato.velocidad;

            gato.y +=
                (dy / distancia) * gato.velocidad;

        }

    }

}


// =====================================
// DIBUJAR GATOS
// =====================================

function dibujarGatos() {

    for (let gato of gatos) {

        ctx.save();

        ctx.font = "27px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.shadowColor = gato.color;
        ctx.shadowBlur = 12;

        ctx.fillText(
            gato.emoji,
            gato.x,
            gato.y
        );

        ctx.restore();

    }

}


// =====================================
// CREAR MONEDAS
// =====================================

function crearMonedas() {

    monedas = [];

    monedasRecogidas = 0;

    let posiciones = [];

    let intentos = 0;

    while (
        posiciones.length < TOTAL_MONEDAS &&
        intentos < 3000
    ) {

        intentos++;

        let col = 1 + Math.floor(
            Math.random() * (columnas - 2)
        );

        let fila = 1 + Math.floor(
            Math.random() * (filas - 2)
        );

        if (!celdaLibre(col, fila)) continue;

        if (col === 1 && fila === 1) continue;

        if (
            col === columnas - 2 &&
            fila === filas - 2
        ) {
            continue;
        }

        let cercaDeGato = gatos.some(function(gato) {

            let gatoCol = Math.round(
                (gato.x - celda / 2) / celda
            );

            let gatoFila = Math.round(
                (gato.y - celda / 2) / celda
            );

            return (
                Math.abs(gatoCol - col) +
                Math.abs(gatoFila - fila) < 2
            );

        });

        if (cercaDeGato) continue;

        let repetida = posiciones.some(function(p) {

            return p.col === col && p.fila === fila;

        });

        if (repetida) continue;

        posiciones.push({ col, fila });

    }

    for (let p of posiciones) {

        monedas.push({

            x: p.col * celda + celda / 2,
            y: p.fila * celda + celda / 2,

            recogida: false

        });

    }

}


// =====================================
// DIBUJAR MONEDAS
// =====================================

function dibujarMonedas() {

    for (let moneda of monedas) {

        if (moneda.recogida) continue;

        ctx.save();

        ctx.beginPath();

        ctx.arc(
            moneda.x,
            moneda.y,
            8,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = "#ffd84d";

        ctx.shadowColor = "#ffd84d";
        ctx.shadowBlur = 15;

        ctx.fill();

        ctx.restore();

    }

}


// =====================================
// RECOGER MONEDAS
// =====================================

function recogerMonedas() {

    for (let moneda of monedas) {

        if (moneda.recogida) continue;

        let dx = jugador.x - moneda.x;
        let dy = jugador.y - moneda.y;

        let distancia = Math.sqrt(dx * dx + dy * dy);

        if (distancia < 20) {

            moneda.recogida = true;

            monedasRecogidas++;

            puntos += 10;

            document.getElementById("estado").textContent =
                "¡Moneda recogida!";

            actualizarIndicadores();

        }

    }

}


// =====================================
// DIBUJAR LABERINTO Y CAMBIAR COLORES
// =====================================

function dibujarMapa() {

    let colorPared;
    let colorPiso;
    let colorBorde;

    if (nivel === 1) {

        colorPared = "#18294a";
        colorPiso = "#0b1428";
        colorBorde = "#31547e";

    } else {

        colorPared = "#49265f";
        colorPiso = "#170d28";
        colorBorde = "#a879ff";

    }

    for (let f = 0; f < filas; f++) {

        for (let c = 0; c < columnas; c++) {

            let x = c * celda;
            let y = f * celda;

            if (mapa[f][c] === 1) {

                ctx.fillStyle = colorPared;

                ctx.fillRect(
                    x, y, celda, celda
                );

                ctx.strokeStyle = colorBorde;
                ctx.lineWidth = 1;

                ctx.strokeRect(
                    x + 1,
                    y + 1,
                    celda - 2,
                    celda - 2
                );

            } else {

                ctx.fillStyle = colorPiso;

                ctx.fillRect(
                    x, y, celda, celda
                );

            }

        }

    }

}


// =====================================
// DIBUJAR SALIDA
// =====================================

function dibujarSalida() {

    let x =
        (columnas - 2) * celda + celda / 2;

    let y =
        (filas - 2) * celda + celda / 2;

    ctx.save();

    ctx.font = "27px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.shadowColor = nivel === 1 ? "#55eaff" : "#c28aff";
    ctx.shadowBlur = 15;

    ctx.fillText("🕳️", x, y);

    ctx.restore();

}


// =====================================
// DETECTAR COLISIONES
// =====================================

function detectarColisiones() {

    if (Date.now() - ultimoGolpe < 1200) {
        return;
    }

    for (let gato of gatos) {

        let dx = jugador.x - gato.x;
        let dy = jugador.y - gato.y;

        let distancia = Math.sqrt(dx * dx + dy * dy);

        if (distancia < 23) {

            vidas--;

            ultimoGolpe = Date.now();

            jugador.x = 48;
            jugador.y = 48;

            // Cambiar la posición de los gatos.

            crearGatos();

            document.getElementById("estado").textContent =
                "¡Cuidado! Los gatos cambiaron de lugar.";

            actualizarIndicadores();

            if (vidas <= 0) {

                mostrarGameOver(
                    "¡Los gatos atraparon al ratoncito!"
                );

            }

            return;

        }

    }

}


// =====================================
// VERIFICAR SALIDA
// =====================================

function verificarSalida() {

    let salidaX =
        (columnas - 2) * celda + celda / 2;

    let salidaY =
        (filas - 2) * celda + celda / 2;

    let dx = jugador.x - salidaX;
    let dy = jugador.y - salidaY;

    let distancia = Math.sqrt(dx * dx + dy * dy);

    if (distancia < 18) {

        victoria = true;
        jugando = false;

        puntos += 100;

        document.getElementById("estado").textContent =
            "¡Nivel completado!";

        document.getElementById("siguiente").hidden = false;

        actualizarIndicadores();

    }

}


// =====================================
// TEMPORIZADOR
// =====================================

function actualizarTemporizador() {

    let transcurrido = Math.floor(
        (Date.now() - inicioTiempo) / 1000
    );

    tiempoRestante = Math.max(
        0,
        obtenerTiempoNivel() - transcurrido
    );

    let elemento =
        document.getElementById("temporizador");

    elemento.textContent =
        "Tiempo: " + tiempoRestante + " s";

    if (tiempoRestante <= 10) {

        elemento.classList.add("alerta");

    } else {

        elemento.classList.remove("alerta");

    }

    if (tiempoRestante <= 0) {

        mostrarGameOver(
            "¡Se terminó el tiempo! Inténtalo de nuevo."
        );

    }

}


// =====================================
// ACTUALIZAR ESTADÍSTICAS
// =====================================

function actualizarIndicadores() {

    document.getElementById("puntos").textContent =
        "Puntos: " + puntos;

    document.getElementById("vidas").textContent =
        "Vidas: " + vidas;

    document.getElementById("nivel").textContent =
        "Nivel: " + nivel;

    document.getElementById("monedas").textContent =
        "Monedas: " + monedasRecogidas + "/" + TOTAL_MONEDAS;

    document.getElementById("temporizador").textContent =
        "Tiempo: " + tiempoRestante + " s";

}


// =====================================
// GAME OVER
// =====================================

function mostrarGameOver(mensaje) {

    jugando = false;

    document.getElementById("mensajeGameOver").textContent =
        mensaje;

    pantallaGameOver.hidden = false;

}


// =====================================
// ACTUALIZAR JUEGO
// =====================================

function actualizar() {

    if (!jugando) return;

    actualizarTemporizador();

    if (!jugando) return;

    actualizarJugador();

    actualizarGatos();

    recogerMonedas();

    detectarColisiones();

    if (!jugando) return;

    verificarSalida();

}


// =====================================
// DIBUJAR TODO
// =====================================

function dibujar() {

    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    dibujarMapa();

    dibujarSalida();

    dibujarMonedas();

    dibujarGatos();

    dibujarJugador();

}


// =====================================
// BUCLE DE ANIMACIÓN
// =====================================

function animar() {

    actualizar();

    dibujar();

    requestAnimationFrame(animar);

}


// =====================================
// PREPARAR NIVEL
// =====================================

function prepararNivel(iniciar = true) {

    generarLaberinto();

    // Cambiar el fondo de la página según el nivel.

    document.body.classList.toggle(
        "nivel-dos",
        nivel >= 2
    );

    jugador.x = 48;
    jugador.y = 48;

    crearGatos();

    crearMonedas();

    tiempoRestante = obtenerTiempoNivel();

    inicioTiempo = Date.now();

    ultimoGolpe = 0;

    victoria = false;

    jugando = iniciar;

    teclas = {};

    pantallaGameOver.hidden = true;

    document.getElementById("temporizador")
        .classList.remove("alerta");

    document.getElementById("siguiente").hidden = true;

    if (nivel === 1) {

        document.getElementById("estado").textContent =
            "¡Explora el laberinto!";

    } else if (nivel === 2) {

        document.getElementById("estado").textContent =
            "¡Cuidado! Los gatos son más rápidos.";

    } else {

        document.getElementById("estado").textContent =
            "¡Escapa de los gatos!";

    }

    actualizarIndicadores();

}


// =====================================
// CANCELAR TRANSICIÓN
// =====================================

function cancelarTransicion() {

    clearTimeout(temporizadorEntrada);
    clearTimeout(temporizadorSalida);

    temporizadorEntrada = null;
    temporizadorSalida = null;

    transicionNivel.hidden = true;

    ratonTransicion.classList.remove("entrar-agujero");
    ratonTransicion.classList.remove("salir-agujero");

    ratonTransicion.style.bottom = "65px";

}


// =====================================
// INICIAR PARTIDA
// =====================================

function iniciarPartida() {

    cancelarTransicion();

    puntos = 0;
    vidas = 3;
    nivel = 1;

    prepararNivel(true);

}


// =====================================
// SIGUIENTE NIVEL
// =====================================

function siguienteNivel() {

    if (victoria && vidas > 0) {

        nivel++;

        document.getElementById("siguiente").hidden = true;

        iniciarTransicionNivel();

    }

}


// =====================================
// TRANSICIÓN DEL TÚNEL
// =====================================

function iniciarTransicionNivel() {

    jugando = false;

    let pantalla = transicionNivel;
    let raton = ratonTransicion;
    let texto = textoTransicion;

    pantalla.hidden = false;

    raton.classList.remove("entrar-agujero");
    raton.classList.remove("salir-agujero");

    raton.style.bottom = "65px";

    texto.textContent = "¡ENTRANDO AL TÚNEL!";

    void raton.offsetWidth;

    raton.classList.add("entrar-agujero");

    temporizadorEntrada = setTimeout(function() {

        prepararNivel(false);

        raton.classList.remove("entrar-agujero");

        raton.style.bottom = "20px";

        texto.textContent = "¡NIVEL " + nivel + "!";

        void raton.offsetWidth;

        raton.classList.add("salir-agujero");

        temporizadorSalida = setTimeout(function() {

            pantalla.hidden = true;

            raton.classList.remove("salir-agujero");

            inicioTiempo = Date.now();

            jugando = true;

            document.getElementById("estado").textContent =
                "¡Explora el nuevo laberinto!";

        }, 1500);

    }, 1500);

}


// =====================================
// BOTONES
// =====================================

document.getElementById("iniciar").addEventListener(
    "click",
    iniciarPartida
);

document.getElementById("reiniciar").addEventListener(
    "click",
    iniciarPartida
);

document.getElementById("siguiente").addEventListener(
    "click",
    siguienteNivel
);

document.getElementById("volverJugar").addEventListener(
    "click",
    iniciarPartida
);


// =====================================
// MOSTRAR ESCENARIO INICIAL
// =====================================

generarLaberinto();

crearGatos();

crearMonedas();

actualizarIndicadores();

dibujar();

animar();