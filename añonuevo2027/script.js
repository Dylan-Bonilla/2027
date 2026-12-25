"use strict";

/* =========================================
   1. CONFIGURACIÓN GENERAL
========================================= */

const CONFIG = {
    targetYear: 2027,
    targetMonth: 1,
    targetDay: 1,
    targetHour: 0,
    targetMinute: 0,
    targetSecond: 0,

    totalChapters: 9,

    // true = permite probar antes de Año Nuevo.
    // false = respeta la fecha real de desbloqueo.
    testMode: false,

    storageKey: "nuestras-proximas-paginas-progress"
};


/* =========================================
   2. ELEMENTOS DEL DOM
========================================= */

const waitingScreen = document.getElementById("waiting-screen");
const mainExperience = document.getElementById("main-experience");

const chapters = Array.from(
    document.querySelectorAll(".chapter")
);

const startButton = document.getElementById("start-button");
const mainBook = document.getElementById("main-book");

const chapterNavigation = document.getElementById(
    "chapter-navigation"
);

const previousButton = document.getElementById(
    "previous-button"
);

const nextButton = document.getElementById(
    "next-button"
);

const chapterIndicator = document.getElementById(
    "chapter-indicator"
);

const soundToggle = document.getElementById(
    "sound-toggle"
);

const backgroundMusic = document.getElementById(
    "background-music"
);

const particleCanvas = document.getElementById("particle-canvas");


/* =========================================
   3. ESTADO DE LA EXPERIENCIA
========================================= */

let currentChapter = 1;
let experienceStarted = false;
let isTurningPage = false;
let soundEnabled = false;

let unlockInterval = null;
let particleAnimationId = null;

let particles = [];
let canvasWidth = 0;
let canvasHeight = 0;
let lastFrameTime = 0;


/* =========================================
   4. OBTENER LA FECHA DE HONDURAS
========================================= */

function getHondurasDate() {

    const formatter = new Intl.DateTimeFormat(
        "en-CA",
        {
            timeZone: "America/Tegucigalpa",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hourCycle: "h23"
        }
    );

    const parts = formatter.formatToParts(new Date());

    const date = {};

    parts.forEach(part => {

        if (part.type !== "literal") {
            date[part.type] = Number(part.value);
        }

    });

    return date;
}


/* =========================================
   5. COMPROBAR SI YA ES 2027
========================================= */

function isExperienceUnlocked() {

    // Modo de prueba: ignora temporalmente la fecha.
    if (CONFIG.testMode) {
        return true;
    }

    const now = getHondurasDate();

    const currentDate = [
        now.year,
        now.month,
        now.day,
        now.hour,
        now.minute,
        now.second
    ];

    const targetDate = [
        CONFIG.targetYear,
        CONFIG.targetMonth,
        CONFIG.targetDay,
        CONFIG.targetHour,
        CONFIG.targetMinute,
        CONFIG.targetSecond
    ];

    for (let i = 0; i < currentDate.length; i++) {

        if (currentDate[i] > targetDate[i]) {
            return true;
        }

        if (currentDate[i] < targetDate[i]) {
            return false;
        }

    }

    return true;
}


/* =========================================
   6. MOSTRAR LA EXPERIENCIA
========================================= */

function unlockExperience() {

    if (!waitingScreen || !mainExperience) {
        return;
    }

    waitingScreen.classList.add("hidden");
    mainExperience.classList.remove("hidden");

    initializeParticles();

    if (unlockInterval) {

        clearInterval(unlockInterval);
        unlockInterval = null;

    }

}


/* =========================================
   7. COMPROBACIÓN AUTOMÁTICA
========================================= */

function checkUnlockTime() {

    if (isExperienceUnlocked()) {
        unlockExperience();
    }

}


function initializeUnlockSystem() {

    checkUnlockTime();

    if (!isExperienceUnlocked()) {

        unlockInterval = setInterval(
            checkUnlockTime,
            1000
        );

    }

}


/* =========================================
   8. GUARDAR EL PROGRESO
========================================= */

function saveProgress() {

    try {

        localStorage.setItem(
            CONFIG.storageKey,
            JSON.stringify({
                chapter: currentChapter,
                started: experienceStarted
            })
        );

    } catch (error) {

        console.warn(
            "No se pudo guardar el progreso:",
            error
        );

    }

}


/* =========================================
   9. RECUPERAR EL PROGRESO
========================================= */

function loadProgress() {

    try {

        const savedProgress = localStorage.getItem(
            CONFIG.storageKey
        );

        if (!savedProgress) {
            return;
        }

        const progress = JSON.parse(savedProgress);

        if (
            progress &&
            Number.isInteger(progress.chapter) &&
            progress.chapter >= 1 &&
            progress.chapter <= CONFIG.totalChapters
        ) {

            // Conservamos el registro anterior.
            // La experiencia siempre comenzará desde la primera página.

        }

    } catch (error) {

        console.warn(
            "No se pudo recuperar el progreso:",
            error
        );

    }

}


