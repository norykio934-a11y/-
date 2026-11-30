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
    uVignette: { value: 0.34 },
    uGrain: { value: 0.028 },
    uDamage: { value: 0.0 },
    uTimeShift: { value: 0.0 }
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
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 dir = vUv - 0.5;
      float dist = length(dir);

      // Subtle Chromatic Aberration (amplifies slightly on damage or Time-Shift)
      float ca = (0.0008 + uDamage * 0.0055 + uTimeShift * 0.0035) * dist;
      float r = texture2D(tDiffuse, vUv + dir * ca).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - dir * ca).b;
      vec3 col = vec3(r, g, b);

      // Cinematic S-curve contrast & subtle warm desert/Khartoum highlights
      col = mix(col, col * col * (3.0 - 2.0 * col), 0.16);
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(lum), col, 1.08);
      col *= vec3(1.03, 1.0, 0.96);

      // Kushite Golden Time-Shift grade
      if (uTimeShift > 0.01) {
        vec3 goldTint = vec3(lum * 1.28, lum * 0.96, lum * 0.45);
        col = mix(col, goldTint, uTimeShift * 0.42);
      }

      // Subtle cinema film grain
      float grain = (rand(vUv + fract(uTime * 0.37)) - 0.5) * uGrain;
      col += grain;

      // Grounded radial lens vignette
      float vig = smoothstep(0.92, 0.34, dist);
      col *= mix(1.0 - uVignette, 1.0, vig);

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `
};

// ==================== B. VOLUMETRIC GLSL ATMOSPHERIC SKY DOME + DRIFTING CLOUDS ====================
export class VolumetricSkyDome {
  constructor(scene) {
    this.uniforms = {
      uTime: { value: 0 },
      uZenithColor: { value: new THREE.Color(0x28568a) },
      uHorizonColor: { value: new THREE.Color(0x95b8d8) },
      uSunDir: { value: new THREE.Vector3(0.4, 0.6, -0.6).normalize() },
      uSunColor: { value: new THREE.Color(0xfff1cc) },
      uCloudColor: { value: new THREE.Color(0xf2efe8) },
      uHaboob: { value: 0.0 },
      uNight: { value: 0.0 }
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uZenithColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uCloudColor;
        uniform float uHaboob;
        uniform float uNight;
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
        float fbm(vec2 p) {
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
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);

          // Rayleigh vertical atmospheric gradient
          vec3 sky = mix(uHorizonColor, uZenithColor, pow(h, 0.52));

          // Mie Sun Disc + Golden Horizon Scatter
          float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
          float sunHalo = pow(sunAmt, 14.0) * (1.0 - uNight * 0.72) * (1.0 - uHaboob * 0.8);
          float sunDisc = smoothstep(0.9975, 0.9992, sunAmt) * (1.0 - uNight) * (1.0 - uHaboob * 0.9);
          sky += uSunColor * (sunHalo * 0.55 + sunDisc * 1.85);

          // Animated Volumetric Drifting Clouds overhead
          if (dir.y > 0.02) {
            vec2 cloudUv = dir.xz / (dir.y + 0.22) * 1.35 + vec2(uTime * 0.012, uTime * 0.005);
            float c = fbm(cloudUv);
            float cMask = smoothstep(0.47, 0.78, c) * smoothstep(0.02, 0.24, dir.y);
            vec3 litCloud = mix(uCloudColor, uSunColor, pow(sunAmt, 4.0) * 0.45);
            sky = mix(sky, litCloud, cMask * (0.68 - uNight * 0.35) * (1.0 - uHaboob * 0.75));
          }

          // Haboob Dust Veil on Lower Sky
          vec3 haboobCol = vec3(0.36, 0.2, 0.1);
          sky = mix(sky, haboobCol, uHaboob * smoothstep(0.65, 0.0, h) * 0.88);

          gl_FragColor = vec4(sky, 1.0);
        }
      `
    });

    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(410, 28, 18), mat);
    scene.add(this.mesh);
  }

  update(elapsed, focusPos, weather) {
    this.mesh.position.set(focusPos.x, 0, focusPos.z);
    this.uniforms.uTime.value = elapsed;

    const h = weather.timeHours;
    const isNight = weather.isNight();
    this.uniforms.uHaboob.value = weather.haboobLevel;
    this.uniforms.uNight.value = isNight ? 1.0 : 0.0;

    // Smooth atmospheric zenith & horizon colors matching 24h cycle
    if (h >= 7.0 && h < 16.0) {
      this.uniforms.uZenithColor.value.setHex(0x214f85);
      this.uniforms.uHorizonColor.value.setHex(0x98b9d6);
      this.uniforms.uSunColor.value.setHex(0xfff4d4);
      this.uniforms.uCloudColor.value.setHex(0xeef2f6);
    } else if (h >= 16.0 && h < 19.2) {
      const t = (h - 16.0) / 3.2;
      this.uniforms.uZenithColor.value.setHex(0x214f85).lerp(new THREE.Color(0x161b33), t);
      this.uniforms.uHorizonColor.value.setHex(0xd97736).lerp(new THREE.Color(0x522518), t);
      this.uniforms.uSunColor.value.setHex(0xff9c3b);
      this.uniforms.uCloudColor.value.setHex(0xf2a566);
    } else if (h >= 5.0 && h < 7.0) {
      const t = (h - 5.0) / 2.0;
      this.uniforms.uZenithColor.value.setHex(0x0b1328).lerp(new THREE.Color(0x2d5b8c), t);
      this.uniforms.uHorizonColor.value.setHex(0xc96c32).lerp(new THREE.Color(0xdba06e), t);
      this.uniforms.uSunColor.value.setHex(0xffc069);
      this.uniforms.uCloudColor.value.setHex(0xe8b58a);
    } else {
      this.uniforms.uZenithColor.value.setHex(0x030612);
      this.uniforms.uHorizonColor.value.setHex(0x12192e);
      this.uniforms.uSunColor.value.setHex(0xffb44d);
      this.uniforms.uCloudColor.value.setHex(0x1b2640);
    }

    if (weather.lightningFlash > 0.08) {
      this.uniforms.uZenithColor.value.lerp(new THREE.Color(0x9bb8e8), weather.lightningFlash * 0.55);
      this.uniforms.uHorizonColor.value.lerp(new THREE.Color(0xc8dcf7), weather.lightningFlash * 0.45);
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
export function createNileWaterMaterial() {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(-0.35, 0.35, -0.85).normalize() },
    uSunColor: { value: new THREE.Color(0xffbe55) },
    uSkyColor: { value: new THREE.Color(0x121c33) },
    uDeepColor: { value: new THREE.Color(0x05101c) },
    uFogColor: { value: new THREE.Color(0x060a16) },
    uFogDensity: { value: 0.0135 }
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
      varying vec3 vWorldPos;

      void main() {
        vec2 p = vWorldPos.xz * 0.14;
        // Multi-directional Nile river ripples flowing Northward (-Z)
        float w1 = sin(p.x * 1.9 + uTime * 0.7) * cos(p.y * 1.4 + uTime * 0.95);
        float w2 = sin(p.x * 4.2 - uTime * 0.85 + p.y * 2.6) * 0.5;
        float w3 = cos(p.x * 7.8 + p.y * 6.4 + uTime * 1.6) * 0.22;
        vec3 N = normalize(vec3((w1 + w2 + w3) * 0.09, 1.0, (w1 - w2 + w3) * 0.09));

        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(V, N), 0.0), 4.0);

        // Specular Sun / Moon / Golden Rift shimmer path on water surface
        vec3 L = normalize(uSunDir);
        vec3 H = normalize(L + V);
        float specSharp = pow(max(dot(N, H), 0.0), 96.0);
        float specBroad = pow(max(dot(N, H), 0.0), 18.0) * 0.28;

        // Golden Burj Al-Fateh landmark reflection streak in water
        vec3 burjDir = normalize(vec3(-72.0, 42.0, -248.0) - vWorldPos);
        vec3 Hb = normalize(burjDir + V);
        float burjSpec = pow(max(dot(N, Hb), 0.0), 42.0) * 0.55;

        vec3 waterCol = mix(uDeepColor, uSkyColor, clamp(fresnel * 0.92 + 0.08, 0.0, 1.0));
        waterCol += uSunColor * (specSharp * 1.55 + specBroad) + vec3(1.0, 0.72, 0.28) * burjSpec;

        // Match scene FogExp2 seamlessly
        float dist = length(cameraPosition - vWorldPos);
        float fogF = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
        waterCol = mix(waterCol, uFogColor, clamp(fogF, 0.0, 1.0));

        gl_FragColor = vec4(waterCol, 1.0);
      }
    `
  });

  return { material: mat, uniforms };
}

// ==================== D. CINEMATIC POST-PROCESSING & DYNAMIC SUN SHADOW PIPELINE ====================
export class CinematicPipeline {
  constructor(renderer, scene, camera, sunLight) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.sunLight = sunLight;

    // Configure Sun Directional Shadow Camera (dynamically follows player across Khartoum!)
    this.sunTarget = new THREE.Object3D();
    scene.add(this.sunTarget);
    sunLight.target = this.sunTarget;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 220;
    const d = 52;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.04;

    this.composer = new EffectComposer(renderer);
    this.renderPass = new RenderPass(scene, camera);
    this.composer.addPass(this.renderPass);

    // Subtle selective Bloom (only bright lights, muzzle flash, golden rift & signs glow!)
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.34,   // strength
      0.42,   // radius
      0.82    // high threshold so daylight sky never blows out!
    );
    this.composer.addPass(this.bloomPass);

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);

    this.gradePass = new ShaderPass(FilmicGradeShader);
    this.composer.addPass(this.gradePass);

    this.mode = 'high'; // 'fast' | 'high' | 'ultra'
    this.damagePulse = 0;
  }

  setQuality(mode, flashlight) {
    this.mode = mode;
    const dpr = window.devicePixelRatio || 1;
    if (mode === 'fast') {
      this.renderer.setPixelRatio(Math.min(dpr, 0.95));
      this.renderer.shadowMap.enabled = false;
      this.sunLight.castShadow = false;
      if (flashlight) flashlight.castShadow = false;
    } else if (mode === 'high') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.3));
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      if (flashlight) flashlight.castShadow = false;
      this.bloomPass.strength = 0.28;
      this.gradePass.enabled = true;
    } else {
      // ULTRA: Crisp Dynamic Sun Shadows + Flashlight Shadows + Full Filmic Bloom & Grade
      this.renderer.setPixelRatio(Math.min(dpr, 1.55));
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      if (flashlight) flashlight.castShadow = true;
      this.bloomPass.strength = 0.42;
      this.gradePass.enabled = true;
    }
  }

  pulseDamage(strength = 0.85) {
    this.damagePulse = Math.max(this.damagePulse, strength);
  }

  updateShadowsAndGrade(dt, elapsed, focusPos, weather, timeShiftBlend) {
    // Keep Directional Sun Shadow Frustum centered around player/vehicle for razor-sharp shadows everywhere!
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

    this.gradePass.uniforms.uTime.value = elapsed;
    this.gradePass.uniforms.uDamage.value = this.damagePulse;
    this.gradePass.uniforms.uTimeShift.value = timeShiftBlend || 0;
  }

  render() {
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
    if (this.mode === 'fast') {
      this.renderer.render(this.scene, this.camera);
    } else {
      this.composer.render();
    }
  }

  // Crisp 50/50 Local PC Split-Screen Renderer (P1 Left Half | P2 Right Half at locked 60 FPS!)
  renderSplitScreen(cam1, cam2, beforeP1, beforeP2) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const halfW = Math.floor(w * 0.5);

    this.renderer.setScissorTest(true);

    // Viewport 1: Player 1 (Left Half)
    if (cam1.aspect !== halfW / h) {
      cam1.aspect = halfW / h;
      cam1.updateProjectionMatrix();
    }
    this.renderer.setViewport(0, 0, halfW, h);
    this.renderer.setScissor(0, 0, halfW, h);
    if (beforeP1) beforeP1();
    this.renderer.render(this.scene, cam1);

    // Viewport 2: Player 2 (Right Half)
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
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloomPass.resolution.set(w, h);
  }
}
