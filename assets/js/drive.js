import * as THREE from '../vendor/three.module.js';

const wheelRadius = .31;
const routeStart = 17;
const routeEnd = -52;
const routeSamples = (routeStart - routeEnd) * 2;
const roadX = z => 5.4 * Math.sin((z - 4) * .107) + 1.45 * Math.sin((z + 8) * .19);
const roadY = z => 1.6 + (routeStart - z) * .067 + .42 * Math.sin(z * .10);
const hill = (x, z, cx, cz, sx, sz, h) =>
  h * Math.exp(-(((x - cx) / sx) ** 2 + ((z - cz) / sz) ** 2));
const mountainElevation = (x, z) =>
  .78 + (-z + 12) * .038 +
  hill(x, z, -14, -15, 7.8, 15, 16) +
  hill(x, z, 15, -37, 9, 17, 21) +
  hill(x, z, -16, -52, 9, 13, 12) +
  hill(x, z, 6, -68, 15, 14, 18) +
  Math.sin(x * .47 + z * .39) * Math.cos(z * .37) * .8;

// Grade a level road bed across the lane and blend its shoulders into the mountain.
function elevation(x, z) {
  const fromRoad = Math.abs(x - roadX(z));
  const slope = THREE.MathUtils.smoothstep(fromRoad, 2.2, 7.4);
  return THREE.MathUtils.lerp(roadY(z), mountainElevation(x, z), slope);
}

function makeTerrain() {
  const geometry = new THREE.PlaneGeometry(82, 113, 76, 102);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0, -26);

  const vertices = geometry.attributes.position;
  const colors = [];
  const coast = new THREE.Color('#214450');
  const ridge = new THREE.Color('#607b9a');
  const summit = new THREE.Color('#dfedf0');

  for (let i = 0; i < vertices.count; i += 1) {
    const x = vertices.getX(i);
    const z = vertices.getZ(i);
    const y = elevation(x, z);
    vertices.setY(i, y);
    const color = y < 11
      ? coast.clone().lerp(ridge, Math.max(0, y / 11))
      : ridge.clone().lerp(summit, Math.min(1, (y - 11) / 11));
    colors.push(color.r, color.g, color.b);
  }

  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93, flatShading: true });
  return new THREE.Mesh(geometry, material);
}

function ribbon(zStart, zEnd, center, halfWidth, color, lift, dashed = false) {
  const vertices = [];
  const faces = [];
  const samplesPerUnit = 4;
  const dashSteps = 2 * samplesPerUnit;
  const samples = Math.round(Math.abs(zEnd - zStart) * samplesPerUnit);
  for (let i = 0; i <= samples; i += 1) {
    const z = zStart + i * (zEnd - zStart) / samples;
    const x = roadX(z) + center;
    vertices.push(x - halfWidth, elevation(x - halfWidth, z) + lift, z);
    vertices.push(x + halfWidth, elevation(x + halfWidth, z) + lift, z);
    if (i && (!dashed || (i - 1) % (2 * dashSteps) < dashSteps)) {
      const k = i * 2;
      faces.push(k - 2, k - 1, k, k - 1, k + 1, k);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: .96 }));
}

function addForest(scene) {
  const pine = new THREE.InstancedMesh(
    new THREE.ConeGeometry(.73, 2.3, 5),
    new THREE.MeshStandardMaterial({ color: '#132d3c', flatShading: true }),
    178,
  );
  const pose = new THREE.Object3D();
  let seed = 82143;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  let count = 0;

  for (let i = 0; i < 360 && count < pine.count; i += 1) {
    const x = (random() - .5) * 56;
    const z = -65 + random() * 85;
    const y = elevation(x, z);
    if (Math.abs(x - roadX(z)) < 2.35 || y > 12.3) continue;
    const scale = .45 + random() * .85;
    pose.position.set(x, y + scale * .85, z);
    pose.scale.set(scale, scale, scale);
    pose.rotation.y = random() * Math.PI;
    pose.updateMatrix();
    pine.setMatrixAt(count, pose.matrix);
    count += 1;
  }

  pine.count = count;
  scene.add(pine);
}

function addCheckpoint(scene, z, color) {
  const x = roadX(z) + 2.15;
  const y = elevation(x, z);
  const gate = new THREE.Group();
  gate.position.set(x, y, z);

  const foot = new THREE.Mesh(
    new THREE.CylinderGeometry(.56, .75, .16, 8),
    new THREE.MeshStandardMaterial({ color: '#142737' }),
  );
  foot.position.y = .08;
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(.065, .12, 2.2, 7),
    new THREE.MeshStandardMaterial({ color: '#accbd7' }),
  );
  post.position.y = 1.1;
  const diamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(.39),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .65 }),
  );
  diamond.position.y = 2.42;
  gate.add(foot, post, diamond);
  scene.add(gate);
  return diamond;
}

