// ==========================================
// ANIMACIÓN (5s a 24fps)
// ==========================================

let idAnimacion = null;
let fotogramaActual = 0;
const totalFotogramas = 120; // 5 segundos * 24 fps
const intervaloMs = 1000 / 24; // Milisegundos que debe durar cada fotograma (aprox 41.6ms)
let ultimoTiempo = 0;

function ejecutarAnimacion(tiempoActual) {
    // Si es el primer fotograma, inicializamos el reloj
    if (!ultimoTiempo) ultimoTiempo = tiempoActual;
    
    // Calculamos cuánto tiempo real ha pasado desde el último frame
    const deltaTiempo = tiempoActual - ultimoTiempo;

    // Solo dibujamos si ya pasaron los 41.6 milisegundos (para forzar los 24fps exactos)
    if (deltaTiempo >= intervaloMs) {
        
        // 1. Leemos la rotación actual de la barra de HTML
        let barraRotY = document.getElementById('rotY');
        let rotacionActual = parseFloat(barraRotY.value);
        
        // 2. Le sumamos 3 grados (360 grados / 120 frames = 3 grados por frame)
        let nuevaRotacion = (rotacionActual + 3) % 360;
        
        // 3. Actualizamos la barra para que el usuario vea cómo se mueve sola
        barraRotY.value = nuevaRotacion;

        // 4. Mandamos a redibujar todo
        dibujarEscena();
        
        fotogramaActual++;
        ultimoTiempo = tiempoActual; // Reiniciamos el cronómetro
    }

    // Si aún no llegamos a los 120 frames, pedimos el siguiente frame
    if (fotogramaActual < totalFotogramas) {
        idAnimacion = requestAnimationFrame(ejecutarAnimacion);
    } else {
        // Terminaron los 5 segundos, apagamos el motor
        document.getElementById('toggleAnimacion').checked = false;
        idAnimacion = null;
        console.log("¡Animación de 5s completada!");
    }
}

function iniciarAnimacion() {
    // Reiniciamos contadores
    fotogramaActual = 0;
    ultimoTiempo = 0;
    
    // Por si el usuario apaga y prende rápido, evitamos que se encimen animaciones
    if (idAnimacion) cancelAnimationFrame(idAnimacion);
    
    // Arrancamos
    idAnimacion = requestAnimationFrame(ejecutarAnimacion);
}

function detenerAnimacion() {
    if (idAnimacion) {
        cancelAnimationFrame(idAnimacion);
        idAnimacion = null;
    }
}