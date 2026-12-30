import * as THREE from 'three';

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const ease = (value) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};
export const ROSE_LAYOUT = Object.freeze([
  Object.freeze({ x: 0, size: 1, delay: 0, yaw: 0 }),
  Object.freeze({ x: -0.92, size: 0.72, delay: 0.22, yaw: 0.22 }),
  Object.freeze({ x: 0.92, size: 0.78, delay: 0.38, yaw: -0.18 }),
  Object.freeze({ x: -1.58, size: 0.54, delay: 0.58, yaw: 0.3 }),
  Object.freeze({ x: 1.58, size: 0.59, delay: 0.76, yaw: -0.26 }),
]);
export function growthState(seconds) {
  return {
    stem: ease(seconds / 3.45),
    bud: ease((seconds - 2.15) / 1.1),
    glow: ease((seconds - 5.55) / 1.2),
    heart: ease((seconds - 6.55) / 1.45),
    name: ease((seconds - 8.2) / 1.8),
    complete: seconds >= 10,
  };
}
const seeded = (seed) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

export function createPetalGeometry({ length, width, spread, drop, seed }) {
  const rows = 18;
  const columns = 12;
  const stride = columns + 1;
  const surfaceSize = (rows + 1) * stride;
  const positions = [];
  const targetPositions = [];
  const uv = [];
  const indices = [];

  const vertex = (row, column, open, side) => {
    const t = row / rows;
    const u = column / columns * 2 - 1;
    const widthCurve = Math.pow(Math.max(0, Math.sin(Math.PI * (0.055 + t * 0.89))), 0.7);
    const asymmetry = 1 + (seeded(seed + row * 0.13 + column * 0.49) - 0.5) * 0.085;
    const centerBend = 0.028 * Math.sin(seed + t * 4.2) * t;
    const x = u * width * widthCurve * asymmetry + centerBend;
    const y = length * t - (open ? drop : drop * 0.08) * t * t + 0.012 * Math.sin(seed + t * 6) * t;
    const bowl = 0.105 * Math.sin(Math.PI * t) * (1 - u * u);
    const edgeCurl = 0.038 * Math.abs(u) * Math.abs(u) * Math.sin(Math.PI * t);
    const radial = (open ? spread : 0.035) * t * t + bowl + edgeCurl;
    const thickness = side === 0 ? 0.014 * (1 - Math.abs(u) * 0.3) : -0.014 * (1 - Math.abs(u) * 0.3);
    return [x, y, radial + thickness];
  };

  for (let side = 0; side < 2; side += 1) {
    const offset = side * surfaceSize;
    for (let row = 0; row <= rows; row += 1) {
      for (let column = 0; column <= columns; column += 1) {
        const closed = vertex(row, column, false, side);
        const open = vertex(row, column, true, side);
        positions.push(closed[0], closed[1], closed[2]);
        targetPositions.push(open[0], open[1], open[2]);
        uv.push(column / columns, row / rows);
      }
    }
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const a = offset + row * stride + column;
        const b = a + stride;
        const c = a + 1;
        const d = b + 1;
        if (side === 0) indices.push(a, b, c, b, d, c);
        else indices.push(a, c, b, b, c, d);
      }
    }
  }

  const perimeter = [];
  for (let column = 0; column <= columns; column += 1) perimeter.push(column);
  for (let row = 1; row <= rows; row += 1) perimeter.push(row * stride + columns);
  for (let column = columns - 1; column >= 0; column -= 1) perimeter.push(rows * stride + column);
  for (let row = rows - 1; row > 0; row -= 1) perimeter.push(row * stride);
  for (const front of perimeter) {
    const next = perimeter[(perimeter.indexOf(front) + 1) % perimeter.length];
    const back = front + surfaceSize;
    const nextBack = next + surfaceSize;
    indices.push(front, next, back, next, nextBack, back);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const baseNormals = geometry.getAttribute('normal').array.slice();

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(targetPositions, 3));
  geometry.computeVertexNormals();
  const targetNormals = geometry.getAttribute('normal').array.slice();

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(baseNormals, 3));
  geometry.morphAttributes.position = [new THREE.Float32BufferAttribute(targetPositions, 3)];
  geometry.morphAttributes.normal = [new THREE.Float32BufferAttribute(targetNormals, 3)];
  geometry.morphTargetsRelative = false;
  geometry.computeBoundingSphere();
  return geometry;
}

