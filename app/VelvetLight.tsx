"use client";

import { useEffect, useRef } from "react";
import styles from "./VelvetLight.module.css";

const vertexSource = `
  attribute vec2 aPosition;
  varying vec2 uv;

  void main() {
    uv = aPosition * 0.5 + 0.5;
    gl_Position = vec4(aPosition, 0., 1.);
  }
`;

const fragmentSource = `
  precision highp float;
  varying vec2 uv;
  uniform sampler2D noiseField;
  uniform vec2 resolution;
  uniform vec2 pointer;
  uniform float pointerStrength;
  uniform float time;

  float noise(vec2 p) {
    return texture2D(noiseField, p / 128.).r;
  }

  float pool(vec2 offset, vec2 spread) {
    vec2 p = offset / spread;
    return exp(-dot(p, p));
  }

  float air(vec2 p, vec2 cursor, float aspect) {
    vec2 grid = vec2(8. * aspect, 8.);
    vec2 id = floor(p * grid);
    vec4 seed = texture2D(noiseField, (id * 13. + .5) / 128.);
    vec2 drift = vec2(sin(time * .15 + seed.r * 27.),
                      sin(time * .10 + seed.b * 37.));
    vec2 local = fract(p * grid) - (.25 + .5 * seed.rg + .105 * drift);
    float d = dot(local, local);
    float lit = .19 + pointerStrength * pool((p - cursor) * vec2(aspect, 1.), vec2(.22));
    float gleam = .4 + .6 * pow(.5 + .5 * sin(time * .37 + seed.b * 81.), 3.);
    return step(.76, seed.a) * gleam * lit *
      (exp(-d * 14200.) + .12 * exp(-d * 470.));
  }

  void main() {
    float aspect = resolution.x / resolution.y;
    vec2 fabric = (uv - .5) * vec2(aspect, 1.);
    vec2 d = vec2(.79 * fabric.x + .61 * fabric.y, -.61 * fabric.x + .79 * fabric.y);
    vec2 slide = time * vec2(.043, -.022);
    float broad = noise(d * 3.1 + vec2(17.2, 8.9));
    float low = noise(d * vec2(3., 5.3) + .82 * broad + vec2(5.2, 16.));
    float nap = noise(d * vec2(28., 91.) + vec2(low, broad));
    float fibers = noise(d * vec2(139., 509.));
    float grain = texture2D(noiseField, gl_FragCoord.xy / 128.).b;

    // Shallow irregular ridges give velvet its change of lustre across the pile.
    float lay = 1. - smoothstep(.0, .69, abs(2. * low - .94));
    float folds = lay * (.47 + .53 * broad);
    float brush = noise(d * vec2(3.8, 10.2) + vec2(34.1, 3.6) + slide);

    vec2 warp = vec2(broad - .5, brush - .5) * vec2(.17, .13);
    float left = pool(uv - vec2(.035, 1.02) + warp, vec2(.34, .50));
    float right = pool(uv - vec2(1.06, .30) + warp, vec2(.32, .54));
    float lower = pool(uv - vec2(.15, -.12) + warp, vec2(.45, .28));
    float edge = min(1.3, left + .89 * right + .42 * lower);
    float caustic = smoothstep(.32, .91, brush + .17 * (broad - .5));
    float flutter = .93 + .05 * sin(time * .88) + .02 * sin(time * 1.57 + .8);
    float light = edge * (.36 + .44 * folds + .48 * caustic) * flutter;
    float middle = pool(uv - vec2(.49, .54), vec2(.39, .49));

    // Base velvet, from #14070a to #260b12 in sRGB.
    const vec3 shadowVelvet = vec3(20., 7., 10.) / 255.;
    const vec3 litVelvet = vec3(38., 11., 18.) / 255.;
    vec3 cloth = mix(shadowVelvet, litVelvet,
                     .21 + .41 * broad + .18 * folds);
    cloth *= 1. - .15 * middle;
    cloth += vec3(.26, .134, .070) * light;
    cloth += vec3(.13, .083, .034) * edge * caustic * folds;
    cloth += vec3(.68, .38, .41) * ((nap - .5) * .031 + (fibers - .5) * .021);
    cloth += (grain - .5) * .021;

    vec2 mouseOffset = (uv - pointer) * vec2(aspect, 1.);
    float touch = pointerStrength * pool(mouseOffset, vec2(.205, .17));
    cloth += vec3(.052, .022, .019) * touch * (.40 + .60 * caustic);
    cloth += vec3(.75, .43, .19) * air(uv, pointer, aspect);
    gl_FragColor = vec4(cloth, 1.);
  }
`;

function buildProgram(gl: WebGLRenderingContext) {
  const program = gl.createProgram();
  if (!program) return null;
  const shaders: WebGLShader[] = [];
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, vertexSource],
    [gl.FRAGMENT_SHADER, fragmentSource],
  ] as const) {
    const shader = gl.createShader(kind);
    if (!shader) break;
    shaders.push(shader);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) break;
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  for (const shader of shaders) gl.deleteShader(shader);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
  return null;
}

