// Estructura para guardar nuestra botella
const modeloBotella = {
    vertices: [],
    normales: [],
    uvs: [],
    caras: []
};
// Mandamos a llamar la textura (Asegúrate de que el nombre coincida con tu foto)
cargarTexturaBase('modelo/textura1.png');

// Función asíncrona para leer el archivo .obj
async function cargarOBJ(rutaArchivo) {
    try {
        const respuesta = await fetch(rutaArchivo);
        const texto = await respuesta.text();
        
        const lineas = texto.split('\n');
        
        for (let i = 0; i < lineas.length; i++) {
            // Limpiamos los espacios en blanco extra
            const partes = lineas[i].trim().split(/\s+/);
            const tipo = partes[0];
            
            if (tipo === 'v') {
                // Guardamos las coordenadas X, Y, Z del vértice
                modeloBotella.vertices.push({
                    x: parseFloat(partes[1]),
                    y: parseFloat(partes[2]),
                    z: parseFloat(partes[3])
                });
            } else if (tipo === 'vn') {
                // Guardamos el vector normal (para la iluminación plana después)
                modeloBotella.normales.push({
                    x: parseFloat(partes[1]),
                    y: parseFloat(partes[2]),
                    z: parseFloat(partes[3])
                });
            } else if (tipo === 'vt') {
                // NUEVO: Guardamos las coordenadas U y V de la textura
                modeloBotella.uvs.push({
                    u: parseFloat(partes[1]),
                    v: parseFloat(partes[2])
                });
            } else if (tipo === 'f') {
                // Atrapamos el vértice (índice 0) y su normal (índice 2)
                const v1 = partes[1].split('/')[0] - 1; 
                const t1 = partes[1].split('/')[1] - 1; // <- NUEVO
                const n1 = partes[1].split('/')[2] - 1;
                
                const v2 = partes[2].split('/')[0] - 1;
                const t2 = partes[2].split('/')[1] - 1; // <- NUEVO
                const n2 = partes[2].split('/')[2] - 1;
                
                const v3 = partes[3].split('/')[0] - 1;
                const t3 = partes[3].split('/')[1] - 1; // <- NUEVO
                const n3 = partes[3].split('/')[2] - 1;
                
                // Guardamos tanto los vértices como sus normales
                modeloBotella.caras.push({ 
                    v: [v1, v2, v3], 
                    t: [t1, t2, t3], // <- NUEVO
                    n: [n1, n2, n3] 
                });
            }
        }
        
        console.log("¡Botella cargada con éxito!");
        console.log(`Vértices totales: ${modeloBotella.vertices.length}`);
        console.log(`Triángulos totales: ${modeloBotella.caras.length}`);

        dibujarEscena();

    } catch (error) {
        
        console.error("Error al cargar el OBJ:", error);
    }
}

// Mandamos a llamar la función
cargarOBJ('modelo/botella.obj');


// Función para multiplicar matriz 4x4 por un vector 3D (incluyendo W)
function multiplicarMatrizVectorCompleto(matriz, vector) {
    const x = vector.x;
    const y = vector.y;
    const z = vector.z;
    const w = vector.w !== undefined ? vector.w : 1;

    return {
        x: x * matriz[0][0] + y * matriz[0][1] + z * matriz[0][2] + w * matriz[0][3],
        y: x * matriz[1][0] + y * matriz[1][1] + z * matriz[1][2] + w * matriz[1][3],
        z: x * matriz[2][0] + y * matriz[2][1] + z * matriz[2][2] + w * matriz[2][3],
        w: x * matriz[3][0] + y * matriz[3][1] + z * matriz[3][2] + w * matriz[3][3]
    };
}