/* =========================================
   10. MOSTRAR UN CAPÍTULO
========================================= */

function showChapter(chapterNumber, direction = "next") {

    if (
        chapterNumber < 1 ||
        chapterNumber > CONFIG.totalChapters ||
        isTurningPage
    ) {
        return;
    }

    const currentElement = chapters[currentChapter - 1];
    const nextElement = chapters[chapterNumber - 1];

    if (!currentElement || !nextElement) {
        return;
    }

    if (currentChapter === chapterNumber) {
        return;
    }

    isTurningPage = true;

    const outgoingClass = direction === "next"
        ? "page-turn-out-next"
        : "page-turn-out-prev";

    const incomingClass = direction === "next"
        ? "page-turn-in-next"
        : "page-turn-in-prev";

    // Preparar la página que entra.

    nextElement.classList.remove("hidden");
    nextElement.classList.remove("active");

    nextElement.classList.add(incomingClass);

    // Animar la página que sale.

    currentElement.classList.add(outgoingClass);

    currentChapter = chapterNumber;

    updateNavigation();
    saveProgress();

    setTimeout(() => {

        currentElement.classList.remove(
            "active",
            outgoingClass
        );

        currentElement.classList.add("hidden");

        nextElement.classList.remove(incomingClass);
        nextElement.classList.add("active");

        isTurningPage = false;

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    }, 650);

}


/* =========================================
   11. ACTUALIZAR LA NAVEGACIÓN
========================================= */

function updateNavigation() {

    if (chapterIndicator) {

        chapterIndicator.textContent =
            `Página ${currentChapter} de ${CONFIG.totalChapters}`;

    }

    if (previousButton) {
        previousButton.disabled = currentChapter === 1;
    }

    if (nextButton) {
        nextButton.disabled =
            currentChapter === CONFIG.totalChapters;
    }

}


/* =========================================
   12. INICIAR Y ABRIR EL LIBRO
========================================= */

function startExperience() {

    if (!isExperienceUnlocked()) {
        return;
    }

    if (experienceStarted) {
        return;
    }

    experienceStarted = true;

    if (startButton) {

        startButton.disabled = true;

        startButton.setAttribute(
            "aria-label",
            "Abriendo el libro"
        );

    }

    // Reiniciar la experiencia desde la primera página.

    currentChapter = 1;

    chapters.forEach((chapter, index) => {

        chapter.classList.toggle("active", index === 0);
        chapter.classList.toggle("hidden", index !== 0);

    });

    updateNavigation();

    // Abrir la portada en 3D.

    if (mainBook) {

        mainBook.classList.add("is-open");

    }

    saveProgress();

    // Esperar a que la animación de apertura termine.

    setTimeout(() => {

        if (startButton) {
            startButton.classList.add("hidden");
        }

        if (chapterNavigation) {
            chapterNavigation.classList.remove("hidden");
        }

        updateNavigation();

    }, 1600);

}


/* =========================================
   13. AVANZAR DE CAPÍTULO
========================================= */

function nextChapter() {

    if (!experienceStarted || isTurningPage) {
        return;
    }

    if (currentChapter < CONFIG.totalChapters) {

        showChapter(currentChapter + 1, "next");

    }

}


/* =========================================
   14. RETROCEDER DE CAPÍTULO
========================================= */

function previousChapter() {

    if (!experienceStarted || isTurningPage) {
        return;
    }

    if (currentChapter > 1) {

        showChapter(currentChapter - 1, "prev");

    }

}



/* =========================================
   15. CONTROL DEL SONIDO
========================================= */

async function toggleSound() {

    if (!backgroundMusic) {
        console.error(
            "No se encontró el elemento de audio."
        );
        return;
    }

    // Si la música está apagada, intentar reproducirla.

    if (!soundEnabled) {

        try {

            backgroundMusic.volume = 0.35;

            await backgroundMusic.play();

            soundEnabled = true;

        } catch (error) {

            console.error(
                "No se pudo reproducir la música:",
                error
            );

            soundEnabled = false;

        }

    } else {

        // Si está encendida, pausarla.

        backgroundMusic.pause();

        soundEnabled = false;

    }

    // Actualizar el botón.

    if (soundToggle) {

        soundToggle.setAttribute(
            "aria-pressed",
            String(soundEnabled)
        );

        soundToggle.textContent = soundEnabled
            ? "▶"
            : "⏸";

    }

}



/* =========================================
   16. SISTEMA DE PARTÍCULAS
========================================= */