function makeNoise(gl: WebGLRenderingContext) {
  // A seeded tile supplies independent, smoothly sampled noise and subpixel dither.
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  let seed = 915781;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = seed >>> 24;
  }
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    size,
    size,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    data,
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  return texture;
}

export default function VelvetLight() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    });
    if (!gl) return;
    const rendererInfo = gl.getExtension("WEBGL_debug_renderer_info");
    const software =
      rendererInfo &&
      /swiftshader|llvmpipe|software/i.test(
        String(gl.getParameter(rendererInfo.UNMASKED_RENDERER_WEBGL)),
      );
    const frameInterval = software ? 1000 / 24 : 1000 / 60;
    let program: WebGLProgram | null = null;
    let geometry: WebGLBuffer | null = null;
    let noise: WebGLTexture | null = null;
    let uniforms: Record<string, WebGLUniformLocation | null> = {};
    let frame = 0;
    let previous = 0;
    let elapsed = 0;
    let lost = false;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const cursor = {
      x: 0.5,
      y: 0.5,
      targetX: 0.5,
      targetY: 0.5,
      strength: 0,
      targetStrength: 0,
    };

    function setup() {
      if (!gl) return false;
      program = buildProgram(gl);
      if (!program) return false;
      geometry = gl.createBuffer();
      noise = makeNoise(gl);
      if (!geometry || !noise) return false;
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, geometry);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 3, -1, -1, 3]),
        gl.STATIC_DRAW,
      );
      const attr = gl.getAttribLocation(program, "aPosition");
      gl.enableVertexAttribArray(attr);
      gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);
      uniforms = Object.fromEntries(
        ["noiseField", "resolution", "pointer", "pointerStrength", "time"].map(
          (name) => [name, gl.getUniformLocation(program!, name)],
        ),
      );
      gl.uniform1i(uniforms.noiseField, 0);
      return true;
    }

    function draw(now: number) {
      frame = 0;
      if (!gl || !canvas || !program || lost || document.hidden) return;
      const delta = previous ? Math.min((now - previous) / 1000, 0.12) : 0;
      if (!motion.matches && previous && now - previous < frameInterval - 1) {
        frame = requestAnimationFrame(draw);
        return;
      }
      previous = now;
      elapsed += motion.matches ? 0 : delta;
      const step = 1 - Math.exp(-delta * 5);
      cursor.x += (cursor.targetX - cursor.x) * step;
      cursor.y += (cursor.targetY - cursor.y) * step;
      cursor.strength += (cursor.targetStrength - cursor.strength) * step;
      gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
      gl.uniform2f(uniforms.pointer, cursor.x, cursor.y);
      gl.uniform1f(
        uniforms.pointerStrength,
        motion.matches ? 0 : cursor.strength,
      );
      gl.uniform1f(uniforms.time, elapsed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.dataset.painted = "true";
      if (!motion.matches) frame = requestAnimationFrame(draw);
    }

    function refresh() {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
      if (!lost && !document.hidden) frame = requestAnimationFrame(draw);
    }
    function resize() {
      if (!canvas || !gl) return;
      const { width, height } = canvas.getBoundingClientRect();
      // Fine grain survives a modest backing store. Limit fill rate on large displays.
      const scale = Math.min(
        devicePixelRatio || 1,
        1.35,
        Math.sqrt(1000000 / Math.max(1, width * height)),
      );
      const w = Math.max(1, Math.round(width * scale));
      const h = Math.max(1, Math.round(height * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      refresh();
    }
    function follow(e: PointerEvent) {
      if (motion.matches) return;
      cursor.targetX = e.clientX / Math.max(1, window.innerWidth);
      cursor.targetY = 1 - e.clientY / Math.max(1, window.innerHeight);
      cursor.targetStrength = 1;
    }
    function release() {
      cursor.targetStrength = 0;
    }
    function stop(e: Event) {
      e.preventDefault();
      lost = true;
      if (canvas) delete canvas.dataset.painted;
      cancelAnimationFrame(frame);
    }
    function restore() {
      lost = !setup();
      if (!lost) resize();
    }

    if (!setup()) return;
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    motion.addEventListener("change", refresh);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("pointermove", follow, { passive: true });
    window.addEventListener("pointerdown", follow, { passive: true });
    window.addEventListener("pointerup", release, { passive: true });
    document.documentElement.addEventListener("pointerleave", release);
    window.addEventListener("blur", release);
    canvas.addEventListener("webglcontextlost", stop);
    canvas.addEventListener("webglcontextrestored", restore);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      motion.removeEventListener("change", refresh);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("pointermove", follow);
      window.removeEventListener("pointerdown", follow);
      window.removeEventListener("pointerup", release);
      document.documentElement.removeEventListener("pointerleave", release);
      window.removeEventListener("blur", release);
      canvas.removeEventListener("webglcontextlost", stop);
      canvas.removeEventListener("webglcontextrestored", restore);
      gl.deleteBuffer(geometry);
      gl.deleteTexture(noise);
      gl.deleteProgram(program);
      delete canvas.dataset.painted;
    };
  }, []);

  return (
    <div className={styles.velvet} aria-hidden="true">
      <canvas ref={ref} className={styles.canvas} />
    </div>
  );
}
