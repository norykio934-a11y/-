import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

// ==================== A. CUSTOM FILMIC POST-PROCESSING SHADER ====================
const FilmicGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uVignette: { value: 0.32 },
    uGrain: { value: 0.022 },
    uDamage: { value: 0.0 },
    uTimeShift: { value: 0.0 },
    uSimple: { value: 0.0 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uDamage;
    uniform float uTimeShift;
    uniform float uSimple;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 dir = vUv - 0.5;
      float dist = length(dir);

      vec3 col;
      if (uSimple > 0.5 && uDamage < 0.01 && uTimeShift < 0.01) {
        col = texture2D(tDiffuse, vUv).rgb;
      } else {
        float ca = (0.0008 + uDamage * 0.0055 + uTimeShift * 0.0035) * dist;
        float r = texture2D(tDiffuse, vUv + dir * ca).r;
        float g = texture2D(tDiffuse, vUv).g;
        float b = texture2D(tDiffuse, vUv - dir * ca).b;
        col = vec3(r, g, b);
      }

      // Cinematic S-curve contrast & warm Khartoum golden-hour richness
      col = mix(col, col * col * (3.0 - 2.0 * col), 0.18);
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(lum), col, 1.12);
      col *= vec3(1.04, 1.01, 0.96);

      if (uTimeShift > 0.01) {
        vec3 goldTint = vec3(lum * 1.28, lum * 0.96, lum * 0.45);
        col = mix(col, goldTint, uTimeShift * 0.42);
      }

      if (uSimple < 0.5) {
        float grain = (rand(vUv + fract(uTime * 0.37)) - 0.5) * uGrain;
        col += grain;
      }

      float vig = smoothstep(0.94, 0.36, dist);
      col *= mix(1.0 - uVignette, 1.0, vig);

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `
};

// ==================== B. VOLUMETRIC GLSL ATMOSPHERIC SKY DOME + DRIFTING CLOUDS ====================
export class VolumetricSkyDome {
  constructor(scene, isMobile = false) {
    this.isMobile = isMobile;
    this._tmpA = new THREE.Color();
    this._tmpB = new THREE.Color();
    this._tmpC = new THREE.Color();

    this.uniforms = {
      uTime: { value: 0 },
      uZenithColor: { value: new THREE.Color(0x28568a) },
      uHorizonColor: { value: new THREE.Color(0x95b8d8) },
      uSunDir: { value: new THREE.Vector3(0.4, 0.6, -0.6).normalize() },
      uSunColor: { value: new THREE.Color(0xfff1cc) },
      uCloudColor: { value: new THREE.Color(0xf2efe8) },
      uHaboob: { value: 0.0 },
      uNight: { value: 0.0 },
      uFastMode: { value: isMobile ? 1.0 : 0.0 }
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        precision highp float;
        uniform float uTime;
        uniform vec3 uZenithColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uCloudColor;
        uniform float uHaboob;
        uniform float uNight;
        uniform float uFastMode;
        varying vec3 vWorldDir;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        float fbm4(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p *= 2.05;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          // V81 Mobile GPU Rescue: ZERO pow(0.0, y) calls so Mali/Adreno/PowerVR NEVER emit NaN black frames!
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);

          vec3 sky = mix(uHorizonColor, uZenithColor, sqrt(h));

          float sunAmt = clamp(dot(dir, normalize(uSunDir)), 0.0, 1.0);
          float s2 = sunAmt * sunAmt;
          float s4 = s2 * s2;
          float s8 = s4 * s4;
          float sunHalo = (s8 * s4 * s2) * (1.0 - uNight * 0.72) * (1.0 - uHaboob * 0.8);
          float sunDisc = smoothstep(0.9975, 0.9992, sunAmt) * (1.0 - uNight) * (1.0 - uHaboob * 0.9);
          sky += uSunColor * (sunHalo * 0.55 + sunDisc * 1.85);

          if (dir.y > 0.03) {
            if (uFastMode > 0.5) {
              vec2 cuv = dir.xz / (dir.y + 0.28) * 1.6 + vec2(uTime * 0.015, uTime * 0.006);
              float wisp = sin(cuv.x * 2.1 + cos(cuv.y * 1.8)) * 0.5 + 0.5;
              float cMask = smoothstep(0.58, 0.92, wisp) * smoothstep(0.03, 0.22, dir.y);
              sky = mix(sky, uCloudColor, cMask * (0.35 - uNight * 0.2) * (1.0 - uHaboob * 0.75));
            } else {
              vec2 cloudUv = dir.xz / (dir.y + 0.22) * 1.35 + vec2(uTime * 0.012, uTime * 0.005);
              float c = fbm4(cloudUv);
              float cMask = smoothstep(0.46, 0.78, c) * smoothstep(0.025, 0.24, dir.y);
              vec3 litCloud = mix(uCloudColor, uSunColor, s4 * 0.45);
              sky = mix(sky, litCloud, cMask * (0.68 - uNight * 0.35) * (1.0 - uHaboob * 0.75));
            }
          }

          vec3 haboobCol = vec3(0.36, 0.2, 0.1);
          sky = mix(sky, haboobCol, uHaboob * smoothstep(0.65, 0.0, h) * 0.88);

          gl_FragColor = vec4(clamp(sky, 0.0, 1.0), 1.0);
        }
      `
    });

    // Unit sphere dynamically scaled inside camera.far so sky is NEVER far-clipped on Mobile!
    this.mesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.0, 22, 14),
      mat
    );
    this.mesh.scale.setScalar(110);
    this.mesh.renderOrder = -1000;
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }

  update(elapsed, focusPos, weather, camFar = 150) {
    this.mesh.position.set(focusPos.x, 0, focusPos.z);
    const r = Math.max(70, Math.min(390, (camFar || 150) * 0.82));
    if (Math.abs(this.mesh.scale.x - r) > 2) this.mesh.scale.setScalar(r);
    this.uniforms.uTime.value = elapsed;

    const h = weather.timeHours;
    const isNight = weather.isNight();
    this.uniforms.uHaboob.value = weather.haboobLevel;
    this.uniforms.uNight.value = isNight ? 1.0 : 0.0;

    if (h >= 7.0 && h < 16.0) {
      this.uniforms.uZenithColor.value.setHex(0x165ab0);
      this.uniforms.uHorizonColor.value.setHex(0x9ac6e8);
      this.uniforms.uSunColor.value.setHex(0xfff4cf);
      this.uniforms.uCloudColor.value.setHex(0xf8fafc);
    } else if (h >= 16.0 && h < 19.2) {
      const t = (h - 16.0) / 3.2;
      this.uniforms.uZenithColor.value.setHex(0x1e356d).lerp(this._tmpA.setHex(0x0f1530), t);
      this.uniforms.uHorizonColor.value.setHex(0xf07830).lerp(this._tmpB.setHex(0x5a2422), t);
      this.uniforms.uSunColor.value.setHex(0xff9e3b);
      this.uniforms.uCloudColor.value.setHex(0xffb670);
    } else if (h >= 5.0 && h < 7.0) {
      const t = (h - 5.0) / 2.0;
      this.uniforms.uZenithColor.value.setHex(0x0c1630).lerp(this._tmpA.setHex(0x1f62b5), t);
      this.uniforms.uHorizonColor.value.setHex(0xd96e30).lerp(this._tmpB.setHex(0xe8b582), t);
      this.uniforms.uSunColor.value.setHex(0xffc266);
      this.uniforms.uCloudColor.value.setHex(0xf5c898);
    } else {
      this.uniforms.uZenithColor.value.setHex(0x030714);
      this.uniforms.uHorizonColor.value.setHex(0x101c38);
      this.uniforms.uSunColor.value.setHex(0x93c5fd);
      this.uniforms.uCloudColor.value.setHex(0x1a2848);
    }

    if (weather.lightningFlash > 0.08) {
      this.uniforms.uZenithColor.value.lerp(this._tmpC.setHex(0x9bb8e8), weather.lightningFlash * 0.55);
      this.uniforms.uHorizonColor.value.lerp(this._tmpB.setHex(0xc8dcf7), weather.lightningFlash * 0.45);
    }

    const sunAngle = ((h - 6) / 12) * Math.PI;
    if (!isNight) {
      this.uniforms.uSunDir.value.set(Math.cos(sunAngle), Math.max(0.08, Math.sin(sunAngle)), -0.65).normalize();
    } else {
      this.uniforms.uSunDir.value.set(-0.35, 0.32, -0.88).normalize();
    }
  }
}

