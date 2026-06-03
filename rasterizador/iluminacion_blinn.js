// ==========================================
// MODELO DE ILUMINACIÓN BLINN-PHONG
// ==========================================

function calcularLuzBlinnPhongCompleta(normal, luzDir, vistaDir) {
    const ambiental = 0.2;

    // Luz difusa (Mate)
    const productoPunto = (normal.x * luzDir.x) + (normal.y * luzDir.y) + (normal.z * luzDir.z);
    const difusa = Math.max(0.0, productoPunto);

    // Luz especular (Brillo con vector Halfway)
    let especular = 0;
    if (difusa > 0) {
        // 1. Calculamos el vector a la mitad (Halfway vector) entre la luz y la vista
        const hx = luzDir.x + vistaDir.x;
        const hy = luzDir.y + vistaDir.y;
        const hz = luzDir.z + vistaDir.z;
        const halfway = normalizarVector({x: hx, y: hy, z: hz});

        // 2. Producto punto entre la normal y el vector halfway
        const normalPuntoHalfway = (normal.x * halfway.x) + (normal.y * halfway.y) + (normal.z * halfway.z);
        const intensidadEspecular = Math.max(0.0, normalPuntoHalfway);
        
        // El "Shininess" suele necesitar un valor más alto en Blinn-Phong para verse igual de definido
        especular = Math.pow(intensidadEspecular, 64);
    }

    return { difusaTotal: ambiental + difusa, especular: especular };
}

function rasterizarTrianguloBlinnPhong(ctx, v1, v2, v3, n1, n2, n3, luzDir, colorBase) {
    const normalCara = calcularNormalCara(v1, v2, v3);
    if (normalCara.z < 0) return;

    let minX = Math.floor(Math.min(v1.xPantalla, v2.xPantalla, v3.xPantalla));
    let maxX = Math.ceil(Math.max(v1.xPantalla, v2.xPantalla, v3.xPantalla));
    let minY = Math.floor(Math.min(v1.yPantalla, v2.yPantalla, v3.yPantalla));
    let maxY = Math.ceil(Math.max(v1.yPantalla, v2.yPantalla, v3.yPantalla));

    const vistaDir = { x: 0, y: 0, z: 1.0 };

    for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
            
            const w = calcularBaricentricas(v1.xPantalla, v1.yPantalla, v2.xPantalla, v2.yPantalla, v3.xPantalla, v3.yPantalla, x, y);

            if (w.w1 >= 0 && w.w2 >= 0 && w.w3 >= 0) {
                let nx = (n1.x * w.w1) + (n2.x * w.w2) + (n3.x * w.w3);
                let ny = (n1.y * w.w1) + (n2.y * w.w2) + (n3.y * w.w3);
                let nz = (n1.z * w.w1) + (n2.z * w.w2) + (n3.z * w.w3);
                
                let normalInterpolada = normalizarVector({x: nx, y: ny, z: nz});

                // Mandamos a llamar la nueva función matemática
                const luz = calcularLuzBlinnPhongCompleta(normalInterpolada, luzDir, vistaDir);

                let r = Math.floor((colorBase.r * luz.difusaTotal) + (luz.especular * 255));
                let g = Math.floor((colorBase.g * luz.difusaTotal) + (luz.especular * 255));
                let b = Math.floor((colorBase.b * luz.difusaTotal) + (luz.especular * 255));

                ctx.fillStyle = `rgb(${Math.min(255, r)},${Math.min(255, g)},${Math.min(255, b)})`;
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
}