function createParticle() {

    return {

        x: Math.random() * canvasWidth,
        y: Math.random() * canvasHeight,

        radius: Math.random() * 1.8 + 0.5,

        speedY: Math.random() * 0.25 + 0.08,
        speedX: (Math.random() - 0.5) * 0.15,

        opacity: Math.random() * 0.55 + 0.2,

        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: Math.random() * 0.025 + 0.008

    };

}


function resizeParticleCanvas() {

    if (!particleCanvas) {
        return;
    }

    const context = particleCanvas.getContext("2d");

    if (!context) {
        return;
    }

    const rect = particleCanvas.getBoundingClientRect();

    canvasWidth = rect.width;
    canvasHeight = rect.height;

    const pixelRatio = Math.min(
        window.devicePixelRatio || 1,
        1.5
    );

    particleCanvas.width = Math.round(
        canvasWidth * pixelRatio
    );

    particleCanvas.height = Math.round(
        canvasHeight * pixelRatio
    );

    context.setTransform(
        pixelRatio,
        0,
        0,
        pixelRatio,
        0,
        0
    );

    const particleCount = Math.min(
        75,
        Math.max(30, Math.floor(canvasWidth / 9))
    );

    particles = Array.from(
        { length: particleCount },
        createParticle
    );

}


function drawParticles(timestamp) {

    if (!particleCanvas) {
        return;
    }

    const context = particleCanvas.getContext("2d");

    if (!context) {
        return;
    }

    const deltaTime = lastFrameTime
        ? Math.min((timestamp - lastFrameTime) / 16.67, 2)
        : 1;

    lastFrameTime = timestamp;

    context.clearRect(
        0,
        0,
        canvasWidth,
        canvasHeight
    );

    particles.forEach(particle => {

        particle.y += particle.speedY * deltaTime;
        particle.x += particle.speedX * deltaTime;

        particle.phase += particle.twinkleSpeed * deltaTime;

        const twinkle = (
            Math.sin(particle.phase) + 1
        ) / 2;

        const opacity = (
            particle.opacity * (0.45 + twinkle * 0.55)
        );

        // Volver a aparecer desde abajo.

        if (particle.y > canvasHeight + 5) {

            particle.y = -5;
            particle.x = Math.random() * canvasWidth;

        }

        if (particle.x < -5) {
            particle.x = canvasWidth + 5;
        }

        if (particle.x > canvasWidth + 5) {
            particle.x = -5;
        }

        context.beginPath();

        context.arc(
            particle.x,
            particle.y,
            particle.radius,
            0,
            Math.PI * 2
        );

        context.fillStyle =
            `rgba(231, 205, 145, ${opacity})`;

        context.fill();

    });

    particleAnimationId = requestAnimationFrame(drawParticles);

}


function initializeParticles() {

    if (!particleCanvas) {
        return;
    }

    if (
        window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches
    ) {
        return;
    }

    if (particleAnimationId) {
        cancelAnimationFrame(particleAnimationId);
    }

    resizeParticleCanvas();

    lastFrameTime = 0;

    particleAnimationId = requestAnimationFrame(drawParticles);

}


function stopParticles() {

    if (particleAnimationId) {

        cancelAnimationFrame(particleAnimationId);

        particleAnimationId = null;

    }

}


function resumeParticles() {

    if (
        !document.hidden &&
        !particleAnimationId &&
        mainExperience &&
        !mainExperience.classList.contains("hidden")
    ) {

        initializeParticles();

    }

}


/* =========================================
   17. CONECTAR LOS BOTONES
========================================= */

if (startButton) {

    startButton.addEventListener(
        "click",
        startExperience
    );

}


if (nextButton) {

    nextButton.addEventListener(
        "click",
        nextChapter
    );

}


if (previousButton) {

    previousButton.addEventListener(
        "click",
        previousChapter
    );

}


if (soundToggle) {

    soundToggle.addEventListener(
        "click",
        toggleSound
    );

}


/* =========================================
   18. EVENTOS DEL NAVEGADOR
========================================= */

window.addEventListener(
    "resize",
    () => {

        if (
            mainExperience &&
            !mainExperience.classList.contains("hidden")
        ) {

            resizeParticleCanvas();

        }

    }
);


document.addEventListener(
    "visibilitychange",
    () => {

        if (document.hidden) {

            stopParticles();

        } else {

            resumeParticles();

        }

    }
);


/* =========================================
   19. INICIALIZAR EL PROYECTO
========================================= */

function initializeProject() {

    loadProgress();

    // Siempre comenzar desde la primera página.

    currentChapter = 1;
    experienceStarted = false;

    chapters.forEach((chapter, index) => {

        chapter.classList.toggle("active", index === 0);
        chapter.classList.toggle("hidden", index !== 0);

    });

    if (chapterNavigation) {
        chapterNavigation.classList.add("hidden");
    }

    if (mainBook) {
        mainBook.classList.remove("is-open");
    }

    initializeUnlockSystem();

}


initializeProject();