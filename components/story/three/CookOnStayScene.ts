import * as THREE from "three";

/*
 * Procedural CookOnStay story scene.
 *
 * Built from primitives so it works without external 3D files. Blender GLB
 * exports can later replace the builders below: each builder returns its
 * objects into one group, so a `loadGLB` step can swap a group's children
 * without touching the scroll/camera logic.
 */

type Vec3 = [number, number, number];
type CameraKey = { p: number; pos: Vec3; look: Vec3 };

export type SceneQuality = "high" | "low";

const GROUND_Y = -1.6;
const COUNTER_TOP = -0.4; // kitchen counter surface
const POT = { x: -2.5, z: -0.2 };
const CART_X = 2.4;
const CART_TOP = 1.0; // cart counter surface
const CUSTOMER = { x: 4.7, z: 0.25, rotY: -1.2 };
const TIFFIN_CART_POINT = new THREE.Vector3(CART_X - 0.4, CART_TOP + 0.5, 0.35);

/* Scroll progress (0-1) mapped to story phases. */
const CAMERA_KEYS: CameraKey[] = [
  { p: 0.0, pos: [-1.2, 0.9, 8.2], look: [-1.2, -0.3, 0] },
  { p: 0.3, pos: [0.4, 1.1, 10.0], look: [0.4, 0.1, 0] },
  { p: 0.5, pos: [2.3, 1.0, 7.6], look: [2.4, 0.3, 0] },
  { p: 0.7, pos: [3.7, 0.8, 6.6], look: [4.0, 0.0, 0] },
  { p: 1.0, pos: [0.0, 0.5, 12.5], look: [0.0, 0.0, 0] },
];
const TRAVEL = { start: 0.16, end: 0.4 };
const HANDOFF = { start: 0.56, end: 0.78 };
const PHOTO_FADE = { start: 0.26, end: 0.36 };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const range = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export class CookOnStayScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  private readonly loader = new THREE.TextureLoader();
  private readonly lookTarget = new THREE.Vector3();
  private readonly camPos = new THREE.Vector3();
  private readonly tmp = new THREE.Vector3();

  private width = 1;
  private height = 1;

  private tiffinPath!: THREE.CatmullRomCurve3;
  private readonly tiffin = new THREE.Group();
  private figure!: THREE.Group;
  private armPivot!: THREE.Group;
  private farArm!: THREE.Group;
  private hand!: THREE.Object3D;
  private torso!: THREE.Mesh;
  private photoGroup!: THREE.Group;
  private photoMaterials: THREE.MeshStandardMaterial[] = [];
  private steam!: THREE.Points;
  private steamAttr!: THREE.BufferAttribute;
  private steamSeeds!: Float32Array;

  constructor(canvas: HTMLCanvasElement, quality: SceneQuality) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: quality === "high",
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === "high" ? 2 : 1.5));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x000000, 0);
    this.scene.fog = new THREE.Fog(0xf8f7f2, 30, 70);

    this.buildLights();
    this.buildGround();
    this.buildKitchen();
    this.buildPhotoCard();
    this.buildSteam();
    this.buildTiffinRoute();
    this.buildCart();
    this.buildCustomer();
  }

  setSize(width: number, height: number) {
    if (width < 2 || height < 2) return;
    this.width = width;
    this.height = height;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  render(progress: number, time: number) {
    const p = clamp01(progress);
    this.updateCamera(p);
    this.updateCustomer(time, p);
    this.figure.updateMatrixWorld(true);
    this.updateTiffin(p);
    this.updateSteam(time, p);
    this.updatePhotoCard(p);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      if (mesh.material) {
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        materials.forEach((material) => {
          const withMap = material as THREE.MeshStandardMaterial;
          if (withMap.map) withMap.map.dispose();
          material.dispose();
        });
      }
    });
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  /* ---------- builders ---------- */

  private texture(url: string): THREE.Texture {
    const tex = this.loader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    return tex;
  }

  private softDot(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gradient.addColorStop(0, "rgba(255,255,255,1)");
      gradient.addColorStop(0.5, "rgba(255,255,255,0.45)");
      gradient.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 64, 64);
    }
    return new THREE.CanvasTexture(canvas);
  }

  private buildLights() {
    const hemi = new THREE.HemisphereLight(0xffffff, 0xb9c8b6, 1.5);
    const key = new THREE.DirectionalLight(0xfff1dc, 1.8);
    key.position.set(4, 7, 7);
    const rim = new THREE.DirectionalLight(0xdcefe3, 0.8);
    rim.position.set(-6, 3, -4);
    this.scene.add(hemi, key, rim);
  }

  private buildGround() {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 30),
      new THREE.MeshStandardMaterial({ color: 0xebe7db, roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = GROUND_Y;
    this.scene.add(ground);
  }

  private buildKitchen() {
    const wood = new THREE.MeshStandardMaterial({ color: 0x8a6240, roughness: 0.75 });
    const steel = new THREE.MeshStandardMaterial({ color: 0xc9ced3, metalness: 0.8, roughness: 0.3 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(4.4, COUNTER_TOP - GROUND_Y, 1.9), wood);
    body.position.set(-1.6, (COUNTER_TOP + GROUND_Y) / 2, 0);
    const top = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.1, 2.1), steel);
    top.position.set(-1.6, COUNTER_TOP - 0.05, 0);

    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.8, 48), steel);
    pot.position.set(POT.x, COUNTER_TOP + 0.4, POT.z);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.07, 48), steel);
    lid.position.set(POT.x, COUNTER_TOP + 0.85, POT.z);

    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 0.8, 0.05, 48),
      new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.5 })
    );
    plate.position.set(-0.9, COUNTER_TOP + 0.03, 0.35);

    const idliMaterial = new THREE.MeshStandardMaterial({ color: 0xfbf7ec, roughness: 0.9 });
    const idliGeometry = new THREE.SphereGeometry(0.22, 28, 18);
    const idliPositions: Array<[number, number]> = [[0, 0]];
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      idliPositions.push([Math.cos(angle) * 0.42, Math.sin(angle) * 0.42]);
    }
    idliPositions.forEach(([dx, dz]) => {
      const idli = new THREE.Mesh(idliGeometry, idliMaterial);
      idli.scale.set(1.15, 0.55, 1.15);
      idli.position.set(-0.9 + dx, COUNTER_TOP + 0.17, 0.35 + dz);
      this.scene.add(idli);
    });

    this.scene.add(body, top, pot, lid, plate);
  }

  private buildPhotoCard() {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, transparent: true });
    const photoMat = new THREE.MeshStandardMaterial({
      map: this.texture("/images/menu/2-idly.webp"),
      roughness: 0.55,
      transparent: true,
    });
    this.photoMaterials = [frameMat, photoMat];

    const frame = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.2), frameMat);
    const photo = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 1.06), photoMat);
    photo.position.z = 0.01;

    this.photoGroup = new THREE.Group();
    this.photoGroup.add(frame, photo);
    this.photoGroup.position.set(0.2, 1.2, -0.6);
    this.photoGroup.rotation.y = -0.25;
    this.scene.add(this.photoGroup);
  }

  private buildSteam() {
    const count = 60;
    this.steamSeeds = new Float32Array(count);
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) this.steamSeeds[i] = Math.random();

    this.steamAttr = new THREE.BufferAttribute(positions, 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", this.steamAttr);
    const material = new THREE.PointsMaterial({
      size: 0.34,
      map: this.softDot(),
      color: 0xffffff,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    });
    this.steam = new THREE.Points(geometry, material);
    this.scene.add(this.steam);
  }

  private buildTiffinRoute() {
    this.tiffinPath = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-1.9, COUNTER_TOP + 0.5, 0.35),
        new THREE.Vector3(-0.3, 1.9, 0.7),
        new THREE.Vector3(1.1, 2.0, 0.7),
        TIFFIN_CART_POINT.clone(),
      ],
      false,
      "catmullrom",
      0.5
    );

    const route = new THREE.Mesh(
      new THREE.TubeGeometry(this.tiffinPath, 96, 0.025, 8, false),
      new THREE.MeshBasicMaterial({ color: 0x176b45, transparent: true, opacity: 0.35 })
    );
    this.scene.add(route);

    const steel = new THREE.MeshStandardMaterial({ color: 0xd3d8dd, metalness: 0.85, roughness: 0.25 });
    [-0.3, 0, 0.3].forEach((y) => {
      const tier = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.3, 40), steel);
      tier.position.y = y;
      this.tiffin.add(tier);
    });
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 40), steel);
    lid.position.y = 0.48;
    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.2, 0.025, 10, 28, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x172019, roughness: 0.6 })
    );
    handle.position.y = 0.52;
    this.tiffin.add(lid, handle);
    this.tiffin.position.copy(this.tiffinPath.getPointAt(0));
    this.scene.add(this.tiffin);
  }

  private buildCart() {
    const cart = new THREE.Group();
    cart.position.x = CART_X;
    this.scene.add(cart);

    const steel = new THREE.MeshStandardMaterial({ color: 0xbfc6cc, metalness: 0.8, roughness: 0.35 });
    const green = new THREE.MeshStandardMaterial({ color: 0x176b45, roughness: 0.6 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.1, 1.5), steel);
    body.position.y = -0.15;

    // The real CookOnStay street-cart photo is the cart's front panel.
    const front = new THREE.Mesh(
      new THREE.PlaneGeometry(2.05, 2.1),
      new THREE.MeshStandardMaterial({ map: this.texture("/images/cookonstay-stall.webp"), roughness: 0.6 })
    );
    front.position.set(0, -0.15, 0.76);

    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.1, 1.7), steel);
    counter.position.y = 0.95;

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.1, 2.0), green);
    canopy.position.y = 2.65;

    cart.add(body, front, counter, canopy);

    [
      [-1.4, 0.8],
      [1.4, 0.8],
      [-1.4, -0.8],
      [1.4, -0.8],
    ].forEach(([x, z]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 12), steel);
      pole.position.set(x, 1.8, z);
      cart.add(pole);
    });

    [-0.95, 0.95].forEach((x) => {
      [-0.62, 0.62].forEach((z) => {
        const wheel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.24, 0.24, 0.14, 24),
          new THREE.MeshStandardMaterial({ color: 0x2a2f2b, roughness: 0.8 })
        );
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(x, -1.36, z);
        cart.add(wheel);
      });
    });
  }

  private buildCustomer() {
    this.figure = new THREE.Group();
    this.figure.position.set(CUSTOMER.x, GROUND_Y, CUSTOMER.z);
    this.figure.rotation.y = CUSTOMER.rotY;
    this.scene.add(this.figure);

    const skin = new THREE.MeshStandardMaterial({ color: 0xb9825a, roughness: 0.7 });
    const shirt = new THREE.MeshStandardMaterial({ color: 0x176b45, roughness: 0.8 });
    const trousers = new THREE.MeshStandardMaterial({ color: 0x2d3f56, roughness: 0.85 });
    const hair = new THREE.MeshStandardMaterial({ color: 0x1b1410, roughness: 0.9 });

    const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.6, 6, 12), trousers);
    legL.position.set(-0.14, 0.42, 0);
    const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.6, 6, 12), trousers);
    legR.position.set(0.14, 0.42, 0);

    this.torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.7, 8, 16), shirt);
    this.torso.position.y = 1.49;

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 20), skin);
    head.position.y = 2.34;
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.235, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
      hair
    );
    hairCap.position.y = 2.38;

    this.figure.add(legL, legR, this.torso, head, hairCap);

    const makeArm = (x: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 1.98, 0);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.62, 6, 12), shirt);
      arm.position.y = -0.4;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), skin);
      hand.position.y = -0.8;
      pivot.add(arm, hand);
      this.figure.add(pivot);
      return { pivot, hand };
    };

    // Near arm (camera side) reaches toward the cart; far arm hangs.
    const near = makeArm(0.38);
    this.armPivot = near.pivot;
    this.hand = near.hand;
    this.farArm = makeArm(-0.38).pivot;
  }

  /* ---------- per-frame updates ---------- */

  private updateCamera(p: number) {
    const keys = CAMERA_KEYS;
    let i = 0;
    while (i < keys.length - 2 && p > keys[i + 1].p) i++;
    const a = keys[i];
    const b = keys[i + 1];
    const t = smooth(clamp01((p - a.p) / (b.p - a.p)));

    this.camPos.set(
      lerp(a.pos[0], b.pos[0], t),
      lerp(a.pos[1], b.pos[1], t),
      lerp(a.pos[2], b.pos[2], t)
    );
    this.lookTarget.set(
      lerp(a.look[0], b.look[0], t),
      lerp(a.look[1], b.look[1], t),
      lerp(a.look[2], b.look[2], t)
    );

    // Pull the camera back on narrow (portrait) canvases so the scene still fits.
    const aspect = this.width / this.height;
    const fit = aspect < 1.25 ? Math.min(2.4, 1.25 / aspect) : 1;
    this.tmp.copy(this.camPos).sub(this.lookTarget).multiplyScalar(fit).add(this.lookTarget);
    this.camera.position.copy(this.tmp);
    this.camera.lookAt(this.lookTarget);
  }

  private updateCustomer(time: number, p: number) {
    const reach = smooth(range(p, HANDOFF.start, HANDOFF.end));
    this.armPivot.rotation.x = lerp(0.08, -1.25, reach) + Math.sin(time * 1.6) * 0.02;
    this.farArm.rotation.x = -0.05 + Math.sin(time * 1.4) * 0.04;
    this.torso.scale.y = 1 + Math.sin(time * 2) * 0.01;
  }

  private updateTiffin(p: number) {
    const handoff = range(p, HANDOFF.start, HANDOFF.end);

    if (handoff <= 0) {
      const travel = smooth(range(p, TRAVEL.start, TRAVEL.end));
      this.tiffinPath.getPointAt(travel, this.tiffin.position);
      return;
    }

    // Arc from the cart counter into the customer's raised hand.
    this.hand.getWorldPosition(this.tmp);
    const e = smooth(handoff);
    this.tiffin.position.lerpVectors(TIFFIN_CART_POINT, this.tmp, e);
    this.tiffin.position.y += Math.sin(Math.PI * e) * 0.6;
  }

  private updateSteam(time: number, p: number) {
    const positions = this.steamAttr.array as Float32Array;
    for (let i = 0; i < this.steamSeeds.length; i++) {
      const seed = this.steamSeeds[i];
      const life = (seed + time * 0.08) % 1;
      positions[i * 3] = POT.x + Math.sin(time * 0.9 + seed * 12) * 0.2 * (0.3 + life);
      positions[i * 3 + 1] = COUNTER_TOP + 0.9 + life * 2.4;
      positions[i * 3 + 2] = POT.z + Math.cos(time * 0.7 + seed * 9) * 0.16 * life;
    }
    this.steamAttr.needsUpdate = true;
    (this.steam.material as THREE.PointsMaterial).opacity = 0.5 * (1 - range(p, 0.2, 0.32));
  }

  private updatePhotoCard(p: number) {
    const opacity = 1 - range(p, PHOTO_FADE.start, PHOTO_FADE.end);
    this.photoMaterials.forEach((material) => {
      material.opacity = opacity;
    });
    this.photoGroup.visible = opacity > 0.01;
  }
}
