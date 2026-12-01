import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const source = ts.transpileModule(
    readFileSync(new URL('../src/app/components/snowfall/snowfall-accumulation.ts', import.meta.url), 'utf8'),
    {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2024}},
).outputText;

const load = (globals = {}) => {
    const exports = {};
    vm.runInNewContext(source, {exports, ...globals});
    return exports;
};

const {findSnowLanding, getSnowPath} = load();
const floor = {element: null, left: 0, right: 800, top: 600};
const card = {element: {}, left: 100, right: 220, top: 200};

test('paths begin across the full width and keep drift and waves inside the side edges', () => {
    for (const width of [320, 800, 1920]) {
        for (const size of [4, 13]) {
            const starts = [];
            for (const position of [0, 0.05, 0.25, 0.5, 0.75, 0.95, 1]) {
                for (const drift of [-110, 0, 110]) {
                    for (const wave of [-42, 0, 42]) {
                        const path = getSnowPath(width, size, position, drift, wave);
                        starts.push(path.left);
                        const amplitude = Math.abs(path.waveAmplitude);
                        assert.ok(Math.min(path.left, path.left + path.drift) - amplitude >= size - 0.001);
                        assert.ok(Math.max(path.left, path.left + path.drift) + amplitude <= width - size * 2 + 0.001);
                    }
                }
            }
            assert.ok(Math.min(...starts) < width * 0.1);
            assert.ok(Math.max(...starts) > width * 0.9);
        }
    }
});

test('lands on the first surface crossed, regardless of selector order', () => {
    const lower = {...card, top: 210};
    const landing = findSnowLanding({x: 150, bottom: 180}, {x: 150, bottom: 250}, [floor, lower, card]);
    assert.equal(landing.surface, card);
});

test('uses the horizontal position at impact for diagonal and wave paths', () => {
    const landing = findSnowLanding({x: 50, bottom: 180}, {x: 250, bottom: 220}, [card]);
    assert.equal(landing.surface, card);
    assert.equal(landing.x, 150);
});

test('missed elements let flakes reach the bottom', () => {
    assert.equal(findSnowLanding({x: 400, bottom: 180}, {x: 400, bottom: 220}, [card, floor]), null);
    assert.equal(findSnowLanding({x: 400, bottom: 590}, {x: 400, bottom: 610}, [card, floor]).surface, floor);
});

test('animation wraparound and horizontal movement do not create false landings', () => {
    assert.equal(findSnowLanding({x: 150, bottom: 650}, {x: 150, bottom: -20}, [card, floor]), null);
    assert.equal(findSnowLanding({x: 90, bottom: 200}, {x: 150, bottom: 200}, [card]), null);
});

const events = () => {
    const listeners = new Map();
    return {
        listeners,
        addEventListener: (name, callback) => listeners.set(name, callback),
        removeEventListener: name => listeners.delete(name),
        emit: name => listeners.get(name)?.(),
    };
};

class Element {
    children = [];
    properties = new Map([
        ['--snow-delay', '5s'], ['--snow-left', '50%'], ['--snow-size', '10px'],
        ['--snow-drift', '100px'], ['--snow-wave-amplitude', '20px'],
    ]);
    style = {
        getPropertyValue: name => this.properties.get(name),
        setProperty: (name, value) => this.properties.set(name, value),
    };
    animation = {currentTime: 100, play() { this.played = true; }};
    rect = {left: 100, right: 220, top: 200, width: 120, height: 40};
    opacity = '1';
    visibility = 'visible';
    closest() { return null; }
    contains(element) { return element === this; }
    getBoundingClientRect() { return this.rect; }
    getAnimations() { return [this.animation]; }
    cloneNode() { return new Element(); }
    append(child) { child.parent = this; this.children.push(child); }
    remove() { this.parent.children = this.parent.children.filter(child => child !== this); }
    replaceChildren() { this.children = []; }
}

