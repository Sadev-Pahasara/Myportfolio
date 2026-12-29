
const SNOW_CONFIG = {
    enabled: false,
    ambientSnowfall: true,
    clickBursts: true,

    desktopParticles: 150,
    mobileParticles: 50,

    physics: {
        enabled: true,
        gravity: 90,
        airResistance: 0.985,
        windStrength: 7,
        turbulence: 5,
        flutterStrength: 7,
        rotationEnabled: true
    }
};

(() => {
    const canvas = document.getElementById("snowCanvas");

    if (!SNOW_CONFIG.enabled) {
        canvas?.remove();
        return;
    }

    if (!canvas || (!SNOW_CONFIG.ambientSnowfall && !SNOW_CONFIG.clickBursts)) {
        canvas?.remove();
        return;
    }

    const context = canvas.getContext("2d");

    if (!context) {
        canvas.remove();
        return;
    }

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion) {
        canvas.remove();
        return;
    }

    if (window.__snowEffectInitialized) {
        return;
    }

    window.__snowEffectInitialized = true;

    const ambientParticles = [];
    const burstParticles = [];
    const burstParticlePool = [];

    const mobileQuery = window.matchMedia("(max-width: 768px)");
    const maxPixelRatio = 2;

    let width = 0;
    let height = 0;
    let animationFrame = 0;
    let previousTime = 0;
    let resizeTimer = 0;
    let windPhase = 0;
    let windForce = 0;

    const randomBetween = (minimum, maximum) =>
        minimum + Math.random() * (maximum - minimum);

    // AMBIENT SNOW PARTICLES
    const resetAmbientParticle = (particle, initial = false) => {
        const foreground = Math.random() > 0.72;

        const size = foreground
            ? randomBetween(1.8, 3.2)
            : randomBetween(0.55, 1.65);

        // Slower falling speeds
        const terminalVelocity = foreground
            ? randomBetween(35, 60)
            : randomBetween(18, 35);

        particle.x = randomBetween(-size, width + size);

        particle.y = initial
            ? randomBetween(-height * 0.12, height + size)
            : randomBetween(-80, -size);

        particle.vx = randomBetween(-5, 5);
        particle.vy = randomBetween(10, terminalVelocity * 0.55);

        particle.ax = 0;
        particle.ay = 0;

        particle.mass = 0.45 + size * 0.22;
        particle.drag = SNOW_CONFIG.physics.airResistance;

        particle.size = size;
        particle.terminalVelocity = terminalVelocity;

        particle.opacity = foreground
            ? randomBetween(0.48, 0.82)
            : randomBetween(0.16, 0.48);

        particle.phase = randomBetween(0, Math.PI * 2);
        particle.phaseSpeed = randomBetween(0.35, 0.9);

        particle.blur = foreground && Math.random() > 0.72
            ? randomBetween(0.8, 2.2)
            : 0;

        return particle;
    };

    const createAmbientParticle = (initial = false) =>
        resetAmbientParticle({}, initial);

    const syncAmbientParticles = () => {
        const targetCount = mobileQuery.matches
            ? SNOW_CONFIG.mobileParticles
            : SNOW_CONFIG.desktopParticles;

        while (ambientParticles.length < targetCount) {
            ambientParticles.push(createAmbientParticle(true));
        }

        if (ambientParticles.length > targetCount) {
            ambientParticles.length = targetCount;
        }
    };

    // CANVAS RESIZE
    const resizeCanvas = () => {
        width = window.innerWidth;
        height = window.innerHeight;

        const pixelRatio = Math.min(
            window.devicePixelRatio || 1,
            maxPixelRatio
        );

        canvas.width = Math.round(width * pixelRatio);
        canvas.height = Math.round(height * pixelRatio);

        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

        if (SNOW_CONFIG.ambientSnowfall) {
            syncAmbientParticles();
        }
    };

    const scheduleResize = () => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(resizeCanvas, 80);
    };

    // CLICK-TRIGGERED SNOW BURSTS
    const createBurst = (clientX, clientY) => {
        const burstCount = mobileQuery.matches ? 16 : 24;

        for (let index = 0; index < burstCount; index += 1) {
            const angle = randomBetween(0, Math.PI * 2);
            const force = randomBetween(55, 155);
            const size = randomBetween(1.1, 2.9);

            const particle = burstParticlePool.pop() || {};

            particle.x = clientX;
            particle.y = clientY;

            particle.vx = Math.cos(angle) * force;
            particle.vy = Math.sin(angle) * force - randomBetween(15, 45);

            particle.ax = 0;
            particle.ay = 0;

            particle.mass = 0.55 + size * 0.18;

            particle.drag = SNOW_CONFIG.physics.airResistance +
                randomBetween(-0.002, 0.002);

            particle.size = size;
            particle.opacity = randomBetween(0.55, 0.95);

            particle.lifetime = randomBetween(1.25, 2.15);
            particle.age = 0;

            particle.rotation = randomBetween(0, Math.PI * 2);
            particle.rotationSpeed = randomBetween(-2.8, 2.8);

            particle.turbulencePhase = randomBetween(0, Math.PI * 2);
            particle.turbulenceSpeed = randomBetween(1.2, 2.8);

            particle.blur = Math.random() > 0.72
                ? randomBetween(0.8, 1.8)
                : 0;

            burstParticles.push(particle);
        }

        startAnimation();
    };

    // DRAW AMBIENT SNOW
    const drawAmbientParticle = (particle) => {
        context.globalAlpha = particle.opacity;

        context.shadowBlur = particle.blur;
        context.shadowColor = "rgba(255, 255, 255, 0.65)";

        context.beginPath();

        context.arc(
            particle.x,
            particle.y,
            particle.size,
            0,
            Math.PI * 2
        );

        context.fill();
    };

    // DRAW BURST PARTICLES
    const drawBurstParticle = (particle) => {
        const life = Math.max(
            0,
            1 - particle.age / particle.lifetime
        );

        context.globalAlpha = particle.opacity * life * life;

        context.shadowBlur = particle.blur;
        context.shadowColor = "rgba(255, 255, 255, 0.75)";

        context.save();

        context.translate(particle.x, particle.y);
        context.rotate(particle.rotation);

        context.beginPath();

        context.moveTo(-particle.size, 0);
        context.lineTo(particle.size, 0);

        context.moveTo(0, -particle.size);
        context.lineTo(0, particle.size);

        context.moveTo(
            -particle.size * 0.55,
            -particle.size * 0.55
        );

        context.lineTo(
            particle.size * 0.55,
            particle.size * 0.55
        );

        context.moveTo(
            particle.size * 0.55,
            -particle.size * 0.55
        );

        context.lineTo(
            -particle.size * 0.55,
            particle.size * 0.55
        );

        context.strokeStyle = "#ffffff";

        context.lineWidth = Math.max(
            0.55,
            particle.size * 0.2
        );

        context.stroke();
        context.restore();
    };

    // NATURAL WIND MOVEMENT
    const updateWind = (elapsed) => {
        windPhase += elapsed * 0.22;

        const targetWind =
            Math.sin(windPhase) * SNOW_CONFIG.physics.windStrength +
            Math.sin(windPhase * 0.43) *
                SNOW_CONFIG.physics.windStrength *
                0.35;

        const smoothing = Math.min(1, elapsed * 0.65);

        windForce += (targetWind - windForce) * smoothing;
    };

    // UPDATE AMBIENT SNOW
    const updateAmbientParticle = (particle, elapsed) => {
        particle.phase += particle.phaseSpeed * elapsed;

        if (SNOW_CONFIG.physics.enabled) {
            const flutter =
                Math.sin(particle.phase) *
                SNOW_CONFIG.physics.flutterStrength;

            const turbulence =
                Math.sin(
                    particle.phase * 1.7 + windPhase * 0.7
                ) *
                SNOW_CONFIG.physics.turbulence *
                0.45;

            particle.ax =
                (windForce + flutter + turbulence) / particle.mass;

            particle.ay =
                SNOW_CONFIG.physics.gravity /
                particle.mass *
                0.55;

            particle.vx += particle.ax * elapsed;
            particle.vy += particle.ay * elapsed;

            const drag = Math.pow(
                particle.drag,
                elapsed * 60
            );

            particle.vx *= drag;
            particle.vy *= drag;

            particle.vy = Math.min(
                particle.vy,
                particle.terminalVelocity
            );

        } else {
            particle.vx = Math.sin(particle.phase) * 8;
            particle.vy = particle.terminalVelocity * 0.55;
        }

        particle.x += particle.vx * elapsed;
        particle.y += particle.vy * elapsed;

        if (particle.y > height + particle.size * 2) {
            resetAmbientParticle(particle, false);

        } else if (particle.x > width + 20) {
            particle.x = -20;

        } else if (particle.x < -20) {
            particle.x = width + 20;
        }
    };

    // UPDATE BURST PARTICLES
    const updateBurstParticle = (particle, elapsed) => {
        particle.age += elapsed;

        particle.turbulencePhase +=
            particle.turbulenceSpeed * elapsed;

        if (SNOW_CONFIG.physics.enabled) {
            const turbulence =
                Math.sin(particle.turbulencePhase) *
                SNOW_CONFIG.physics.turbulence *
                0.55;

            particle.ax =
                (windForce + turbulence) / particle.mass;

            particle.ay =
                SNOW_CONFIG.physics.gravity / particle.mass;

            particle.vx += particle.ax * elapsed;
            particle.vy += particle.ay * elapsed;

            const drag = Math.pow(
                particle.drag,
                elapsed * 60
            );

            particle.vx *= drag;
            particle.vy *= drag;

        } else {
            particle.ax = 0;
            particle.ay = 0;

            particle.vx *= Math.pow(0.985, elapsed * 60);
            particle.vy *= Math.pow(0.985, elapsed * 60);
        }

        particle.x += particle.vx * elapsed;
        particle.y += particle.vy * elapsed;

        if (SNOW_CONFIG.physics.rotationEnabled) {
            particle.rotation += particle.rotationSpeed * elapsed;

            particle.rotationSpeed *= Math.pow(
                0.995,
                elapsed * 60
            );
        }
    };

    // MAIN ANIMATION LOOP
    const animate = (time) => {
        animationFrame = 0;

        const elapsed = previousTime
            ? Math.min((time - previousTime) / 1000, 0.033)
            : 1 / 60;

        previousTime = time;

        context.clearRect(0, 0, width, height);

        context.fillStyle = "#ffffff";

        updateWind(elapsed);

        // Ambient snowfall
        if (SNOW_CONFIG.ambientSnowfall) {
            ambientParticles.forEach((particle) => {
                updateAmbientParticle(particle, elapsed);
                drawAmbientParticle(particle);
            });
        }

        // Click bursts
        for (
            let index = burstParticles.length - 1;
            index >= 0;
            index -= 1
        ) {
            const particle = burstParticles[index];

            updateBurstParticle(particle, elapsed);

            if (particle.age >= particle.lifetime) {
                burstParticles.splice(index, 1);
                burstParticlePool.push(particle);

            } else {
                drawBurstParticle(particle);
            }
        }

        context.globalAlpha = 1;
        context.shadowBlur = 0;

        if (
            SNOW_CONFIG.ambientSnowfall ||
            burstParticles.length > 0
        ) {
            startAnimation();
        }
    };

    // START ANIMATION
    function startAnimation() {
        if (!animationFrame) {
            previousTime = 0;

            animationFrame = window.requestAnimationFrame(animate);
        }
    }

    // POINTER INTERACTION
    const handlePointerDown = (event) => {
        if (event.pointerType === "mouse" && event.button !== 0) {
            return;
        }

        createBurst(event.clientX, event.clientY);
    };

    // INITIALIZATION
    resizeCanvas();

    if (SNOW_CONFIG.ambientSnowfall) {
        startAnimation();
    }

    window.addEventListener(
        "resize",
        scheduleResize,
        { passive: true }
    );

    window.addEventListener(
        "orientationchange",
        scheduleResize,
        { passive: true }
    );

    if (SNOW_CONFIG.clickBursts) {
        window.addEventListener(
            "pointerdown",
            handlePointerDown,
            { passive: true }
        );
    }
})();