function makeCar() {
  const car = new THREE.Group();
  car.rotation.order = 'YXZ';
  const material = (color, roughness = .66) => new THREE.MeshStandardMaterial({ color, roughness });
  const orange = material('#ff9e3d', .38);
  const window = material('#284354', .24);
  const rubber = material('#111823');
  const warmLight = new THREE.MeshBasicMaterial({ color: '#fff1bd' });
  const tailLight = new THREE.MeshBasicMaterial({ color: '#ff633a' });

  function box(size, xyz, surface) {
    const part = new THREE.Mesh(new THREE.BoxGeometry(...size), surface);
    part.position.set(...xyz);
    car.add(part);
  }

  box([1.29, .50, 2.12], [0, .63, 0], orange);
  box([1.08, .44, 1.04], [0, 1.05, .05], window);
  box([1.16, .12, 1.12], [0, 1.3, .08], orange);
  box([1.38, .19, .21], [0, .45, .99], rubber);
  box([1.38, .16, .15], [0, .43, -1.02], rubber);

  const wheels = [];
  for (const x of [-.63, .63]) {
    box([.23, .13, .055], [x * .75, .73, -1.07], warmLight);
    box([.23, .12, .055], [x * .75, .68, 1.07], tailLight);
    for (const z of [-.68, .68]) {
      const wheel = new THREE.Group();
      wheel.position.set(x, .32, z);
      const tyre = new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius, wheelRadius, .24, 16), rubber);
      tyre.rotation.z = Math.PI / 2;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .256, 6), orange);
      hub.rotation.z = Math.PI / 2;
      wheel.add(tyre, hub);
      car.add(wheel);
      wheels.push(wheel);
    }
  }
  return { car, wheels };
}

export function mountDrive(container, onDrive) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.55));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#54758e');
  scene.fog = new THREE.FogExp2('#54758e', .016);
  const camera = new THREE.PerspectiveCamera(47, 1, .1, 150);
  const sky = new THREE.HemisphereLight('#d8eafa', '#34404e', 1.66);
  const sun = new THREE.DirectionalLight('#ffd5ac', 2.1);
  sun.position.set(15, 6, -35);
  scene.add(sky, sun, makeTerrain());
  scene.add(ribbon(24, -61, 0, 1.99, '#787872', .15));
  scene.add(ribbon(24, -61, 0, 1.65, '#33414a', .20));
  scene.add(ribbon(24, -61, 0, .047, '#f5bc72', .23, true));
  for (const edge of [-1.51, 1.51]) scene.add(ribbon(24, -61, edge, .034, '#d4e1db', .23));
  addForest(scene);

  const markers = [addCheckpoint(scene, -10.6, '#95defb'), addCheckpoint(scene, -24.4, '#ffb56a')];
  const { car, wheels } = makeCar();
  scene.add(car);
  let lastValue = 0;
  let lastRender = -Infinity;
  const routeDistances = [0];
  for (let i = 1; i <= routeSamples; i += 1) {
    const z = routeStart - i * .5;
    routeDistances.push(routeDistances[i - 1] + Math.hypot(.5, roadX(z) - roadX(z + .5), roadY(z) - roadY(z + .5)));
  }

  function render(progress, force = false) {
    lastValue = THREE.MathUtils.clamp(progress, 0, 1);
    const now = performance.now();
    if (!force && now - lastRender < 15) return;
    lastRender = now;

    const z = THREE.MathUtils.lerp(routeStart, routeEnd, lastValue);
    const x = roadX(z);
    const y = roadY(z);
    car.position.set(x, y + .20, z);
    const frontX = roadX(z - .7);
    const rearX = roadX(z + .7);
    car.rotation.y = -Math.atan2(frontX - rearX, 1.4);
    car.rotation.x = THREE.MathUtils.clamp(
      Math.atan2(roadY(z - .7) - roadY(z + .7), Math.hypot(frontX - rearX, 1.4)),
      -.16, .16,
    );
    const sample = lastValue * routeSamples;
    const lower = Math.floor(sample);
    const distance = THREE.MathUtils.lerp(routeDistances[lower], routeDistances[Math.ceil(sample)], sample - lower);
    for (const wheel of wheels) wheel.rotation.x = -distance / wheelRadius;
    markers.forEach((marker, index) => {
      marker.rotation.y = lastValue * 18 + index;
    });

    const eyeZ = z + 9.5;
    const eyeX = THREE.MathUtils.lerp(x, roadX(z + 4), .42) + 2.6;
    const eyeY = Math.max(y + 4.4, elevation(eyeX, eyeZ) + 4);
    camera.position.set(eyeX, eyeY, eyeZ);
    const aheadZ = z - 6.5;
    const focusX = THREE.MathUtils.lerp(x, roadX(aheadZ), .32);
    camera.lookAt(focusX, y + 1.75, aheadZ);
    renderer.render(scene, camera);
  }

  function sizeScene() {
    const size = container.getBoundingClientRect();
    if (!size.width || !size.height) return;
    renderer.setSize(size.width, size.height, false);
    camera.aspect = size.width / size.height;
    camera.updateProjectionMatrix();
    render(lastValue, true);
  }

  let drag = null;
  const canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    drag = { x: event.clientX, value: lastValue };
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag) return;
    onDrive(drag.value + (event.clientX - drag.x) / Math.max(1, canvas.clientWidth));
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });

  new ResizeObserver(sizeScene).observe(container);
  sizeScene();
  return render;
}
