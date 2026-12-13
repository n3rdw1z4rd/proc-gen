import { Clock, rng } from '@n3rdw1z4rd/core';
import { Renderer } from '@n3rdw1z4rd/core/three';
import { computed, Signal } from '@n3rdw1z4rd/smoke-ui';
import { COLOR_BG, COLOR_FG, COLOR_FG_MUTED, FONT_MONO, FONT_SIZE_SM, RADIUS_SM, SPACING_SM } from '@n3rdw1z4rd/smoke-ui-components';
import { AmbientLight, DirectionalLight, GridHelper, PerspectiveCamera, Scene, type WebGLRenderer } from 'three';
import { OrbitControls } from 'three/examples/jsm/Addons.js';
import { visibleWhen } from '../ui';
import type { StatValues } from './stats';

export interface BasicSceneOptions {
    /** seeds the shared rng before anything else runs */
    seed?: number,
    /** where the canvas goes, default document.body */
    parent?: HTMLElement,
    /** camera distance along +z, default 5 */
    cameraDistance?: number,
    /** ambient and directional light, default true */
    lights?: boolean,
    /** 100 x 100 grid helper, default true */
    grid?: boolean,
    /** performance overlay in the bottom-right corner, default true */
    perf?: boolean,
}

/**
 * Called every frame with the delta and elapsed time in seconds. Return values to show them in the
 * performance overlay, under the renderer's own numbers.
 */
export type FrameCallback = (deltaTime: number, elapsedTime: number) => StatValues | void;

/**
 * Renderer, camera with orbit controls, scene, lights, clock and performance overlay: what
 * ThreeJsBoilerPlate set up in the old core.
 */
export function createBasicScene(options: BasicSceneOptions = {}) {
    if (options.seed !== undefined) rng.seed = options.seed;

    const parent = options.parent ?? document.body;

    const renderer = new Renderer({ antialias: true });
    parent.appendChild(renderer.domElement);

    const camera = new PerspectiveCamera(75, 1, 0.1, 1000);
    camera.position.z = options.cameraDistance ?? 5;

    const controls = new OrbitControls(camera, renderer.domElement);

    const scene = new Scene();

    if (options.lights !== false) {
        scene.add(new AmbientLight());
        scene.add(new DirectionalLight());
    }

    if (options.grid !== false) scene.add(new GridHelper(100, 100, 0xff0000));

    const clock = new Clock();
    const perf = options.perf !== false ? createPerfOverlay(renderer, parent) : undefined;

    const resize = () => {
        if (renderer.resize()) {
            camera.aspect = renderer.aspectRatio;
            camera.updateProjectionMatrix();
        }
    };

    resize();

    /** Starts the frame loop: resize, controls, `update`, render, performance overlay. */
    const start = (update?: FrameCallback) => clock.start((deltaTime: number, elapsedTime: number) => {
        const frameStart = performance.now();

        resize();
        controls.update(deltaTime);
        const values = update?.(deltaTime, elapsedTime);
        renderer.render(scene, camera);

        perf?.frame(performance.now() - frameStart, values);
    });

    return { renderer, camera, controls, scene, clock, perf, start };
}

/** how often the overlay's numbers change, in ms */
const PERF_REFRESH_MS = 250;
/** localStorage key that remembers whether the overlay was left open */
const PERF_OPEN_KEY = 'proc-gen.perf.open';

/** Chrome only: the JS heap, see performance.memory */
interface MemoryInfo { usedJSHeapSize: number, jsHeapSizeLimit: number }

/** Chromium only: user-agent client hints, see navigator.userAgentData */
interface UserAgentData { platform: string }

/** 1234 → "1.2k", 1234567 → "1.2M" */
const compact = (n: number) => (n < 1e3 ? String(n) : n < 1e6 ? `${(n / 1e3).toFixed(1)}k` : `${(n / 1e6).toFixed(1)}M`);
const ms = (n: number) => n.toFixed(1);

/**
 * "ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro, Unspecified Version)" → "Apple M2 Pro";
 * "ANGLE (NVIDIA, NVIDIA GeForce RTX 3080 Direct3D11 vs_5_0 ps_5_0, D3D11)" → "NVIDIA GeForce RTX 3080";
 * a trailing device id or driver details in brackets are dropped too.
 * Anything else is returned as it is.
 */
function gpuName(renderer: string): string {
    const angle = /^ANGLE \([^,]+, (.+?)(?:, [^,]+)?\)$/.exec(renderer);
    if (!angle) return renderer;

    return angle[1]
        .replace(/^ANGLE .*?Renderer: /, '')
        .replace(/ (Direct3D|OpenGL|Vulkan).*$/, '')
        .replace(/ \(.*\)$/, '')
        .trim();
}

/**
 * What the browser will say about the machine. It can't change while the page runs, so it's read
 * once. Browsers keep this coarse on purpose: no CPU model, and RAM (Chromium only) is rounded to a
 * power of two and capped, at a limit that depends on the browser version.
 */