export function createLeafGeometry(length, width, seed) {
  const rows = 12;
  const columns = 8;
  const positions = [];
  const uvs = [];
  const indices = [];
  const size = (rows + 1) * (columns + 1);
  for (let side = 0; side < 2; side += 1) {
    for (let row = 0; row <= rows; row += 1) {
      const t = row / rows;
      for (let column = 0; column <= columns; column += 1) {
        const u = column / columns * 2 - 1;
        const widthCurve = Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.86);
        const uneven = 1 + 0.06 * Math.sin(seed + t * 7 + u * 2);
        const x = u * width * widthCurve * uneven;
        const y = length * t;
        const z = 0.09 * Math.sin(Math.PI * t) * (1 - u * u) + (side === 0 ? 0.012 : -0.012);
        positions.push(x, y, z);
        uvs.push(column / columns, t);
      }
    }
    const offset = side * size;
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const a = offset + row * (columns + 1) + column;
        const b = a + columns + 1;
        const c = a + 1;
        const d = b + 1;
        if (side === 0) indices.push(a, b, c, b, d, c);
        else indices.push(a, c, b, b, c, d);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createThornGeometry(length, radius) {
  const radialSegments = 7;
  const rings = 5;
  const positions = [];
  const indices = [];
  for (let ring = 0; ring <= rings; ring += 1) {
    const t = ring / rings;
    const ringRadius = radius * Math.pow(1 - t, 1.15) + 0.001;
    const centerX = 0.045 * t * t;
    const centerY = length * t;
    const centerZ = 0.11 * t;
    for (let segment = 0; segment <= radialSegments; segment += 1) {
      const a = segment / radialSegments * Math.PI * 2;
      positions.push(centerX + Math.cos(a) * ringRadius, centerY, centerZ + Math.sin(a) * ringRadius);
    }
  }
  for (let ring = 0; ring < rings; ring += 1) {
    for (let segment = 0; segment < radialSegments; segment += 1) {
      const a = ring * (radialSegments + 1) + segment;
      const b = a + radialSegments + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function makeRosePetalMaterial(color) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.38,
    metalness: 0,
    clearcoat: 0.24,
    clearcoatRoughness: 0.32,
    sheen: 0.62,
    sheenColor: new THREE.Color('#f68a91'),
    transmission: 0.045,
    thickness: 0.02,
    ior: 1.32,
    side: THREE.DoubleSide,
  });
}

function drawMiniRose(context, x, y, radius, hue) {
  context.save();
  context.translate(x, y);
  const colors = hue === 0
    ? ['#7d263b', '#a9394b', '#c85d67', '#e59b90']
    : hue === 1
      ? ['#81243b', '#b34352', '#d67579', '#efb4a2']
      : ['#6f263e', '#96384f', '#c26a73', '#e5a195'];
  for (let petal = 0; petal < 8; petal += 1) {
    const angle = petal / 8 * Math.PI * 2;
    context.save();
    context.rotate(angle);
    const gradient = context.createRadialGradient(-radius * 0.22, -radius * 0.68, radius * 0.08, 0, 0, radius * 1.12);
    gradient.addColorStop(0, colors[3]);
    gradient.addColorStop(0.43, colors[2]);
    gradient.addColorStop(1, colors[0]);
    context.fillStyle = gradient;
    context.strokeStyle = 'rgba(255,221,205,.34)';
    context.lineWidth = Math.max(0.65, radius * 0.06);
    context.beginPath();
    context.ellipse(0, -radius * 0.62, radius * 0.38, radius * 0.75, 0, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.restore();
  }
  context.fillStyle = colors[1];
  context.beginPath();
  context.arc(0, 0, radius * 0.3, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#e2bf83';
  context.beginPath();
  context.arc(0, 0, radius * 0.12, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function createFloralNameTexture() {
  const width = 1200;
  const height = 390;
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = width;
  maskCanvas.height = height;
  const mask = maskCanvas.getContext('2d');
  mask.clearRect(0, 0, width, height);
  mask.font = '700 250px Amiri, "Noto Naskh Arabic", serif';
  mask.textAlign = 'center';
  mask.textBaseline = 'middle';
  mask.direction = 'rtl';
  mask.fillStyle = '#fff';
  mask.fillText('أذكار', width / 2, height / 2 + 4);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const base = context.createLinearGradient(140, 55, width - 120, height - 30);
  base.addColorStop(0, '#f1c6b2');
  base.addColorStop(0.3, '#bd5b6a');
  base.addColorStop(0.68, '#8d304b');
  base.addColorStop(1, '#e2a18c');
  context.fillStyle = base;
  context.fillRect(0, 0, width, height);

  let index = 0;
  for (let y = 25; y < height; y += 38) {
    for (let x = 25 + ((Math.floor(y / 38) % 2) * 18); x < width; x += 38) {
      drawMiniRose(context, x, y, 11 + seeded(index + 5) * 3.5, Math.floor(seeded(index + 8) * 3));
      index += 1;
    }
  }
  context.globalCompositeOperation = 'destination-in';
  context.drawImage(maskCanvas, 0, 0);
  context.globalCompositeOperation = 'source-atop';
  context.strokeStyle = 'rgba(255,226,204,.2)';
  context.lineWidth = 3;
  context.strokeText('أذكار', width / 2, height / 2 + 4);
  context.globalCompositeOperation = 'source-over';

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export class RoseExperience {
  constructor(canvas, onBloom) {
    this.canvas = canvas;
    this.onBloom = onBloom;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#080609');
    this.scene.fog = new THREE.FogExp2('#100910', 0.045);
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
    this.camera.position.set(0, 0.03, 7.75);
    this.camera.lookAt(0, 0, 0);
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.clock = new THREE.Clock();
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerTarget = new THREE.Vector2();
    this.petals = [];
    this.leaves = [];
    this.sparkles = [];
    this.running = false;
    this.bloomReported = false;
    this.elapsed = 0;
    this.animationFrame = 0;

    this.buildLighting();
    this.buildBackdrop();
    this.buildRose();
    this.buildWordmark();
    this.buildDust();
    this.bindPointer();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement);
    this.resize();
    this.render();
  }

  buildLighting() {
    const hemisphere = new THREE.HemisphereLight('#f7cbbd', '#0b1110', 1.35);
    this.scene.add(hemisphere);

    const key = new THREE.DirectionalLight('#ffe2d3', 3.1);
    key.position.set(-3.6, 4.2, 5.1);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    this.scene.add(key);

    const warmRim = new THREE.PointLight('#b8455d', 44, 11, 2);
    warmRim.position.set(2.8, 1.8, -1.7);
    this.scene.add(warmRim);
    this.bloomLight = new THREE.PointLight('#e68b78', 0, 5.2, 2);
    this.bloomLight.position.set(0, 0.8, 1.3);
    this.scene.add(this.bloomLight);
  }

  buildBackdrop() {
    const groundGeometry = new THREE.CircleGeometry(2.4, 72);
    const groundMaterial = new THREE.MeshStandardMaterial({
      color: '#1b1015',
      roughness: 0.72,
      metalness: 0.02,
      transparent: true,
      opacity: 0.85,
    });
    this.ground = new THREE.Mesh(groundGeometry, groundMaterial);
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.position.y = -1.47;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);
  }

  buildRose() {
    this.bouquet = new THREE.Group();
    this.scene.add(this.bouquet);
    this.plant = new THREE.Group();
    this.plant.position.y = -1.43;
    this.bouquet.add(this.plant);

    const stemPoints = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.025, 0.62, 0.005),
      new THREE.Vector3(0.09, 1.35, -0.015),
      new THREE.Vector3(0.035, 2.06, 0.005),
      new THREE.Vector3(0, 2.76, 0),
    ];
    const stemCurve = new THREE.CatmullRomCurve3(stemPoints);
    this.stem = new THREE.Mesh(
      new THREE.TubeGeometry(stemCurve, 54, 0.037, 10, false),
      new THREE.MeshPhysicalMaterial({
        color: '#416044',
        roughness: 0.58,
        clearcoat: 0.12,
        clearcoatRoughness: 0.45,
      }),
    );
    this.stem.castShadow = true;
    this.plant.add(this.stem);

    const leafSpecs = [
      { y: 0.74, angle: 0.25, tilt: -0.95, length: 0.59, width: 0.22, start: 1.0 },
      { y: 1.16, angle: 2.55, tilt: 0.9, length: 0.69, width: 0.25, start: 1.25 },
      { y: 1.73, angle: 4.25, tilt: -0.88, length: 0.54, width: 0.2, start: 1.5 },
    ];
    leafSpecs.forEach((spec, index) => this.addLeaf(spec, index));

    const thornMaterial = new THREE.MeshStandardMaterial({ color: '#526346', roughness: 0.62 });
    [0.43, 0.97, 1.52, 2.13].forEach((y, index) => {
      const thorn = new THREE.Mesh(createThornGeometry(0.18 + seeded(index + 2) * 0.045, 0.033), thornMaterial);
      thorn.position.set(0.035 * Math.sin(y * 2), y, 0);
      thorn.rotation.y = index * 2.13;
      thorn.rotation.z = -0.32;
      thorn.scale.setScalar(0.001);
      thorn.userData = { growthLeaf: true, start: 0.75 + index * 0.28, duration: 0.42, thorn: true };
      this.plant.add(thorn);
      this.leaves.push({ group: thorn, start: thorn.userData.start, duration: thorn.userData.duration, thorn: true });
    });

    this.flower = new THREE.Group();
    this.flower.userData.isFlower = true;
    this.flower.position.set(0, 2.7, 0);
    this.plant.add(this.flower);
    this.addSepals();
    this.addPetals();

    const prototype = this.plant;
    const baseParts = { petals: [...this.petals], sepals: [...this.sepals], leaves: [...this.leaves], flowers: [this.flower] };
    this.roseInstances = [];
    ROSE_LAYOUT.forEach((layout, index) => {
      const root = index === 0 ? prototype : prototype.clone(true);
      if (index > 0) this.bouquet.add(root);
      root.position.x = layout.x;
      root.scale.set(layout.size, 0.001, layout.size);

      let parts = baseParts;
      if (index > 0) {
        parts = { petals: [], sepals: [], leaves: [], flowers: [] };
        root.traverse((node) => {
          if (node.userData.isRosePetal) parts.petals.push(node);
          if (node.userData.growthSepal) parts.sepals.push(node);
          if (node.userData.growthLeaf) {
            parts.leaves.push({
              group: node,
              start: node.userData.start,
              duration: node.userData.duration,
              thorn: Boolean(node.userData.thorn),
            });
          }
          if (node.userData.isFlower) parts.flowers.push(node);
        });
      }
      this.roseInstances.push({ root, layout, ...parts });
    });
    this.petals = this.roseInstances.flatMap((instance) => instance.petals);
    this.sepals = this.roseInstances.flatMap((instance) => instance.sepals);
    this.leaves = this.roseInstances.flatMap((instance) => instance.leaves);
    this.plant.scale.y = 0.001;
  }

  addLeaf(spec, index) {
    const group = new THREE.Group();
    group.position.set(0.02, spec.y, 0);
    group.rotation.y = spec.angle;
    group.rotation.z = spec.tilt;
    const geometry = createLeafGeometry(spec.length, spec.width, index + 4);
    const material = new THREE.MeshPhysicalMaterial({
      color: index === 1 ? '#68815a' : '#78916a',
      roughness: 0.52,
      clearcoat: 0.16,
      sheen: 0.25,
      side: THREE.DoubleSide,
    });
    const leaf = new THREE.Mesh(geometry, material);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    group.add(leaf);

    const centralCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.035, 0.027),
      new THREE.Vector3(0, spec.length * 0.48, 0.09),
      new THREE.Vector3(0, spec.length * 0.97, 0.025),
    ]);
    const veinMaterial = new THREE.MeshStandardMaterial({ color: '#b0b887', roughness: 0.6 });
    const centerVein = new THREE.Mesh(new THREE.TubeGeometry(centralCurve, 14, 0.006, 5, false), veinMaterial);
    group.add(centerVein);

    for (let line = 1; line <= 4; line += 1) {
      const t = line / 5;
      const y = spec.length * t;
      const span = spec.width * Math.pow(Math.sin(Math.PI * t), 0.9) * 0.8;
      [-1, 1].forEach((side) => {
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(0, y, 0.045),
          new THREE.Vector3(side * span * 0.55, y + spec.length * 0.065, 0.04),
          new THREE.Vector3(side * span, y + spec.length * 0.12, 0.012),
        );
        group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.0032, 4, false), veinMaterial));
      });
    }
    group.scale.setScalar(0.001);
    group.userData = { growthLeaf: true, start: spec.start, duration: 0.75, thorn: false };
    this.plant.add(group);
    this.leaves.push({ group, start: spec.start, duration: 0.75, thorn: false });
  }

  addSepals() {
    const sepalMaterial = new THREE.MeshPhysicalMaterial({
      color: '#526e4d',
      roughness: 0.58,
      clearcoat: 0.15,
      side: THREE.DoubleSide,
    });
    this.sepals = [];
    for (let i = 0; i < 5; i += 1) {
      const sepal = new THREE.Group();
      sepal.userData = { growthSepal: true, start: 2.0 + i * 0.035, duration: 0.68 };
      sepal.rotation.y = i / 5 * Math.PI * 2 + 0.2;
      sepal.rotation.x = 0.78;
      const mesh = new THREE.Mesh(createLeafGeometry(0.53, 0.14, i + 18), sepalMaterial);
      mesh.castShadow = true;
      sepal.add(mesh);
      sepal.scale.setScalar(0.001);
      this.flower.add(sepal);
      this.sepals.push(sepal);
    }
  }

  addPetals() {
    const layers = [
      { count: 11, length: 0.82, width: 0.41, spread: 0.62, drop: 0.26, height: 0.02, radius: 0.07, start: 3.05, rotation: 0.62 },
      { count: 9, length: 0.72, width: 0.37, spread: 0.42, drop: 0.16, height: 0.035, radius: 0.045, start: 3.52, rotation: 0.4 },
      { count: 7, length: 0.62, width: 0.32, spread: 0.24, drop: 0.08, height: 0.055, radius: 0.02, start: 3.9, rotation: 0.21 },
      { count: 5, length: 0.5, width: 0.26, spread: 0.12, drop: 0.03, height: 0.075, radius: 0.0, start: 4.2, rotation: 0.05 },
    ];
    const petalColors = ['#a72940', '#bb3448', '#d24d59', '#98263c', '#c13a4c', '#e06167', '#8f1e37'];
    let index = 0;
    layers.forEach((layer, layerIndex) => {
      for (let i = 0; i < layer.count; i += 1) {
        const angle = i / layer.count * Math.PI * 2 + layerIndex * 0.48 + seeded(index + 9) * 0.18;
        const geometry = createPetalGeometry({
          length: layer.length * (0.94 + seeded(index + 3) * 0.12),
          width: layer.width * (0.92 + seeded(index + 5) * 0.16),
          spread: layer.spread * (0.92 + seeded(index + 7) * 0.15),
          drop: layer.drop * (0.88 + seeded(index + 11) * 0.18),
          seed: index + 1,
        });
        const material = makeRosePetalMaterial(petalColors[(index + layerIndex * 2) % petalColors.length]);
        const petal = new THREE.Mesh(geometry, material);
        petal.castShadow = true;
        petal.receiveShadow = true;
        petal.position.set(Math.cos(angle) * layer.radius, layer.height, Math.sin(angle) * layer.radius);
        petal.rotation.y = angle;
        petal.rotation.x = layer.rotation;
        petal.scale.setScalar(0.001);
        petal.userData = {
          isRosePetal: true,
          start: layer.start + seeded(index + 21) * 0.42,
          duration: 1.42 + seeded(index + 24) * 0.34,
          layer: layerIndex,
          angle,
        };
        this.flower.add(petal);
        this.petals.push(petal);
        index += 1;
      }
    });

    this.core = new THREE.Group();
    this.core.position.y = 0.08;
    this.flower.add(this.core);
    for (let i = 0; i < 5; i += 1) {
      const angle = i * Math.PI * 2 / 5 + 0.16;
      const geometry = createPetalGeometry({
        length: 0.42,
        width: 0.19,
        spread: 0.055,
        drop: 0.01,
        seed: 100 + i,
      });
      const petal = new THREE.Mesh(geometry, makeRosePetalMaterial(i % 2 ? '#a52a42' : '#c03d50'));
      petal.position.set(Math.cos(angle) * 0.025, 0.02 + i * 0.012, Math.sin(angle) * 0.025);
      petal.rotation.y = angle;
      petal.rotation.x = 0.03;
      petal.scale.setScalar(0.001);
      petal.userData = { isRosePetal: true, start: 4.2 + i * 0.055, duration: 1.25, layer: 4, angle };
      this.core.add(petal);
      this.petals.push(petal);
    }
  }

  buildWordmark() {
    const points = [];
    const segments = 180;
    for (let i = 0; i <= segments; i += 1) {
      const t = (i / segments) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      points.push(new THREE.Vector3((hx / 16) * 2.08, 0.28 + (hy / 17) * 2.02, -0.62));
    }
    const curve = new THREE.CatmullRomCurve3(points, true, 'centripetal');
    const lineGeometry = new THREE.TubeGeometry(curve, 190, 0.014, 8, true);
    const glowGeometry = new THREE.TubeGeometry(curve, 190, 0.052, 8, true);
    lineGeometry.setDrawRange(0, 0);
    glowGeometry.setDrawRange(0, 0);
    this.heartLine = new THREE.Mesh(
      lineGeometry,
      new THREE.MeshBasicMaterial({
        color: '#e5a1a1',
        transparent: true,
        opacity: 0.98,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.heartGlow = new THREE.Mesh(
      glowGeometry,
      new THREE.MeshBasicMaterial({
        color: '#b43b59',
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.bouquet.add(this.heartGlow, this.heartLine);

    const texture = createFloralNameTexture();
    const width = 2.55;
    const height = 0.83;
    const geometry = this.createNameRevealGeometry(width, height, 0);
    this.wordmarkShadow = new THREE.Mesh(
      geometry.clone(),
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 0,
        color: '#642033',
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    this.wordmarkShadow.position.set(0, -2.28, 0.27);
    this.wordmarkShadow.scale.set(1.035, 1.035, 1);
    this.scene.add(this.wordmarkShadow);
    this.wordmark = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    this.wordmark.position.set(0, -2.25, 0.31);
    this.scene.add(this.wordmark);
    this.nameWidth = width;
    this.nameHeight = height;
  }

  createNameRevealGeometry(width, height, progress) {
    const right = width / 2;
    const left = right - width * progress;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([
      left, -height / 2, 0,
      right, -height / 2, 0,
      left, height / 2, 0,
      right, height / 2, 0,
    ], 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute([
      1 - progress, 0,
      1, 0,
      1 - progress, 1,
      1, 1,
    ], 2));
    geometry.setIndex([0, 1, 2, 2, 1, 3]);
    geometry.computeVertexNormals();
    return geometry;
  }

  updateNameReveal(progress) {
    const p = clamp(progress);
    const right = this.nameWidth / 2;
    const left = right - this.nameWidth * p;
    const positions = [
      left, -this.nameHeight / 2, 0,
      right, -this.nameHeight / 2, 0,
      left, this.nameHeight / 2, 0,
      right, this.nameHeight / 2, 0,
    ];
    const uvs = [1 - p, 0, 1, 0, 1 - p, 1, 1, 1];
    for (const mesh of [this.wordmarkShadow, this.wordmark]) {
      mesh.geometry.getAttribute('position').array.set(positions);
      mesh.geometry.getAttribute('position').needsUpdate = true;
      mesh.geometry.getAttribute('uv').array.set(uvs);
      mesh.geometry.getAttribute('uv').needsUpdate = true;
      mesh.geometry.computeBoundingSphere();
      mesh.material.opacity = p;
    }
  }

  buildDust() {
    const count = 82;
    const positions = new Float32Array(count * 3);
    this.dustSeeds = [];
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (seeded(i + 41) - 0.5) * 5.2;
      positions[i * 3 + 1] = -2.35 + seeded(i + 44) * 4.9;
      positions[i * 3 + 2] = -1.4 - seeded(i + 47) * 2.4;
      this.dustSeeds.push(seeded(i + 50) * Math.PI * 2);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.dust = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        color: '#e6b6aa',
        size: 0.025,
        transparent: true,
        opacity: 0.42,
        sizeAttenuation: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.scene.add(this.dust);
  }

  bindPointer() {
    this.onPointerMove = (event) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointerTarget.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerTarget.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };
    this.onPointerLeave = () => this.pointerTarget.set(0, 0);
    this.onClick = (event) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.petals, false);
      if (hits.length) this.spawnSparkles(hits[0].point);
    };
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerleave', this.onPointerLeave);
    this.canvas.addEventListener('click', this.onClick);
  }

  spawnSparkles(origin) {
    const count = 26;
    const positions = new Float32Array(count * 3);
    const velocities = [];
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = origin.x;
      positions[i * 3 + 1] = origin.y;
      positions[i * 3 + 2] = origin.z + 0.08;
      velocities.push(new THREE.Vector3(
        (seeded(i + this.elapsed * 12) - 0.5) * 1.5,
        0.35 + seeded(i + 22) * 1.25,
        (seeded(i + 35) - 0.4) * 0.8,
      ));
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const points = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        color: '#f8c2b0',
        size: 0.055,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.scene.add(points);
    this.sparkles.push({ points, velocities, age: 0, duration: 0.85 });
  }

  resize() {
    if (!this.canvas.parentElement) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    this.camera.aspect = rect.width / rect.height;
    this.camera.updateProjectionMatrix();
    if (this.bouquet) this.bouquet.scale.x = Math.min(1, Math.max(0.62, this.camera.aspect / 1.05));
    this.renderer.setSize(rect.width, rect.height, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  }

  start() {
    this.elapsed = 0;
    this.running = true;
    this.clock.start();
    for (const instance of this.roseInstances) {
      instance.root.rotation.y = instance.layout.yaw;
      instance.root.rotation.z = 0;
      instance.root.scale.set(instance.layout.size, 0.001, instance.layout.size);
      for (const petal of instance.petals) {
        petal.scale.setScalar(0.001);
        petal.morphTargetInfluences[0] = 0;
        petal.rotation.z = 0;
      }
      for (const sepal of instance.sepals) {
        sepal.scale.setScalar(0.001);
        sepal.rotation.x = 0.78;
      }
      for (const leaf of instance.leaves) leaf.group.scale.setScalar(0.001);
    }
    this.heartLine.geometry.setDrawRange(0, 0);
    this.heartGlow.geometry.setDrawRange(0, 0);
    this.wordmark.material.opacity = 0;
    this.wordmarkShadow.material.opacity = 0;
    this.updateNameReveal(0);
    for (const sparkle of this.sparkles) {
      this.scene.remove(sparkle.points);
      sparkle.points.geometry.dispose();
      sparkle.points.material.dispose();
    }
    this.sparkles = [];
    cancelAnimationFrame(this.animationFrame);
    this.animationFrame = requestAnimationFrame(this.tick);
  }

  pause() {
    this.running = false;
    cancelAnimationFrame(this.animationFrame);
  }

  tick = () => {
    if (!this.running) return;
    const delta = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += delta;
    this.update(delta);
    this.render();
    this.animationFrame = requestAnimationFrame(this.tick);
  };

  update(delta) {
    const time = this.elapsed;
    const state = growthState(time);

    for (const instance of this.roseInstances) {
      const { root, layout } = instance;
      const stemProgress = ease((time - layout.delay) / 3.45);
      root.scale.y = Math.max(0.001, layout.size * stemProgress);
      root.rotation.z = Math.sin(time * 0.34 + layout.delay) * 0.012;

      instance.leaves.forEach((leaf) => {
        const progress = ease((time - leaf.start - layout.delay * 0.45) / leaf.duration);
        leaf.group.scale.setScalar(Math.max(0.001, progress));
        if (!leaf.thorn) leaf.group.rotation.x = Math.sin(time * 0.9 + leaf.group.position.y) * 0.018;
      });

      instance.sepals.forEach((sepal) => {
        const reveal = ease((time - sepal.userData.start - layout.delay * 0.45) / sepal.userData.duration);
        const budProgress = ease((time - 2.0 - layout.delay * 0.4) / 1.15);
        sepal.scale.setScalar(Math.max(0.001, reveal));
        sepal.rotation.x = 0.78 + budProgress * 0.48;
      });

      instance.petals.forEach((petal) => {
        const start = petal.userData.start + layout.delay * 0.45;
        const reveal = ease((time - start + 0.18) / 0.55);
        const open = ease((time - start) / petal.userData.duration);
        petal.scale.setScalar(Math.max(0.001, reveal));
        petal.morphTargetInfluences[0] = open;
        petal.rotation.z = Math.sin(time * 1.1 + petal.userData.angle * 2.3 + layout.delay) * 0.018 * open;
      });

      instance.flowers.forEach((flower) => {
        flower.rotation.y = Math.sin(time * 0.28 + layout.delay) * 0.045;
      });
    }

    this.bloomLight.intensity = state.glow * 28;
    const heartDraw = state.heart;
    const lineCount = Math.floor(this.heartLine.geometry.index.count * heartDraw / 3) * 3;
    const glowCount = Math.floor(this.heartGlow.geometry.index.count * heartDraw / 3) * 3;
    this.heartLine.geometry.setDrawRange(0, lineCount);
    this.heartGlow.geometry.setDrawRange(0, glowCount);
    this.updateNameReveal(state.name);

    this.pointer.x += (this.pointerTarget.x - this.pointer.x) * Math.min(1, delta * 2.2);
    this.pointer.y += (this.pointerTarget.y - this.pointer.y) * Math.min(1, delta * 2.2);
    this.camera.position.x = this.pointer.x * 0.28;
    this.camera.position.y = 0.03 + this.pointer.y * 0.16;
    this.camera.lookAt(0, -0.08, 0);

    const dustPositions = this.dust.geometry.getAttribute('position');
    for (let i = 0; i < dustPositions.count; i += 1) {
      const offset = this.dustSeeds[i];
      dustPositions.setY(i, dustPositions.getY(i) + Math.sin(time * 0.24 + offset) * delta * 0.018);
    }
    dustPositions.needsUpdate = true;

    this.sparkles = this.sparkles.filter((sparkle) => {
      sparkle.age += delta;
      const positions = sparkle.points.geometry.getAttribute('position');
      for (let i = 0; i < positions.count; i += 1) {
        const velocity = sparkle.velocities[i];
        positions.setXYZ(
          i,
          positions.getX(i) + velocity.x * delta,
          positions.getY(i) + velocity.y * delta,
          positions.getZ(i) + velocity.z * delta,
        );
        velocity.y -= delta * 0.75;
      }
      positions.needsUpdate = true;
      sparkle.points.material.opacity = Math.max(0, 1 - sparkle.age / sparkle.duration);
      if (sparkle.age >= sparkle.duration) {
        this.scene.remove(sparkle.points);
        sparkle.points.geometry.dispose();
        sparkle.points.material.dispose();
        return false;
      }
      return true;
    });
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.pause();
    this.resizeObserver.disconnect();
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerleave', this.onPointerLeave);
    this.canvas.removeEventListener('click', this.onClick);
    this.renderer.dispose();
  }
}
