interface SnowSurface {
    element: HTMLElement | null;
    left: number;
    right: number;
    top: number;
}

interface SnowPosition {
    x: number;
    bottom: number;
}

// Reserve enough room for both drift and waves so flakes never enter from a side.
export const getSnowPath = (width: number, size: number, position: number, requestedDrift: number, requestedWave: number) => {
    const margin = Math.min(size, width / 4);
    const right = Math.max(margin, width - size * 2);
    const left = margin + Math.max(0, Math.min(1, position)) * (right - margin);
    const wave = Math.min(Math.abs(requestedWave), left - margin, right - left);
    const drift = Math.max(margin + wave - left, Math.min(right - wave - left, requestedDrift));
    return {left, drift, waveAmplitude: Math.sign(requestedWave) * wave};
};

// Check the path between frames so fast flakes cannot pass through thin surfaces.
export const findSnowLanding = (
    previous: SnowPosition,
    current: SnowPosition,
    surfaces: SnowSurface[],
) => {
    const distance = current.bottom - previous.bottom;
    if (distance <= 0) return null;

    let landing: {surface: SnowSurface; x: number} | null = null;
    for (const surface of surfaces) {
        if (surface.top < previous.bottom || surface.top > current.bottom) continue;
        const progress = (surface.top - previous.bottom) / distance;
        const x = previous.x + (current.x - previous.x) * progress;
        if (x < surface.left || x > surface.right) continue;
        if (!landing || surface.top < landing.surface.top) landing = {surface, x};
    }
    return landing;
};

const RESET_INTERVAL = 5 * 60_000;
const MAX_SETTLED_FLAKES = 2000;
const SURFACE_SELECTOR = '[data-slot="card"], [data-snow-surface], footer, button, input:not([type="hidden"]), textarea, select, img';