const setup = () => {
    const surface = new Element();
    const icon = new Element();
    const particle = new Element();
    particle.querySelector = () => icon;
    const root = {querySelectorAll: () => [particle]};
    const layer = new Element();
    const media = {...events(), matches: false};
    const frames = new Map();
    const timers = new Map();
    let nextFrame = 0;
    const window = {
        ...events(), innerWidth: 800, innerHeight: 600,
        matchMedia: () => media,
        setInterval: (callback, delay) => { timers.set(1, {callback, delay}); return 1; },
    };
    const document = {
        ...events(), hidden: false, surfaces: [surface],
        querySelectorAll() { return this.surfaces; },
        elementFromPoint: () => surface,
        createElement: () => new Element(),
    };
    const {startSnowAccumulation} = load({
        window, document,
        getComputedStyle: element => ({opacity: element.opacity, visibility: element.visibility, borderTopLeftRadius: '0px', borderTopRightRadius: '0px'}),
        requestAnimationFrame: callback => { frames.set(++nextFrame, callback); return nextFrame; },
        cancelAnimationFrame: id => frames.delete(id),
        clearInterval: id => timers.delete(id),
    });
    const cleanup = startSnowAccumulation(root, layer);
    return {
        surface, icon, particle, layer, media, frames, timers, window, document, cleanup,
        frame(bottom, time = 0, x = 150) {
            icon.rect = {left: x - 5, bottom, width: 10, height: 10};
            const [id, callback] = frames.entries().next().value;
            frames.delete(id);
            callback(time);
        },
    };
};

test('settles flakes on elements and restarts the falling animation', () => {
    const app = setup();
    app.frame(190);
    app.frame(210, 16);
    assert.equal(app.layer.children.length, 1);
    assert.equal(app.layer.children[0].style.transform, 'translate3d(145px, 190px, 0)');
    assert.equal(app.particle.animation.currentTime, 0);
    app.cleanup();
});

test('settled snow follows moving elements and disappears with removed elements', () => {
    const app = setup();
    app.frame(190);
    app.frame(210, 16);
    app.surface.rect.top = 260;
    app.frame(20, 300);
    assert.equal(app.layer.children[0].style.transform, 'translate3d(145px, 250px, 0)');
    app.document.surfaces = [];
    app.frame(40, 600);
    assert.equal(app.layer.children.length, 0);
    app.cleanup();
});

test('hidden surfaces are ignored and flakes settle at the viewport bottom', () => {
    const app = setup();
    app.surface.visibility = 'hidden';
    app.frame(590);
    app.frame(610, 16);
    assert.equal(app.layer.children[0].style.transform, 'translate3d(145px, 590px, 0)');
    app.cleanup();
});

test('fully melted flakes never leave a settled clone', () => {
    const app = setup();
    app.icon.opacity = '0';
    app.frame(190);
    app.frame(210, 16);
    assert.equal(app.layer.children.length, 0);
    assert.equal(app.particle.animation.currentTime, 0);
    app.cleanup();
});

test('clears accumulation every five minutes and restarts the fade', () => {
    const app = setup();
    app.frame(190);
    app.frame(210, 16);
    const timer = app.timers.get(1);
    assert.equal(timer.delay, 300_000);
    timer.callback();
    assert.equal(app.layer.children.length, 0);
    assert.equal(app.layer.animation.currentTime, 0);
    assert.equal(app.layer.animation.played, true);
    app.cleanup();
});

test('motion preference changes stop collision work; stopping removes timers and listeners', () => {
    const app = setup();
    app.media.matches = true;
    app.media.emit('change');
    assert.equal(app.frames.size, 0);
    app.media.matches = false;
    app.media.emit('change');
    assert.equal(app.frames.size, 1);
    app.cleanup();
    for (const resource of [app.frames, app.timers, app.window.listeners, app.document.listeners, app.media.listeners]) {
        assert.equal(resource.size, 0);
    }
});

test('resizing keeps paths within the new width and restarts from above the screen', () => {
    const app = setup();
    app.particle.animation.currentTime = 12000;
    app.window.innerWidth = 320;
    app.window.emit('resize');
    const left = parseFloat(app.particle.properties.get('--snow-path-left'));
    const drift = parseFloat(app.particle.properties.get('--snow-path-drift'));
    const wave = Math.abs(parseFloat(app.particle.properties.get('--snow-path-wave')));
    assert.ok(left - wave >= 10);
    assert.ok(left + drift + wave <= 300);
    assert.equal(app.particle.animation.currentTime, 0);
    // Preserve the original settings for effect remounts and later viewport changes.
    assert.equal(app.particle.properties.get('--snow-left'), '50%');
    assert.equal(app.particle.properties.get('--snow-drift'), '100px');
    assert.equal(app.particle.properties.get('--snow-wave-amplitude'), '20px');
    app.cleanup();
});
