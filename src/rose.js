import * as THREE from 'three';

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const ease = (value) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};
export function growthState(seconds) {
  return {
    stem: ease(seconds / 2.65),
    bud: ease((seconds - 2.22) / 1.1),
    glow: ease((seconds - 5.55) / 1.35),
    name: ease((seconds - 6.35) / 0.9),
    complete: seconds >= 7.1,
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
    this.camera.position.set(0, 0.05, 7.15);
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
    this.bloomLight = new THREE.PointLight('#e68b78', 0, 4.5, 2);
    this.bloomLight.position.set(0, 1.25, 1.3);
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
    this.plant = new THREE.Group();
    this.plant.position.y = -1.43;
    this.scene.add(this.plant);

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
      { y: 0.74, angle: 0.25, tilt: -0.95, length: 0.59, width: 0.22, start: 1.1 },
      { y: 1.16, angle: 2.55, tilt: 0.9, length: 0.69, width: 0.25, start: 1.4 },
      { y: 1.73, angle: 4.25, tilt: -0.88, length: 0.54, width: 0.2, start: 1.7 },
    ];
    leafSpecs.forEach((spec, index) => this.addLeaf(spec, index));

    const thornMaterial = new THREE.MeshStandardMaterial({ color: '#526346', roughness: 0.62 });
    [0.43, 0.97, 1.52, 2.13].forEach((y, index) => {
      const thorn = new THREE.Mesh(createThornGeometry(0.18 + seeded(index + 2) * 0.045, 0.033), thornMaterial);
      thorn.position.set(0.035 * Math.sin(y * 2), y, 0);
      thorn.rotation.y = index * 2.13;
      thorn.rotation.z = -0.32;
      thorn.scale.setScalar(0.001);
      thorn.userData.start = 0.82 + index * 0.32;
      this.plant.add(thorn);
      this.leaves.push({ group: thorn, start: thorn.userData.start, duration: 0.42, thorn: true });
    });

    this.flower = new THREE.Group();
    this.flower.position.set(0, 2.7, 0);
    this.plant.add(this.flower);
    this.addSepals();
    this.addPetals();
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
      petal.userData = { start: 4.28 + i * 0.055, duration: 1.25, layer: 4, angle };
      this.core.add(petal);
      this.petals.push(petal);
    }
  }

  buildWordmark() {
    const texture = createFloralNameTexture();
    const geometry = new THREE.PlaneGeometry(2.78, 0.91);
    this.wordmarkShadow = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0, color: '#642033', depthWrite: false, side: THREE.DoubleSide }),
    );
    this.wordmarkShadow.position.set(0, -1.95, 0.2);
    this.wordmarkShadow.scale.set(1.035, 1.035, 1);
    this.scene.add(this.wordmarkShadow);
    this.wordmark = new THREE.Mesh(
      geometry.clone(),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
    );
    this.wordmark.position.set(0, -1.92, 0.24);
    this.scene.add(this.wordmark);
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
    this.renderer.setSize(rect.width, rect.height, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  }

  start() {
    this.elapsed = 0;
    this.bloomReported = false;
    this.running = true;
    this.clock.start();
    this.plant.scale.y = 0.001;
    this.wordmark.material.opacity = 0;
    this.wordmarkShadow.material.opacity = 0;
    this.petals.forEach((petal) => {
      petal.scale.setScalar(0.001);
      petal.morphTargetInfluences[0] = 0;
    });
    this.sepals.forEach((sepal) => sepal.scale.setScalar(0.001));
    this.leaves.forEach(({ group }) => group.scale.setScalar(0.001));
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
    const stemGrowth = state.stem;
    this.plant.scale.y = Math.max(0.001, stemGrowth);

    this.leaves.forEach(({ group, start, duration, thorn }) => {
      const progress = ease((time - start) / duration);
      if (thorn) group.scale.setScalar(Math.max(0.001, progress));
      else group.scale.setScalar(Math.max(0.001, progress));
    });

    const budProgress = state.bud;
    this.sepals.forEach((sepal, index) => {
      const reveal = ease((time - 2.0 - index * 0.035) / 0.68);
      sepal.scale.setScalar(Math.max(0.001, reveal));
      sepal.rotation.x = 0.78 + budProgress * 0.48;
    });

    this.petals.forEach((petal) => {
      const reveal = ease((time - petal.userData.start + 0.18) / 0.55);
      const open = ease((time - petal.userData.start) / petal.userData.duration);
      const size = Math.max(0.001, reveal);
      petal.scale.setScalar(size);
      petal.morphTargetInfluences[0] = open;
      const breeze = Math.sin(time * 1.1 + petal.userData.angle * 2.3) * 0.018 * open;
      petal.rotation.z = breeze;
    });

    const bloom = state.glow;
    this.bloomLight.intensity = bloom * 28;
    const wordmarkOpacity = state.name;
    this.wordmark.material.opacity = wordmarkOpacity;
    this.wordmarkShadow.material.opacity = wordmarkOpacity * 0.55;
    if (state.complete && !this.bloomReported) {
      this.bloomReported = true;
      if (typeof this.onBloom === 'function') this.onBloom();
    }

    this.flower.rotation.y = Math.sin(time * 0.28) * 0.045;
    this.plant.rotation.z = Math.sin(time * 0.34) * 0.012;
    this.leaves.forEach(({ group, thorn }) => {
      if (!thorn) group.rotation.x = Math.sin(time * 0.9 + group.position.y) * 0.018;
    });

    this.pointer.x += (this.pointerTarget.x - this.pointer.x) * Math.min(1, delta * 2.2);
    this.pointer.y += (this.pointerTarget.y - this.pointer.y) * Math.min(1, delta * 2.2);
    this.camera.position.x = this.pointer.x * 0.32;
    this.camera.position.y = 0.05 + this.pointer.y * 0.19;
    this.camera.lookAt(0, -0.04, 0);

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
