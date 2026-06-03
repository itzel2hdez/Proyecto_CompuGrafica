// ==========================================
// MODELO DE ILUMINACIÓN PHONG COMPLETO
// ==========================================

function normalizarVector(v) {
    const longitud = Math.sqrt(v.x*v.x + v.y*v.y + v.z*v.z);
    if (longitud === 0) return {x: 0, y: 0, z: 0};
    return {x: v.x/longitud, y: v.y/longitud, z: v.z/longitud};
}

// Nueva función exclusiva de Phong que suma Ambient + Diffuse + Specular
function calcularLuzPhongCompleta(normal, luzDir, vistaDir) {
    const ambiental = 0.2;

    // Luz difusa (Mate)
    const productoPunto = (normal.x * luzDir.x) + (normal.y * luzDir.y) + (normal.z * luzDir.z);
    const difusa = Math.max(0.0, productoPunto);

    // Luz especular (Brillo)
    let especular = 0;
    if (difusa > 0) {
        // Vector de reflejo matemático
        const rx = (2 * productoPunto * normal.x) - luzDir.x;
        const ry = (2 * productoPunto * normal.y) - luzDir.y;
        const rz = (2 * productoPunto * normal.z) - luzDir.z;
        const reflejo = normalizarVector({x: rx, y: ry, z: rz});

        // Producto punto entre el reflejo y la cámara
        const vistaPuntoReflejo = (vistaDir.x * reflejo.x) + (vistaDir.y * reflejo.y) + (vistaDir.z * reflejo.z);
        const intensidadEspecular = Math.max(0.0, vistaPuntoReflejo);
        
        // El "Shininess" (entre más alto, más agudo es el brillo del plástico)
        especular = Math.pow(intensidadEspecular, 32);
    }

    return { difusaTotal: ambiental + difusa, especular: especular };
}

function rasterizarTrianguloPhong(ctx, v1, v2, v3, n1, n2, n3, luzDir, colorBase) {
    const normalCara = calcularNormalCara(v1, v2, v3);
    if (normalCara.z < 0) return;

    let minX = Math.floor(Math.min(v1.xPantalla, v2.xPantalla, v3.xPantalla));
    let maxX = Math.ceil(Math.max(v1.xPantalla, v2.xPantalla, v3.xPantalla));
    let minY = Math.floor(Math.min(v1.yPantalla, v2.yPantalla, v3.yPantalla));
    let maxY = Math.ceil(Math.max(v1.yPantalla, v2.yPantalla, v3.yPantalla));

    // Suponemos que la cámara nos mira de frente en el eje Z
    const vistaDir = { x: 0, y: 0, z: 1.0 };

    for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
            
            const w = calcularBaricentricas(v1.xPantalla, v1.yPantalla, v2.xPantalla, v2.yPantalla, v3.xPantalla, v3.yPantalla, x, y);

            if (w.w1 >= 0 && w.w2 >= 0 && w.w3 >= 0) {
                // Interpolar la normal (Esto es lo que ya tenías)
                let nx = (n1.x * w.w1) + (n2.x * w.w2) + (n3.x * w.w3);
                let ny = (n1.y * w.w1) + (n2.y * w.w2) + (n3.y * w.w3);
                let nz = (n1.z * w.w1) + (n2.z * w.w2) + (n3.z * w.w3);
                
                let normalInterpolada = normalizarVector({x: nx, y: ny, z: nz});

                // Calculamos TODA la luz de Phong
                const luz = calcularLuzPhongCompleta(normalInterpolada, luzDir, vistaDir);

                // Mezclamos: El verde se afecta por la luz difusa, el brillo especular añade BLANCO puro (255)
                let r = Math.floor((colorBase.r * luz.difusaTotal) + (luz.especular * 255));
                let g = Math.floor((colorBase.g * luz.difusaTotal) + (luz.especular * 255));
                let b = Math.floor((colorBase.b * luz.difusaTotal) + (luz.especular * 255));

                ctx.fillStyle = `rgb(${Math.min(255, r)},${Math.min(255, g)},${Math.min(255, b)})`;
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
}