export const startSnowAccumulation = (root: HTMLDivElement, layer: HTMLDivElement) => {
    const particles = Array.from(root.querySelectorAll<HTMLElement>('.snowfall__flake')).map(element => ({
        element,
        icon: element.querySelector('svg')!,
        animations: element.getAnimations({subtree: true}),
        previous: null as SnowPosition | null,
        position: parseFloat(element.style.getPropertyValue('--snow-left')) / 100,
        size: parseFloat(element.style.getPropertyValue('--snow-size')),
        drift: parseFloat(element.style.getPropertyValue('--snow-drift')),
        wave: parseFloat(element.style.getPropertyValue('--snow-wave-amplitude')),
    }));
    const settled: {node: HTMLSpanElement; element: HTMLElement | null; offset: number; size: number}[] = [];
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let surfaces: SnowSurface[] = [];
    let lastMeasurement = -Infinity;
    let frame = 0;

    const restartParticle = (particle: typeof particles[number], randomize: boolean) => {
        if (randomize) particle.position = Math.random();
        const path = getSnowPath(window.innerWidth, particle.size, particle.position, particle.drift, particle.wave);
        particle.element.style.setProperty('--snow-path-left', `${path.left}px`);
        particle.element.style.setProperty('--snow-path-drift', `${path.drift}px`);
        particle.element.style.setProperty('--snow-path-wave', `${path.waveAmplitude}px`);
        // Reset all clocks to the start, before the positive entrance delay.
        for (const animation of particle.animations) animation.currentTime = 0;
        particle.previous = null;
    };

    const measureSurfaces = () => {
        surfaces = [];
        for (const element of document.querySelectorAll<HTMLElement>(SURFACE_SELECTOR)) {
            if (element.closest('.snowfall, .snowfall-toggle')) continue;
            const rect = element.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0 || rect.top < 0 || rect.top >= window.innerHeight) continue;
            const style = getComputedStyle(element);
            if (style.visibility !== 'visible' || Number(style.opacity) === 0) continue;
            const x = Math.max(0, rect.left) + (Math.min(window.innerWidth, rect.right) - Math.max(0, rect.left)) / 2;
            const hit = document.elementFromPoint(x, rect.top + Math.min(2, rect.height / 2));
            if (!hit || !element.contains(hit)) continue;
            surfaces.push({
                element,
                left: rect.left + Math.min(parseFloat(style.borderTopLeftRadius) || 0, rect.width / 2, rect.height / 2),
                right: rect.right - Math.min(parseFloat(style.borderTopRightRadius) || 0, rect.width / 2, rect.height / 2),
                top: rect.top,
            });
        }
        surfaces.push({element: null, left: 0, right: window.innerWidth, top: window.innerHeight});

        const byElement = new Map(surfaces.map(surface => [surface.element, surface]));
        for (let index = settled.length - 1; index >= 0; index--) {
            const flake = settled[index]!;
            const surface = byElement.get(flake.element);
            if (!surface) {
                flake.node.remove();
                settled.splice(index, 1);
                continue;
            }
            const x = surface.left + flake.offset * (surface.right - surface.left);
            flake.node.style.transform = `translate3d(${x - flake.size / 2}px, ${surface.top - flake.size}px, 0)`;
        }
    };

    const reset = () => {
        layer.replaceChildren();
        settled.length = 0;
        // Restart the fade clock with the cleared accumulation.
        for (const animation of layer.getAnimations()) {
            animation.currentTime = 0;
            animation.play();
        }
    };
    const resetTimer = window.setInterval(reset, RESET_INTERVAL);

    const animate = (time: number) => {
        if (time - lastMeasurement >= 250) {
            measureSurfaces();
            lastMeasurement = time;
        }

        // Batch geometry reads before creating settled flakes or resetting animations.
        const positions = particles.map(particle => particle.icon.getBoundingClientRect());
        particles.forEach((particle, index) => {
            const rect = positions[index]!;
            const current = {x: rect.left + rect.width / 2, bottom: rect.bottom};
            const previous = particle.previous;
            particle.previous = current;
            if (!previous || rect.width === 0) return;

            const landing = findSnowLanding(previous, current, surfaces);
            if (!landing) return;
            const opacity = Number(getComputedStyle(particle.element).opacity) * Number(getComputedStyle(particle.icon).opacity);
            // Melting flakes that are already invisible do not accumulate.
            if (opacity > 0.03) {
                const node = document.createElement('span');
                node.className = 'snowfall__settled';
                node.style.width = `${rect.width}px`;
                node.style.height = `${rect.width}px`;
                node.style.opacity = String(opacity);
                node.style.transform = `translate3d(${landing.x - rect.width / 2}px, ${landing.surface.top - rect.width}px, 0)`;
                node.append(particle.icon.cloneNode(true));
                layer.append(node);
                const width = landing.surface.right - landing.surface.left;
                settled.push({node, element: landing.surface.element, offset: width ? (landing.x - landing.surface.left) / width : 0.5, size: rect.width});
                if (settled.length > MAX_SETTLED_FLAKES) settled.shift()!.node.remove();
            }

            // Send the falling flake back above the screen, including its wave/melt clocks.
            restartParticle(particle, true);
        });
        frame = requestAnimationFrame(animate);
    };

    const invalidate = () => { lastMeasurement = -Infinity; };
    const resize = () => {
        for (const particle of particles) restartParticle(particle, false);
        invalidate();
    };
    const syncMotion = () => {
        cancelAnimationFrame(frame);
        for (const particle of particles) {
            particle.animations = particle.element.getAnimations({subtree: true});
            restartParticle(particle, false);
        }
        invalidate();
        if (!document.hidden && !reducedMotion.matches) frame = requestAnimationFrame(animate);
    };
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', invalidate, true);
    document.addEventListener('visibilitychange', syncMotion);
    reducedMotion.addEventListener('change', syncMotion);
    syncMotion();

    return () => {
        cancelAnimationFrame(frame);
        clearInterval(resetTimer);
        window.removeEventListener('resize', resize);
        window.removeEventListener('scroll', invalidate, true);
        document.removeEventListener('visibilitychange', syncMotion);
        reducedMotion.removeEventListener('change', syncMotion);
        reset();
    };
};
