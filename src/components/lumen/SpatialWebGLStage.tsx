'use client';

import React, { useEffect, useRef, useState } from 'react';
import { SCENE_PATHS } from '@/lib/format';

const VERTEX_SHADER = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 v_uv;

  uniform sampler2D u_texA;
  uniform sampler2D u_depthA;
  uniform sampler2D u_texB;
  uniform sampler2D u_depthB;

  uniform float u_mix;
  uniform float u_localZoom;
  uniform vec2 u_mouse;
  uniform vec2 u_resolution;
  uniform vec2 u_imgSize;
  uniform float u_time;

  vec2 coverUV(vec2 uv, vec2 canvasRes, vec2 mediaRes) {
    float canvasAspect = canvasRes.x / max(canvasRes.y, 1.0);
    float mediaAspect = mediaRes.x / max(mediaRes.y, 1.0);
    vec2 scale = vec2(1.0);
    if (canvasAspect > mediaAspect) {
      scale.y = mediaAspect / canvasAspect;
    } else {
      scale.x = canvasAspect / mediaAspect;
    }
    vec2 focus = canvasAspect < 0.9 ? vec2(0.58, 0.5) : vec2(0.52, 0.5);
    return (uv - focus) * scale + focus;
  }

  float quintic(float t) {
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  }

  void main() {
    vec2 baseUV = coverUV(v_uv, u_resolution, u_imgSize);
    vec2 center = vec2(0.54, 0.48);

    float m = quintic(clamp(u_mix, 0.0, 1.0));

    float dA = texture2D(u_depthA, clamp(baseUV, 0.002, 0.998)).r;
    float dB = texture2D(u_depthB, clamp(baseUV, 0.002, 0.998)).r;

    float zoomA = 1.0 + u_localZoom * (0.08 + dA * 0.11) + m * (0.14 + dA * 0.16);
    float zoomB = (0.88 - (1.0 - m) * (0.09 + dB * 0.08)) + m * 0.12;

    vec2 parallaxA = u_mouse * (0.012 + dA * 0.018);
    vec2 parallaxB = u_mouse * (0.010 + dB * 0.016);

    vec2 uvA = (baseUV - center) / zoomA + center + parallaxA;
    vec2 uvB = (baseUV - center) / max(zoomB, 0.72) + center + parallaxB;

    vec4 colA = texture2D(u_texA, clamp(uvA, 0.002, 0.998));
    vec4 colB = texture2D(u_texB, clamp(uvB, 0.002, 0.998));

    float distFromPortal = length((baseUV - center) * vec2(1.15, 1.0));
    float portalWave = clamp((m * 1.45) - distFromPortal * 0.38, 0.0, 1.0);
    float edgeGuard = smoothstep(0.0, 0.14, m) * (1.0 - smoothstep(0.86, 1.0, m));
    float finalMix = mix(m, portalWave, 0.35 * edgeGuard);

    vec3 color = mix(colA.rgb, colB.rgb, finalMix);

    float warmPulse = 0.97 + 0.03 * sin(u_time * 1.15);
    float highlightMask = smoothstep(0.58, 0.95, dot(color, vec3(0.38, 0.35, 0.27)));
    color += vec3(0.11, 0.055, 0.018) * highlightMask * warmPulse * 0.35;

    vec2 pUV = v_uv * vec2(u_resolution.x / u_resolution.y, 1.0);
    float dust = 0.0;
    for (int i = 0; i < 3; i++) {
      float fi = float(i) + 1.0;
      vec2 grid = pUV * (9.0 + fi * 5.0) + vec2(u_time * 0.025 * fi, -u_time * 0.018 * fi + u_localZoom * 0.4);
      vec2 id = floor(grid);
      vec2 f = fract(grid) - 0.5;
      float rnd = fract(sin(dot(id, vec2(127.1 * fi, 311.7))) * 43758.5453);
      if (rnd > 0.86) {
        vec2 offset = vec2(fract(rnd * 13.7) - 0.5, fract(rnd * 29.3) - 0.5) * 0.55;
        float d = length(f - offset);
        dust += smoothstep(0.045, 0.005, d) * (rnd - 0.86) * 4.2;
      }
    }
    color += vec3(0.92, 0.72, 0.46) * dust * 0.28;

    float grain = fract(sin(dot(v_uv * (u_time * 0.07 + 1.0), vec2(12.9898, 78.233))) * 43758.5453);
    color += (grain - 0.5) * 0.016;

    gl_FragColor = vec4(color, 1.0);
  }
