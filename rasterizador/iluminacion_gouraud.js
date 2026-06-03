// Calcula los pesos (w1, w2, w3) de un pixel dentro del triángulo
function calcularBaricentricas(x1, y1, x2, y2, x3, y3, px, py) {
    const divisor = ((y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3));
    const w1 = ((y2 - y3) * (px - x3) + (x3 - x2) * (py - y3)) / divisor;
    const w2 = ((y3 - y1) * (px - x3) + (x1 - x3) * (py - y3)) / divisor;
    const w3 = 1 - w1 - w2;
    return { w1, w2, w3 };
}

// La función principal de Gouraud
// La función principal de Gouraud
function rasterizarTrianguloGouraud(ctx, v1, v2, v3, n1, n2, n3, luzDir, colorBase) {
    
    // 0. ¡BACKFACE CULLING! Si la cara entera apunta hacia atrás, la ignoramos.
    const normalCara = calcularNormalCara(v1, v2, v3);
    if (normalCara.z < 0) return;

    // 1. Calculamos la luz SÓLO en los 3 vértices
    const i1 = calcularIluminacionPlana(n1, luzDir);
    const i2 = calcularIluminacionPlana(n2, luzDir);
    const i3 = calcularIluminacionPlana(n3, luzDir);

    // 2. Calculamos la Caja Delimitadora (Bounding Box) en la pantalla 2D
    let minX = Math.floor(Math.min(v1.xPantalla, v2.xPantalla, v3.xPantalla));
    let maxX = Math.ceil(Math.max(v1.xPantalla, v2.xPantalla, v3.xPantalla));
    let minY = Math.floor(Math.min(v1.yPantalla, v2.yPantalla, v3.yPantalla));
    let maxY = Math.ceil(Math.max(v1.yPantalla, v2.yPantalla, v3.yPantalla));

    // 3. Recorremos cada píxel dentro de la caja delimitadora
    for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
            
            // Calculamos a qué distancia está este píxel de los 3 vértices
            const w = calcularBaricentricas(v1.xPantalla, v1.yPantalla, v2.xPantalla, v2.yPantalla, v3.xPantalla, v3.yPantalla, x, y);

            // Si los 3 pesos son positivos, el píxel está DENTRO del triángulo
            if (w.w1 >= 0 && w.w2 >= 0 && w.w3 >= 0) {
                
                // Interpolamos la intensidad de la luz
                const intensidadFinal = (w.w1 * i1) + (w.w2 * i2) + (w.w3 * i3);
                
                // Calculamos el color final de este puntito
                const r = Math.floor(colorBase.r * intensidadFinal);
                const g = Math.floor(colorBase.g * intensidadFinal);
                const b = Math.floor(colorBase.b * intensidadFinal);

                // Dibujamos un cuadrito de 1x1 píxel
                ctx.fillStyle = `rgb(${r},${g},${b})`;
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
}