function dibujarEscena() {
    const canvas = document.getElementById('lienzo3D');
    const ctx = canvas.getContext('2d');

    // Fondo gris oscuro para que el verde resalte
    ctx.fillStyle = '#222222';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const centroX = canvas.width / 2;
    const centroY = canvas.height / 2;

    // Leemos los valores directamente de los controles del HTML
    // Multiplicamos por (Math.PI / 180) para convertir los grados del HTML a radianes
    const rotX = document.getElementById('rotX').value * (Math.PI / 180);
    const rotY = document.getElementById('rotY').value * (Math.PI / 180);
    const escala = parseFloat(document.getElementById('escala').value);

    const matEscala = crearMatrizEscala(escala, escala, escala);
    const matRotX = crearMatrizRotacionX(rotX);
    const matRotY = crearMatrizRotacionY(rotY);
    const matCamara = crearMatrizCamara(0, 0, 5); 
    const matPerspectiva = crearMatrizPerspectiva(Math.PI / 3, canvas.width / canvas.height, 0.1, 100);

    // Definimos una luz direccional viniendo desde arriba y la derecha
    const luzDireccion = { x: 0.5, y: 0.5, z: 1.0 }; 
    const colorBotella = { r: 46, g: 139, b: 87 }; // Verde botella

    // Función auxiliar para pasar un vértice por todo el pipeline
    function procesarVertice(vOriginal) {
        let v = multiplicarMatrizVectorCompleto(matEscala, vOriginal);
        v = multiplicarMatrizVectorCompleto(matRotX, v);
        v = multiplicarMatrizVectorCompleto(matRotY, v);
        v = multiplicarMatrizVectorCompleto(matCamara, v);
        
        // Guardamos las coordenadas 3D para calcular la luz antes de aplastarlo
        const v3D = { x: v.x, y: v.y, z: v.z };

        v = multiplicarMatrizVectorCompleto(matPerspectiva, v);

        if (v.w !== 0) {
            v.x /= v.w; v.y /= v.w; v.z /= v.w;
        }

        v.xPantalla = centroX + (v.x * centroX);
        v.yPantalla = centroY - (v.y * centroY);

        return { x: v3D.x, y: v3D.y, z: v3D.z, xPantalla: v.xPantalla, yPantalla: v.yPantalla };
    }

    // Función auxiliar para que las normales giren junto con la botella
   // Función auxiliar para que las normales giren junto con la botella
    function procesarNormal(nOriginal) {
    // SALVAVIDAS: Si la normal no existe o hubo un error al leerla del OBJ,
    // inventamos un vector por defecto hacia arriba para evitar el crash.
    if (!nOriginal || nOriginal.x === undefined) {
        return { x: 0, y: 1, z: 0 };
    }
    
    let n = multiplicarMatrizVectorCompleto(matRotX, nOriginal);
    n = multiplicarMatrizVectorCompleto(matRotY, n);
    return n;
}

    // Leemos qué botón de luz está seleccionado en el HTML
    const tipoLuz = document.querySelector('input[name="iluminacion"]:checked').value;
    const usarTextura = document.getElementById('toggleTextura').checked;

    for (let i = 0; i < modeloBotella.caras.length; i++) {
        const cara = modeloBotella.caras[i];
        
        // Obtenemos los vértices
        const v1 = procesarVertice(modeloBotella.vertices[cara.v[0]]);
        const v2 = procesarVertice(modeloBotella.vertices[cara.v[1]]);
        const v3 = procesarVertice(modeloBotella.vertices[cara.v[2]]);

        if (usarTextura && modeloBotella.uvs.length > 0) {
            // Obtenemos las coordenadas U,V de las 3 esquinas
            const uv1 = modeloBotella.uvs[cara.t[0]];
            const uv2 = modeloBotella.uvs[cara.t[1]];
            const uv3 = modeloBotella.uvs[cara.t[2]];
            
            // Calculamos una normal rápida de la cara para que le pegue la luz
            const nCara = calcularNormalCara(v1, v2, v3);
            
            rasterizarTrianguloTextura(ctx, v1, v2, v3, uv1, uv2, uv3, nCara, luzDireccion);
        } 
        else {

            if (tipoLuz === 'flat') {
                rasterizarTrianguloPlano(ctx, v1, v2, v3, luzDireccion, colorBotella);
            } 
            else if (tipoLuz === 'gouraud') {
                // AHORA SÍ: Rotamos las normales antes de mandarlas a Gouraud
                const n1 = procesarNormal(modeloBotella.normales[cara.n[0]]);
                const n2 = procesarNormal(modeloBotella.normales[cara.n[1]]);
                const n3 = procesarNormal(modeloBotella.normales[cara.n[2]]);
                
                rasterizarTrianguloGouraud(ctx, v1, v2, v3, n1, n2, n3, luzDireccion, colorBotella);
            }
            else if (tipoLuz === 'phong') {
                // Obtenemos y rotamos las normales igual que en Gouraud
                const n1 = procesarNormal(modeloBotella.normales[cara.n[0]]);
                const n2 = procesarNormal(modeloBotella.normales[cara.n[1]]);
                const n3 = procesarNormal(modeloBotella.normales[cara.n[2]]);
                
                // Pero se las mandamos a la función de Phong
                rasterizarTrianguloPhong(ctx, v1, v2, v3, n1, n2, n3, luzDireccion, colorBotella);
            }
            else if (tipoLuz === 'blinn') {
                const n1 = procesarNormal(modeloBotella.normales[cara.n[0]]);
                const n2 = procesarNormal(modeloBotella.normales[cara.n[1]]);
                const n3 = procesarNormal(modeloBotella.normales[cara.n[2]]);
                
                rasterizarTrianguloBlinnPhong(ctx, v1, v2, v3, n1, n2, n3, luzDireccion, colorBotella);
            }
        }
    }
}

// Escuchamos cuando el usuario mueve las barras y redibujamos
document.getElementById('rotX').addEventListener('input', dibujarEscena);
document.getElementById('rotY').addEventListener('input', dibujarEscena);
document.getElementById('escala').addEventListener('input', dibujarEscena);
document.getElementById('toggleTextura').addEventListener('change', dibujarEscena);

// Control de la Animación
document.getElementById('toggleAnimacion').addEventListener('change', (evento) => {
    if (evento.target.checked) {
        iniciarAnimacion();
    } else {
        detenerAnimacion();
    }
});

document.querySelectorAll('input[name="iluminacion"]').forEach(radio => {
    radio.addEventListener('change', dibujarEscena);
});