`;

function createDepthCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const w = 256;
  const h = 144;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  for (let y = 0; y < h; y++) {
    const ny = y / h - 0.48;
    for (let x = 0; x < w; x++) {
      const nx = x / w - 0.54;
      const i = (y * w + x) * 4;
      const lum = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255;
      const radialNear = Math.min(1, Math.sqrt(nx * nx * 1.45 + ny * ny * 1.25) * 1.55);
      const depth = Math.max(0.08, Math.min(1.0, radialNear * 0.72 + (1.0 - lum) * 0.28));
      const val = Math.round(depth * 255);
      d[i] = val;
      d[i + 1] = val;
      d[i + 2] = val;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return c;
}

interface SpatialWebGLStageProps {
  progressRef: React.MutableRefObject<number>;
}

/**
 * RF-P1 / Mitigación RI4: Motor WebGL GLSL 2.5D con respaldo automático GPU/CSS
 * cuando WebGL no está disponible o el usuario tiene prefers-reduced-motion.
 */
export function SpatialWebGLStage({ progressRef }: SpatialWebGLStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fallbackRefs = useRef<Array<HTMLImageElement | null>>([]);
  const [useFallback, setUseFallback] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let disposed = false;
    let mouseX = 0;
    let mouseY = 0;
    let curMouseX = 0;
    let curMouseY = 0;

    const onMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    const isMobileOrLowPower =
      typeof window !== 'undefined' &&
      (window.innerWidth < 768 ||
        (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
        (navigator as Navigator & { connection?: { saveData?: boolean } })
          .connection?.saveData === true);

    const startFallbackLoop = () => {
      setUseFallback(true);
      let lastScaled = -1;
      const renderFb = () => {
        if (disposed) return;
        if (!document.hidden && window.scrollY < window.innerHeight * 3.6) {
          const n = SCENE_PATHS.length - 1;
          const scaled = progressRef.current * n;
          if (Math.abs(scaled - lastScaled) > 0.002) {
            lastScaled = scaled;
            for (let i = 0; i <= n; i++) {
              const el = fallbackRefs.current[i];
              if (!el) continue;
              const dist = Math.abs(scaled - i);
              const op = Math.max(0, 1 - dist * 1.1);
              el.style.opacity = op.toFixed(3);
              if (!prefersReduced && !isMobileOrLowPower) {
                const sc = 1.02 + (1 - Math.min(1, dist)) * 0.06;
                el.style.transform = `scale(${sc.toFixed(3)})`;
              }
            }
          }
        }
        rafId = requestAnimationFrame(renderFb);
      };
      rafId = requestAnimationFrame(renderFb);
    };

    if (prefersReduced || isMobileOrLowPower || !canvas) {
      startFallbackLoop();
      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        window.removeEventListener('mousemove', onMouseMove);
      };
    }

    const images: HTMLImageElement[] = [];
    let loaded = 0;
    let failed = false;

    const setupWebGL = (imgs: HTMLImageElement[]) => {
      if (disposed) return;
      const gl = canvas.getContext('webgl', {
        alpha: false,
        antialias: true,
        powerPreference: 'high-performance',
      });
      if (!gl) {
        startFallbackLoop();
        return;
      }

      const compileShader = (type: number, source: string) => {
        const s = gl.createShader(type);
        if (!s) return null;
        gl.shaderSource(s, source);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
          gl.deleteShader(s);
          return null;
        }
        return s;
      };

      const createTex = (source: TexImageSource) => {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        return tex;
      };

      try {
        const vs = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
        const fs = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
        if (!vs || !fs) {
          startFallbackLoop();
          return;
        }

        const prog = gl.createProgram();
        if (!prog) {
          startFallbackLoop();
          return;
        }
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          startFallbackLoop();
          return;
        }
        gl.useProgram(prog);

        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
          gl.STATIC_DRAW
        );
        const aPos = gl.getAttribLocation(prog, 'a_pos');
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

        const colorTextures = imgs.map((im) => createTex(im));
        const depthTextures = imgs.map((im) => createTex(createDepthCanvas(im)));

        const uTexA = gl.getUniformLocation(prog, 'u_texA');
        const uDepthA = gl.getUniformLocation(prog, 'u_depthA');
        const uTexB = gl.getUniformLocation(prog, 'u_texB');
        const uDepthB = gl.getUniformLocation(prog, 'u_depthB');
        const uMix = gl.getUniformLocation(prog, 'u_mix');
        const uLocalZoom = gl.getUniformLocation(prog, 'u_localZoom');
        const uMouse = gl.getUniformLocation(prog, 'u_mouse');
        const uRes = gl.getUniformLocation(prog, 'u_resolution');
        const uImgSize = gl.getUniformLocation(prog, 'u_imgSize');
        const uTime = gl.getUniformLocation(prog, 'u_time');

        const resize = () => {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const w = Math.floor(canvas.clientWidth * dpr);
          const h = Math.floor(canvas.clientHeight * dpr);
          if (w > 0 && h > 0 && (canvas.width !== w || canvas.height !== h)) {
            canvas.width = w;
            canvas.height = h;
            gl.viewport(0, 0, w, h);
          }
        };
        resize();

        const startTime = performance.now();

        const draw = () => {
          if (disposed) return;
          // Pausar GPU cuando la pestaña está oculta o ya se scrolleó fuera del escenario
          if (document.hidden || window.scrollY > window.innerHeight * 3.6) {
            rafId = requestAnimationFrame(draw);
            return;
          }
          resize();
          curMouseX += (mouseX - curMouseX) * 0.06;
          curMouseY += (mouseY - curMouseY) * 0.06;

          const totalSegs = colorTextures.length - 1;
          const scaled = Math.max(0, Math.min(totalSegs, progressRef.current * totalSegs));
          const idxA = Math.min(totalSegs - 1, Math.floor(scaled));
          const idxB = Math.min(totalSegs, idxA + 1);
          const localT = scaled - idxA;

          const walkPhase = Math.min(1, localT / 0.68);
          const transitionMix = localT <= 0.58 ? 0 : Math.min(1, (localT - 0.58) / 0.38);

          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, colorTextures[idxA]);
          gl.uniform1i(uTexA, 0);

          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, depthTextures[idxA]);
          gl.uniform1i(uDepthA, 1);

          gl.activeTexture(gl.TEXTURE2);
          gl.bindTexture(gl.TEXTURE_2D, colorTextures[idxB]);
          gl.uniform1i(uTexB, 2);

          gl.activeTexture(gl.TEXTURE3);
          gl.bindTexture(gl.TEXTURE_2D, depthTextures[idxB]);
          gl.uniform1i(uDepthB, 3);

          gl.uniform1f(uMix, transitionMix);
          gl.uniform1f(uLocalZoom, walkPhase);
          gl.uniform2f(uMouse, curMouseX, curMouseY);
          gl.uniform2f(uRes, canvas.width, canvas.height);
          gl.uniform2f(
            uImgSize,
            imgs[0].naturalWidth || 1600,
            imgs[0].naturalHeight || 900
          );
          gl.uniform1f(uTime, (performance.now() - startTime) * 0.001);

          gl.drawArrays(gl.TRIANGLES, 0, 6);
          rafId = requestAnimationFrame(draw);
        };
        rafId = requestAnimationFrame(draw);
      } catch {
        startFallbackLoop();
      }
    };

    SCENE_PATHS.forEach((src, idx) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        images[idx] = img;
        loaded++;
        if (loaded === SCENE_PATHS.length && !failed) {
          setupWebGL(images);
        }
      };
      img.onerror = () => {
        failed = true;
        loaded++;
        if (loaded === SCENE_PATHS.length) {
          startFallbackLoop();
        }
      };
      img.src = src;
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, [progressRef]);

  return (
    <>
      {!useFallback && <canvas ref={canvasRef} id="spatial-webgl-canvas" />}
      <div id="spatial-fallback-layers" className={useFallback ? 'block' : 'hidden'}>
        {SCENE_PATHS.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={src}
            ref={(el) => {
              fallbackRefs.current[i] = el;
            }}
            src={src}
            alt=""
            loading={i === 0 ? 'eager' : 'lazy'}
            decoding="async"
            className="fallback-scene-layer"
            style={{ opacity: i === 0 ? 1 : 0 }}
          />
        ))}
      </div>
    </>
  );
}
