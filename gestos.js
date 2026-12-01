/* ==============================================================
   GESTOS TÁCTILES (SWIPE) PARA NAVEGACIÓN Y ASISTENTES - UTLVTE
   ============================================================== */
document.addEventListener('DOMContentLoaded', () => {
    let touchStartX = 0;
    let touchStartY = 0;
    let touchEndX = 0;
    let touchEndY = 0;
    let ignorarGesto = false;

    const paginas = [
        'index.html',
        'historia.html',
        'nosotros.html',
        'servicios.html',
        'carreras.html',
        'contacto.html',
        'juego.html',
        'emociones.html',
        'promedio.html',
        'pasaporte.html'
    ];

    const nombresPaginas = {
        'index.html': 'Inicio',
        'historia.html': 'Historia',
        'nosotros.html': 'Nosotros',
        'servicios.html': 'Servicios',
        'carreras.html': 'Carreras',
        'contacto.html': 'Contacto',
        'juego.html': 'Juego',
        'emociones.html': 'Emociones',
        'promedio.html': 'Promedio',
        'pasaporte.html': 'Pasaporte 3D'
    };

    // Crear indicador visual flotante para feedback táctil
    const toast = document.createElement('div');
    toast.id = 'swipe-toast';
    toast.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%) scale(0.9);
        background: rgba(0, 138, 60, 0.92);
        color: #fff;
        padding: 12px 24px;
        border-radius: 30px;
        font-family: 'Segoe UI', sans-serif;
        font-weight: bold;
        font-size: 1rem;
        box-shadow: 0 8px 25px rgba(0,0,0,0.35);
        z-index: 9999;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.2s ease, transform 0.2s ease;
    `;
    document.body.appendChild(toast);

    function mostrarAviso(texto, color = 'rgba(0, 138, 60, 0.92)') {
        toast.style.background = color;
        toast.textContent = texto;
        toast.style.opacity = '1';
        toast.style.transform = 'translate(-50%, -50%) scale(1)';
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translate(-50%, -50%) scale(0.9)';
        }, 900);
    }

    document.addEventListener('touchstart', (e) => {
        // No interferir si el usuario está tocando el carnet 3D, un canvas de juego o un input/range
        if (e.target.closest('#carnet3d, canvas, input, textarea, select')) {
            ignorarGesto = true;
            return;
        }
        ignorarGesto = false;
        touchStartX = e.changedTouches[0].screenX;
        touchStartY = e.changedTouches[0].screenY;
    }, { passive: true });

    document.addEventListener('touchend', (e) => {
        if (ignorarGesto) return;
        touchEndX = e.changedTouches[0].screenX;
        touchEndY = e.changedTouches[0].screenY;
        procesarGesto();
    }, { passive: true });

    function procesarGesto() {
        const diffX = touchEndX - touchStartX;
        const diffY = touchEndY - touchStartY;
        const umbralHorizontal = 85;

        // 1. Deslizamiento Horizontal -> Cambiar de página
        if (Math.abs(diffX) > Math.abs(diffY) * 1.4 && Math.abs(diffX) > umbralHorizontal) {
            const rutaActual = window.location.pathname.split('/').pop() || 'index.html';
            const indice = paginas.indexOf(rutaActual);

            if (indice === -1) return;

            if (diffX < 0) {
                // Dedo hacia la izquierda -> Siguiente sección
                const siguiente = paginas[(indice + 1) % paginas.length];
                mostrarAviso(`Siguiente: ${nombresPaginas[siguiente]} ➔`);
                setTimeout(() => { window.location.href = siguiente; }, 250);
            } else {
                // Dedo hacia la derecha -> Sección anterior
                const anterior = paginas[(indice - 1 + paginas.length) % paginas.length];
                mostrarAviso(`⬅ Anterior: ${nombresPaginas[anterior]}`);
                setTimeout(() => { window.location.href = anterior; }, 250);
            }
            return;
        }

        // 2. Deslizamiento Vertical rápido desde el borde inferior -> Abrir Asistente
        if (diffY < -110 && touchStartY > window.innerHeight - 130) {
            if (touchStartX > window.innerWidth / 2) {
                // Lado derecho inferior -> Chatbot de texto
                if (typeof toggleChat === 'function') {
                    toggleChat();
                    mostrarAviso('💬 Asistente Virtual');
                }
            } else {
                // Lado izquierdo inferior -> Asistente de voz
                if (typeof toggleVoiceChat === 'function') {
                    toggleVoiceChat();
                    mostrarAviso('🎙️ Asistente de Voz', 'rgba(217, 35, 42, 0.92)');
                }
            }
        }
    }
});


/* ==============================================================
   CONTROL DE CURSOR VIRTUAL CON GESTOS DE CÁMARA - UTLVTE
   ============================================================== */
document.addEventListener('DOMContentLoaded', () => {
    // 1. Crear el puntero visual en pantalla (verde institucional)
    const cursorCamara = document.createElement('div');
    cursorCamara.id = 'cursor-gestos-camara';
    cursorCamara.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: rgba(0, 138, 60, 0.85);
        border: 3px solid #ffffff;
        box-shadow: 0 0 12px rgba(0, 0, 0, 0.45);
        pointer-events: none;
        z-index: 99999;
        display: none;
        transform: translate(-50%, -50%);
        transition: transform 0.08s ease-out, background 0.15s ease;
    `;
    document.body.appendChild(cursorCamara);

    // 2. Crear video oculto para capturar la cámara web
    const videoCamara = document.createElement('video');
    videoCamara.style.display = 'none';
    videoCamara.setAttribute('playsinline', '');
    document.body.appendChild(videoCamara);

    let puedeHacerClic = true;
    let smoothX = window.innerWidth / 2;
    let smoothY = window.innerHeight / 2;

    function procesarMano(results) {
        if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
            cursorCamara.style.display = 'none';
            return;
        }

        cursorCamara.style.display = 'block';
        const mano = results.multiHandLandmarks[0];
        const indice = mano[8]; // Punta del dedo índice
        const pulgar = mano[4]; // Punta del dedo pulgar

        // Coordenadas invertidas en X (efecto espejo)
        const targetX = (1 - indice.x) * window.innerWidth;
        const targetY = indice.y * window.innerHeight;

        // Suavizado para evitar temblor del cursor
        smoothX += (targetX - smoothX) * 0.35;
        smoothY += (targetY - smoothY) * 0.35;

        cursorCamara.style.left = `${smoothX}px`;
        cursorCamara.style.top = `${smoothY}px`;

        // Distancia entre índice y pulgar (pellizco = clic)
        const distancia = Math.hypot(indice.x - pulgar.x, indice.y - pulgar.y);

        if (distancia < 0.045) {
            // Cambia a rojo institucional al hacer clic
            cursorCamara.style.background = 'rgba(217, 35, 42, 0.95)';
            cursorCamara.style.transform = 'translate(-50%, -50%) scale(0.75)';

            if (puedeHacerClic) {
                const elemento = document.elementFromPoint(smoothX, smoothY);
                if (elemento) {
                    elemento.focus();
                    elemento.click();
                }
                puedeHacerClic = false;
                setTimeout(() => { puedeHacerClic = true; }, 650);
            }
        } else {
            cursorCamara.style.background = 'rgba(0, 138, 60, 0.85)';
            cursorCamara.style.transform = 'translate(-50%, -50%) scale(1)';
        }
    }

    // 3. Iniciar detección si las librerías están cargadas en el HTML
    if (typeof Hands !== 'undefined' && typeof Camera !== 'undefined') {
        const hands = new Hands({
            locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
        });

        hands.setOptions({
            maxNumHands: 1,
            modelComplexity: 1,
            minDetectionConfidence: 0.7,
            minTrackingConfidence: 0.7
        });

        hands.onResults(procesarMano);

        const camera = new Camera(videoCamara, {
            onFrame: async () => {
                await hands.send({ image: videoCamara });
            },
            width: 640,
            height: 480
        });
        camera.start().catch(() => {
            console.warn('No se pudo iniciar la cámara para el cursor por gestos.');
        });
    }
});