function deviceInfo(renderer: WebGLRenderer): [string, string][] {
    const gl = renderer.getContext();
    const debug = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = String(gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER));

    // navigator.deviceMemory as the browser reports it: GB, rounded to a power of two and capped
    // (Chromium); undefined where it isn't implemented (Safari, Firefox).
    const ram = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;

    // Shown as the browser reports it. Chromium names the OS (userAgentData: "macOS"); elsewhere
    // navigator.platform is all there is, a value frozen for old sites: every Mac is "MacIntel",
    // Apple Silicon included.
    const platform = (navigator as Navigator & { userAgentData?: UserAgentData }).userAgentData?.platform || navigator.platform;

    return [
        ['cpu', `${navigator.hardwareConcurrency} logical cores`],
        ['gpu', gpuName(gpu)],
        ['ram', String(ram)],
        ['os', platform || 'n/a'],
    ];
}

/**
 * A performance readout for a three.js renderer. Folded, one line: fps, frame time, draw calls,
 * triangles. Frame times are measured between `frame()` calls, uncapped (the core Clock caps its
 * delta at 100 ms, which would hide the slow frames this is for). Unfolded: the worst frame, time
 * spent in update and render, everything in renderer.info, canvas size, the JS heap (Chrome), the
 * device (CPU cores, GPU, RAM, OS) and whatever the demo passes in. Click it to fold or unfold; it
 * remembers which.
 *
 * Call `frame()` once per frame, after rendering (renderer.info is reset at each render).
 */
export function createPerfOverlay(renderer: WebGLRenderer, parent: HTMLElement = document.body) {
    const open = new Signal(localStorage.getItem(PERF_OPEN_KEY) === '1');
    open.subscribe((value: boolean) => localStorage.setItem(PERF_OPEN_KEY, value ? '1' : '0'));

    const device = deviceInfo(renderer);

    const summary = new Signal('');
    const details = new Signal('');

    let windowStart = performance.now();
    let lastFrame = windowStart;
    let frames = 0;
    let frameTimeSum = 0;
    let frameTimeMax = 0;
    let cpuTimeSum = 0;

    const element = (
        <div
            title="click to fold or unfold"
            onClick={() => open.set(!open.get())}
            style={{
                position: 'absolute',
                right: '4px',
                bottom: '4px',
                padding: `2px ${SPACING_SM}`,
                color: COLOR_FG,
                background: COLOR_BG,
                opacity: '0.85',
                borderRadius: RADIUS_SM,
                fontFamily: FONT_MONO,
                fontSize: FONT_SIZE_SM,
                whiteSpace: 'pre',
                cursor: 'pointer',
                userSelect: 'none',
            }}
        >
            <div>{computed(() => `${open.get() ? '▾' : '▸'} ${summary.get()}`)}</div>
            <div style={{ display: visibleWhen(open), color: COLOR_FG_MUTED, marginTop: '2px' }}>{details}</div>
        </div>
    ) as HTMLElement;

    parent.appendChild(element);

    /** @param cpuTime ms spent on this frame's update and render */
    const frame = (cpuTime: number, extra?: StatValues | void) => {
        const now = performance.now();
        const frameTime = now - lastFrame;
        lastFrame = now;

        frames++;
        frameTimeSum += frameTime;
        frameTimeMax = Math.max(frameTimeMax, frameTime);
        cpuTimeSum += cpuTime;

        if (now - windowStart < PERF_REFRESH_MS) return;

        const { render, memory, programs } = renderer.info;
        const avgFrame = frameTimeSum / frames;
        const fps = Math.round((frames * 1000) / (now - windowStart));

        summary.set(`${fps} fps · ${ms(avgFrame)} ms · ${compact(render.calls)} calls · ${compact(render.triangles)} tris`);

        if (open.get()) {
            const heap = (performance as Performance & { memory?: MemoryInfo }).memory;
            const pixelRatio = renderer.getPixelRatio();

            const rows: [string, string | number | boolean | null | undefined][] = [
                ['frame', `${ms(avgFrame)} ms avg, ${ms(frameTimeMax)} max`],
                ['work', `${ms(cpuTimeSum / frames)} ms (update + render)`],
                ['calls', render.calls],
                ['triangles', compact(render.triangles)],
                ['points', compact(render.points)],
                ['lines', compact(render.lines)],
                ['geometries', memory.geometries],
                ['textures', memory.textures],
                ['programs', programs?.length ?? 0],
                ['canvas', `${renderer.domElement.width} x ${renderer.domElement.height} @${pixelRatio}x`],
            ];

            if (heap) rows.push(['heap', `${(heap.usedJSHeapSize / 1048576).toFixed(0)} / ${(heap.jsHeapSizeLimit / 1048576).toFixed(0)} MB`]);
            rows.push(['', ''], ...device);
            if (extra) rows.push(['', ''], ...Object.entries(extra));

            const width = Math.max(...rows.map(([key]) => key.length));
            details.set(rows.map(([key, value]) => `${key.padEnd(width)}  ${value}`).join('\n'));
        }

        windowStart = now;
        frames = 0;
        frameTimeSum = 0;
        frameTimeMax = 0;
        cpuTimeSum = 0;
    };

    return { element, open, frame };
}
