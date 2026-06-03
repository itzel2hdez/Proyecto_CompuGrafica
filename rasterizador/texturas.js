// ==========================================
// MAPEO DE TEXTURAS (UV MAPPING)
// ==========================================

let datosTextura = null;
let anchoTextura = 0;
let altoTextura = 0;

// 1. Cargamos la imagen en un Canvas invisible para extraer sus píxeles puros
function cargarTexturaBase(ruta) {
    const img = new Image();
    img.src = ruta;
    img.onload = () => {
        const canvasOffscreen = document.createElement('canvas');
        canvasOffscreen.width = img.width;
        canvasOffscreen.height = img.height;
        const ctxOffscreen = canvasOffscreen.getContext('2d');
        ctxOffscreen.drawImage(img, 0, 0);
        
        // Guardamos el arreglo gigante de [R, G, B, A, R, G, B, A...]
        datosTextura = ctxOffscreen.getImageData(0, 0, img.width, img.height).data;
        anchoTextura = img.width;
        altoTextura = img.height;
        
        console.log("¡Textura lista y cargada en memoria RAM!");
        dibujarEscena(); // Redibujamos cuando la foto ya cargó
    };
}

// 2. Traduce las coordenadas U,V (de 0 a 1) a píxeles exactos de la foto
function leerColorTextura(u, v) {
    if (!datosTextura) return { r: 255, g: 255, b: 255 }; // Blanco si aún no carga la foto

    // Invertimos V porque Blender tiene el Y hacia arriba y las fotos lo tienen hacia abajo
    v = 1.0 - v;

    let x = Math.floor(u * anchoTextura);
    let y = Math.floor(v * altoTextura);

    // Evitamos salirnos de los bordes
    x = Math.max(0, Math.min(x, anchoTextura - 1));
    y = Math.max(0, Math.min(y, altoTextura - 1));

    const indice = (y * anchoTextura + x) * 4; 
    
    return {
        r: datosTextura[indice],
        g: datosTextura[indice + 1],
        b: datosTextura[indice + 2]
    };
}

// 3. El rasterizador que pega la textura
function rasterizarTrianguloTextura(ctx, v1, v2, v3, uv1, uv2, uv3, normal, luzDir) {
    const normalCara = calcularNormalCara(v1, v2, v3);
    if (normalCara.z < 0) return;

    let minX = Math.floor(Math.min(v1.xPantalla, v2.xPantalla, v3.xPantalla));
    let maxX = Math.ceil(Math.max(v1.xPantalla, v2.xPantalla, v3.xPantalla));
    let minY = Math.floor(Math.min(v1.yPantalla, v2.yPantalla, v3.yPantalla));
    let maxY = Math.ceil(Math.max(v1.yPantalla, v2.yPantalla, v3.yPantalla));

    // Usamos iluminación plana base para no sobrecalentar el equipo sumando textura + Phong
    const intensidad = calcularIluminacionPlana(normal, luzDir);

    for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
            const w = calcularBaricentricas(v1.xPantalla, v1.yPantalla, v2.xPantalla, v2.yPantalla, v3.xPantalla, v3.yPantalla, x, y);

            if (w.w1 >= 0 && w.w2 >= 0 && w.w3 >= 0) {
                
                // LA MAGIA DE LA TEXTURA: Interpolamos las coordenadas U y V
                const u = (uv1.u * w.w1) + (uv2.u * w.w2) + (uv3.u * w.w3);
                const v = (uv1.v * w.w1) + (uv2.v * w.w2) + (uv3.v * w.w3);

                // Sacamos el color exacto de la foto
                const colorPincel = leerColorTextura(u, v);

                // Le aplicamos las sombras del volumen 3D
                const r = Math.floor(colorPincel.r * intensidad);
                const g = Math.floor(colorPincel.g * intensidad);
                const b = Math.floor(colorPincel.b * intensidad);

                ctx.fillStyle = `rgb(${r},${g},${b})`;
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
}