import VertShader from './vertex.glsl?raw';
import FragShader from './fragment.glsl?raw';
import { clamp, Clock, CreateProgramInfo, CreateWebGlContext, Input, ResizeWebGlContext, SetUniforms } from '@n3rdw1z4rd/core';
import { createStats } from '../common/stats';

const gl = CreateWebGlContext();
document.body.appendChild(gl.canvas as HTMLCanvasElement);
ResizeWebGlContext(gl);

gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.enable(gl.BLEND);
gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

const programInfo = CreateProgramInfo(gl, VertShader, FragShader);

gl.useProgram(programInfo.program);

const quadVertices = new Float32Array([
    -1, -1, 1, -1, -1, 1,
    -1, 1, 1, -1, 1, 1
]);

const vao = gl.createVertexArray();
gl.bindVertexArray(vao);

const buffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
gl.bufferData(gl.ARRAY_BUFFER, quadVertices, gl.STATIC_DRAW);

const positionLocation = programInfo.attributes['position'].location;
gl.enableVertexAttribArray(positionLocation);
gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

const clock = new Clock();
const stats = createStats();

const cameraPosition: [number, number, number] = [0.0, 0.0, 1.0];
const lightDirection: [number, number, number] = [0.0, 1.0, 0.0];

const input = Input.instance;
input.target = gl.canvas as HTMLCanvasElement;

input.on('mouse_wheel', (ev: WheelEvent) => {
    cameraPosition[2] = clamp(cameraPosition[2] + ev.deltaY * clock.deltaTime, 1.0, 10.0);
});

clock.start((_deltaTime: number, elapsedTime: number) => {
    ResizeWebGlContext(gl);

    gl.clear(gl.COLOR_BUFFER_BIT);

    SetUniforms(gl, programInfo, {
        resolution: [gl.canvas.width, gl.canvas.height],
        cameraPosition,
        lightDirection,
        mousePosition: [input.pointerPosition.x, input.pointerPosition.y, 0],
        time: elapsedTime,
    });

    gl.drawArrays(gl.TRIANGLES, 0, 6);
    stats.update({ fps: clock.fps });
});