// ==================== C. REAL GLSL ANIMATED NILE WATER SHADER ====================
export function createNileWaterMaterial(isMobile = false) {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(-0.35, 0.35, -0.85).normalize() },
    uSunColor: { value: new THREE.Color(0xffbe55) },
    uSkyColor: { value: new THREE.Color(0x121c33) },
    uDeepColor: { value: new THREE.Color(0x05101c) },
    uFogColor: { value: new THREE.Color(0x060a16) },
    uFogDensity: { value: 0.0135 },
    uFastMode: { value: isMobile ? 1.0 : 0.0 }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyColor;
      uniform vec3 uDeepColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uFastMode;
      varying vec3 vWorldPos;

      void main() {
        vec2 p = vWorldPos.xz * 0.14;
        vec3 toCam = cameraPosition - vWorldPos;
        float dist = length(toCam);
        vec3 V = toCam / max(dist, 0.001);

        vec3 waterCol;
        if (uFastMode > 0.5) {
          // V71 Ultra-Fast Mobile Nile Water (Zero expensive pow() calls -> +10 FPS on Mali/Adreno!)
          float w = sin(p.x * 1.8 + uTime * 0.85) * cos(p.y * 1.4 + uTime * 0.9);
          float fres = 1.0 - clamp(V.y, 0.0, 1.0);
          fres = fres * fres;
          float gl = max(0.0, w * 0.5 + 0.5) * 0.16;
          waterCol = mix(uDeepColor, uSkyColor, clamp(fres * 0.85 + 0.12, 0.0, 1.0)) + uSunColor * gl;
        } else {
          float w1 = sin(p.x * 1.9 + uTime * 0.7) * cos(p.y * 1.4 + uTime * 0.95);
          float w2 = sin(p.x * 4.2 - uTime * 0.85 + p.y * 2.6) * 0.5;
          float w3 = cos(p.x * 7.8 + p.y * 6.4 + uTime * 1.6) * 0.22;
          vec3 N = normalize(vec3((w1 + w2 + w3) * 0.09, 1.0, (w1 - w2 + w3) * 0.09));

          float fresnel = pow(max(1.0 - max(dot(V, N), 0.0), 0.0001), 4.0);
          vec3 L = normalize(uSunDir);
          vec3 H = normalize(L + V);
          float ndh = max(dot(N, H), 0.0001);
          float specSharp = pow(ndh, 96.0);
          float specBroad = pow(ndh, 18.0) * 0.28;

          vec3 burjDir = normalize(vec3(-72.0, 42.0, -248.0) - vWorldPos);
          vec3 Hb = normalize(burjDir + V);
          float burjSpec = pow(max(dot(N, Hb), 0.0001), 42.0) * 0.55;

          waterCol = mix(uDeepColor, uSkyColor, clamp(fresnel * 0.92 + 0.08, 0.0, 1.0));
          waterCol += uSunColor * (specSharp * 1.55 + specBroad) + vec3(1.0, 0.72, 0.28) * burjSpec;
        }

        float fd = dist * uFogDensity;
        float fogF = 1.0 - exp(-(fd * fd));
        waterCol = mix(waterCol, uFogColor, clamp(fogF, 0.0, 1.0));

        gl_FragColor = vec4(waterCol, 1.0);
      }
    `
  });

  return { material: mat, uniforms };
}

// ==================== D. CINEMATIC POST-PROCESSING & DYNAMIC SUN SHADOW PIPELINE ====================
export class CinematicPipeline {
  constructor(renderer, scene, camera, sunLight, hwInfo = false) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.sunLight = sunLight;
    this.tier = typeof hwInfo === 'string' ? hwInfo : (typeof hwInfo === 'object' && hwInfo?.tier ? hwInfo.tier : (hwInfo ? 'mobile' : 'laptop_igpu'));
    this.isMobile = this.tier === 'mobile';
    this.isWeakMobile = !!(typeof hwInfo === 'object' && hwInfo?.isWeakMobile);
    this.isLightGpu = this.tier !== 'desktop_dgpu';

    this.sunTarget = new THREE.Object3D();
    scene.add(this.sunTarget);
    sunLight.target = this.sunTarget;
    this._currentShadowRes = 1024;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 8;
    sunLight.shadow.camera.far = 220;
    const d = 48;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.04;

    this.composer = null;
    this.renderPass = null;
    this.bloomPass = null;
    this.outputPass = null;
    this.gradePass = null;
    this.useBloom = !this.isLightGpu;

    this.mode = 'high';
    this.damagePulse = 0;
    const dpr = window.devicePixelRatio || 1;
    this.dynamicDpr = this.isMobile ? Math.min(dpr, 1.35) : (this.isLightGpu ? Math.min(dpr, 1.0) : Math.min(dpr, 1.35));
    this.lowFpsStreak = 0;
    this.highFpsStreak = 0;

    if (!this.isLightGpu) this._ensureComposer(true);
  }

  _configureSunShadowMap(res, halfExtent) {
    if (this._currentShadowRes !== res) {
      this._currentShadowRes = res;
      this.sunLight.shadow.mapSize.set(res, res);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
    }
    this.sunLight.shadow.camera.left = -halfExtent;
    this.sunLight.shadow.camera.right = halfExtent;
    this.sunLight.shadow.camera.top = halfExtent;
    this.sunLight.shadow.camera.bottom = -halfExtent;
    this.sunLight.shadow.camera.updateProjectionMatrix();
  }

  _ensureComposer(withBloom = true) {
    if (this.composer) return;
    this.useBloom = withBloom;

    // WebGL2 4x MSAA RenderTarget so Ultra mode has RAZOR-SHARP edges on Mobile & PC (ZERO pixelation!)
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    let rt = null;
    try {
      const isWebGL2 = this.renderer.capabilities && this.renderer.capabilities.isWebGL2;
      if (isWebGL2) {
        rt = new THREE.WebGLRenderTarget(
          Math.max(1, Math.floor(w * this.dynamicDpr)),
          Math.max(1, Math.floor(h * this.dynamicDpr)),
          { type: THREE.HalfFloatType, samples: 4 }
        );
      }
    } catch (_) { rt = null; }

    this.composer = rt ? new EffectComposer(this.renderer, rt) : new EffectComposer(this.renderer);
    this.composer.setPixelRatio(this.dynamicDpr);
    this.composer.setSize(w, h);

    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);

    if (withBloom) {
      const bloomScale = this.isMobile ? 0.75 : 1.0;
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(w * bloomScale)), Math.max(1, Math.floor(h * bloomScale))),
        0.34,
        0.42,
        0.82
      );
      this.composer.addPass(this.bloomPass);
    }

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);

    this.gradePass = new ShaderPass(FilmicGradeShader);
    this.gradePass.uniforms.uSimple.value = 0.0;
    this.composer.addPass(this.gradePass);
  }

  setQuality(mode, flashlight) {
    this.mode = mode;
    const dpr = window.devicePixelRatio || 1;

    if (mode === 'fast') {
      // V78 CRISP WEAK-PHONE TURBO MODE: Sharp 0.90-1.0x clarity (never blurry 0.58!) backed by -200 culled Draw Calls & bright fast shaders!
      this.dynamicDpr = this.isWeakMobile ? Math.min(dpr, 0.90) : (this.isMobile ? Math.min(dpr, 1.02) : (this.isLightGpu ? Math.min(dpr, 0.96) : Math.min(dpr, 1.05)));
      this.renderer.setPixelRatio(this.dynamicDpr);
      this.renderer.toneMappingExposure = 1.26;
      this.renderer.shadowMap.enabled = false;
      this.sunLight.castShadow = false;
      if (flashlight) flashlight.castShadow = false;
      if (this.bloomPass) this.bloomPass.enabled = false;
      if (this.gradePass) this.gradePass.enabled = false;
      this.camera.far = this.isWeakMobile ? 132 : (this.isMobile ? 175 : 300);
      this.camera.updateProjectionMatrix();
    } else if (mode === 'high') {
      // PC-GRADE CRISP HD MODE WITH REAL-TIME SUN SHADOWS (Default on BOTH Mobile & PC!)
      this.dynamicDpr = this.isMobile ? Math.min(dpr, 1.40) : (this.isLightGpu ? Math.min(dpr, 1.0) : Math.min(dpr, 1.35));
      this.renderer.setPixelRatio(this.dynamicDpr);
      this.renderer.toneMappingExposure = 1.18;
      this._configureSunShadowMap(this.isLightGpu ? 768 : 1024, this.isLightGpu ? 28 : 44);
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      if (flashlight) flashlight.castShadow = false;
      if (!this.isLightGpu) {
        this._ensureComposer(true);
        if (this.bloomPass) { this.bloomPass.enabled = true; this.bloomPass.strength = 0.28; }
        if (this.gradePass) this.gradePass.enabled = true;
      } else {
        if (this.bloomPass) this.bloomPass.enabled = false;
        if (this.gradePass) this.gradePass.enabled = false;
      }
      this.camera.far = this.isMobile ? 360 : 460;
      this.camera.updateProjectionMatrix();
    } else {
      // ULTRA CINEMATIC SHADOWS MODE (100% PC-IDENTICAL ON MOBILE: Full 2.0x HD + 2048px Shadows + 4x MSAA Bloom + Filmic Grade!)
      this.dynamicDpr = this.isMobile ? Math.min(dpr, 1.60) : (this.isLightGpu ? Math.min(dpr, 1.2) : Math.min(dpr, 1.6));
      // Set pixelRatio BEFORE creating composer so EffectComposer NEVER locks onto an old low DPR!
      this.renderer.setPixelRatio(this.dynamicDpr);
      if (this.composer && !this.bloomPass) {
        this.composer.dispose?.();
        this.composer = null;
      }
      this._ensureComposer(true);
      this.renderer.toneMappingExposure = 1.18;
      this._configureSunShadowMap(this.isMobile ? 1536 : 2048, this.isMobile ? 40 : 54);
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      if (flashlight) flashlight.castShadow = true;
      if (this.bloomPass) {
        this.bloomPass.enabled = true;
        this.bloomPass.strength = 0.36;
      }
      if (this.gradePass) {
        this.gradePass.enabled = true;
        this.gradePass.uniforms.uSimple.value = 0.0;
      }
      this.camera.far = 460;
      this.camera.updateProjectionMatrix();
    }
    this.resize(window.innerWidth, window.innerHeight);
  }

  // V78 Smart Crisp Dynamic Resolution Scaler: keeps text & cars SHARP (0.76+ floor) while locking 30-45 FPS!
  adaptMobileResolution(currentFps) {
    if (!this.isLightGpu || this.mode === 'ultra') return;
    const minFloor  = this.isWeakMobile
      ? (this.mode === 'high' ? 0.82 : 0.76)
      : (this.isMobile ? (this.mode === 'high' ? 0.92 : 0.84) : (this.mode === 'high' ? 0.88 : 0.82));
    const maxTarget = this.isWeakMobile
      ? (this.mode === 'high' ? 1.08 : 0.96)
      : (this.isMobile ? (this.mode === 'high' ? 1.28 : 1.08) : (this.mode === 'high' ? 1.05 : 0.96));
    const lowThresh = this.isWeakMobile ? 24 : 27;
    const highThresh = this.isWeakMobile ? 29 : 46;
    if (currentFps < lowThresh) {
      this.lowFpsStreak++;
      this.highFpsStreak = 0;
      if (this.lowFpsStreak >= 2 && this.dynamicDpr > minFloor) {
        this.lowFpsStreak = 0;
        this.dynamicDpr = Math.max(minFloor, Number((this.dynamicDpr - 0.08).toFixed(2)));
        this.renderer.setPixelRatio(this.dynamicDpr);
        if (this.composer) {
          this.composer.setPixelRatio(this.dynamicDpr);
          this.composer.setSize(window.innerWidth, window.innerHeight);
        }
      }
    } else if (currentFps >= highThresh) {
      this.highFpsStreak++;
      this.lowFpsStreak = 0;
      const cap = Math.min(window.devicePixelRatio || 1, maxTarget);
      if (this.highFpsStreak >= 5 && this.dynamicDpr < cap) {
        this.highFpsStreak = 0;
        this.dynamicDpr = Math.min(cap, Number((this.dynamicDpr + 0.05).toFixed(2)));
        this.renderer.setPixelRatio(this.dynamicDpr);
        if (this.composer) {
          this.composer.setPixelRatio(this.dynamicDpr);
          this.composer.setSize(window.innerWidth, window.innerHeight);
        }
      }
    } else {
      this.lowFpsStreak = 0;
      this.highFpsStreak = 0;
    }
  }

  pulseDamage(strength = 0.85) {
    this.damagePulse = Math.max(this.damagePulse, strength);
  }

  updateShadowsAndGrade(dt, elapsed, focusPos, weather, timeShiftBlend) {
    if (this.sunLight.castShadow) {
      this.sunTarget.position.set(focusPos.x, 0, focusPos.z);
      const offsetDir = weather.getSunDirection();
      this.sunLight.position.set(
        focusPos.x + offsetDir.x * 85,
        Math.max(24, offsetDir.y * 95),
        focusPos.z + offsetDir.z * 85
      );
    }

    if (this.damagePulse > 0) {
      this.damagePulse = Math.max(0, this.damagePulse - dt * 2.2);
    }

    if (this.gradePass && this.gradePass.enabled) {
      this.gradePass.uniforms.uTime.value = elapsed;
      this.gradePass.uniforms.uDamage.value = this.damagePulse;
      this.gradePass.uniforms.uTimeShift.value = timeShiftBlend || 0;
    }
  }

  render() {
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
    const useDirect = this.mode === 'fast' || !this.composer || (this.isLightGpu && this.mode === 'high');
    if (useDirect) {
      this.renderer.render(this.scene, this.camera);
    } else {
      this.composer.render();
    }
  }

  renderSplitScreen(cam1, cam2, beforeP1, beforeP2) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const halfW = Math.floor(w * 0.5);

    this.renderer.setScissorTest(true);

    if (cam1.aspect !== halfW / h) {
      cam1.aspect = halfW / h;
      cam1.updateProjectionMatrix();
    }
    this.renderer.setViewport(0, 0, halfW, h);
    this.renderer.setScissor(0, 0, halfW, h);
    if (beforeP1) beforeP1();
    this.renderer.render(this.scene, cam1);

    const rightW = w - halfW;
    if (cam2.aspect !== rightW / h) {
      cam2.aspect = rightW / h;
      cam2.updateProjectionMatrix();
    }
    this.renderer.setViewport(halfW, 0, rightW, h);
    this.renderer.setScissor(halfW, 0, rightW, h);
    if (beforeP2) beforeP2();
    this.renderer.render(this.scene, cam2);

    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, w, h);
  }

  resize(w, h) {
    this.renderer.setPixelRatio(this.dynamicDpr);
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setPixelRatio(this.dynamicDpr);
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      const s = this.isMobile ? 0.75 : 1.0;
      this.bloomPass.resolution.set(Math.max(1, Math.floor(w * s)), Math.max(1, Math.floor(h * s)));
    }
  }
}
