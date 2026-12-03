import * as THREE from './vendor/three.module.js';

const color = (value) => new THREE.MeshStandardMaterial({ color: value, roughness: 0.77 });
const wall = color('#e4d8c4');
const plaster = color('#eee4d2');
const ceiling = new THREE.MeshStandardMaterial({ color: '#eae4d8', emissive: '#c1ad91', emissiveIntensity: 0.45, roughness: 0.85 });
const sageWall = color('#929f87');
const trim = color('#ebe0c8');
const oakEdge = color('#a4764f');
const frame = color('#352d23');
const steel = new THREE.MeshStandardMaterial({ color: '#4f5750', metalness: 0.48, roughness: 0.44 });
const dark = color('#282d26');
const sand = color('#c2a57e');
const moss = color('#73846b');
const green = color('#4d6350');
const terracotta = color('#ad6c4e');
const pale = color('#ded3b7');
const softLight = new THREE.MeshBasicMaterial({ color: '#fff0cf' });
const leafMaterials = ['#48603b', '#5d7548', '#738747', '#395842'].map(color);

let randomState = 98217;
function random() {
  randomState = (randomState * 1664525 + 1013904223) >>> 0;
  return randomState / 4294967296;
}

function paintedTexture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function woodTexture(planks) {
  return paintedTexture(512, 512, (ctx, size) => {
    const boards = planks ? 9 : 1;
    const base = planks ? [186, 147, 107] : [167, 119, 77];
    for (let board = 0; board < boards; board++) {
      const x = board * size / boards;
      const width = size / boards;
      const shade = (random() - 0.5) * 24;
      ctx.fillStyle = `rgb(${base.map((value) => value + shade).join(',')})`;
      ctx.fillRect(x, 0, width + 1, size);
      if (planks) {
        ctx.strokeStyle = '#644b373b';
        ctx.beginPath();
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, size);
        const seam = random() * size;
        ctx.moveTo(x, seam);
        ctx.lineTo(x + width, seam);
        ctx.stroke();
      }
    }
    for (let index = 0; index < 1800; index++) {
      const x = random() * size;
      const y = random() * size;
      ctx.strokeStyle = index % 3 ? '#65381b13' : '#ffeec624';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + random() * 3, y + 42, x + 0.4, y + 8 + random() * 115);
      ctx.stroke();
    }
  });
}

const wood = new THREE.MeshStandardMaterial({ map: woodTexture(false), roughness: 0.69 });
const planks = woodTexture(true);
planks.wrapS = planks.wrapT = THREE.RepeatWrapping;
planks.repeat.set(3, 8);
const flooring = new THREE.MeshStandardMaterial({ map: planks, roughness: 0.85 });
const paper = new THREE.MeshLambertMaterial({ color: '#f7eee1' });
const cube = new THREE.BoxGeometry(1, 1, 1);
const sphere = new THREE.SphereGeometry(1, 20, 12);

function box(parent, mat, x, y, z, width, height, depth, cast = true) {
  const item = new THREE.Mesh(cube, mat);
  item.position.set(x, y, z);
  item.scale.set(width, height, depth);
  item.castShadow = cast;
  item.receiveShadow = true;
  parent.add(item);
  return item;
}

function ball(parent, mat, x, y, z, sx, sy = sx, sz = sx) {
  const item = new THREE.Mesh(sphere, mat);
  item.position.set(x, y, z);
  item.scale.set(sx, sy, sz);
  item.castShadow = true;
  item.receiveShadow = true;
  parent.add(item);
  return item;
}

function cylinder(parent, mat, radiusTop, radiusBottom, height, x, y, z) {
  const item = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 20), mat);
  item.position.set(x, y, z);
  item.castShadow = true;
  item.receiveShadow = true;
  parent.add(item);
  return item;
}

function beam(parent, mat, start, end, radius) {
  const first = new THREE.Vector3(...start);
  const last = new THREE.Vector3(...end);
  const center = first.clone().lerp(last, 0.5);
  const item = cylinder(parent, mat, radius, radius, first.distanceTo(last), center.x, center.y, center.z);
  item.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), last.sub(first).normalize());
  return item;
}

function decal(parent, mat, width, height, x, y, z) {
  const item = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  item.position.set(x, y, z);
  item.receiveShadow = true;
  parent.add(item);
  return item;
}

const shadowMap = paintedTexture(128, 128, (ctx, size) => {
  const gradient = ctx.createRadialGradient(64, 64, 1, 64, 64, 62);
  gradient.addColorStop(0, '#241a11a0');
  gradient.addColorStop(0.38, '#241a1170');
  gradient.addColorStop(1, '#241a1100');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
});
const contactShade = new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false, opacity: 0.62 });
function floorShadow(parent, x, y, z, width, depth) {
  const shadow = decal(parent, contactShade, width, depth, x, y, z);
  shadow.rotation.x = -Math.PI / 2;
}

function plant(parent, x, z, scale, potMat = terracotta, y = 0) {
  const pot = new THREE.Group();
  pot.position.set(x, y, z);
  pot.scale.setScalar(scale);
  parent.add(pot);
  floorShadow(pot, 0, 0.006, 0, 0.95, 0.92);
  cylinder(pot, potMat, 0.26, 0.2, 0.37, 0, 0.19, 0);
  cylinder(pot, potMat, 0.27, 0.27, 0.055, 0, 0.36, 0);
  cylinder(pot, dark, 0.235, 0.235, 0.018, 0, 0.392, 0);
  for (let index = 0; index < 15; index++) {
    const angle = 2.4 * index;
    const spread = 0.13 + random() * 0.38;
    const height = 0.7 + random() * 0.81;
    const end = [Math.cos(angle) * spread, height, Math.sin(angle) * spread];
    beam(pot, green, [0, 0.39, 0], end, 0.007);
    const leaf = ball(pot, leafMaterials[index % leafMaterials.length], ...end, 0.125, 0.245, 0.035);
    leaf.rotation.set(Math.sin(angle) * 0.8, -angle, -Math.cos(angle) * 0.9);
  }
}

function wallSign(parent, x, y, z, title, subtitle, width = 4.25) {
  const texture = paintedTexture(1024, 256, (ctx, canvasWidth) => {
    const font = title.length > 15 ? '600 64px Georgia' : '600 106px Georgia';
    ctx.font = font;
    const titleWidth = Math.min(ctx.measureText(title).width, 756);
    const left = (canvasWidth - titleWidth - 159) / 2;
    ctx.translate(left + 12, subtitle ? 138 : 149);
    ctx.rotate(-0.43);
    ctx.fillStyle = '#557155';
    for (let row = 0; row < 3; row++) {
      const start = row * 9;
      const top = -38 + row * 28;
      const reach = 114 - row * 22;
      ctx.beginPath();
      ctx.moveTo(start, top + 17);
      ctx.quadraticCurveTo(start + 20, top - 18, reach, top);
      ctx.quadraticCurveTo(reach - 23, top + 23, start, top + 17);
      ctx.fill();
    }
    ctx.resetTransform();
    ctx.fillStyle = '#293b2e';
    ctx.font = font;
    ctx.fillText(title, left + 159, subtitle ? 146 : 164, 756);
    if (subtitle) {
      ctx.fillStyle = '#4b624f';
      ctx.font = '600 26px sans-serif';
      ctx.letterSpacing = '5px';
      ctx.fillText(subtitle, left + 159, 200, 740);
    }
  });
  const sign = new THREE.MeshStandardMaterial({ map: texture, transparent: true, roughness: 0.9, depthWrite: false });
  return decal(parent, sign, width, width / 4, x, y, z);
}

function partition(parent, z, material) {
  box(parent, material, -1.72, 1.79, z, 6.26, 3.58, 0.22, false);
  box(parent, material, 4.33, 1.79, z, 1.06, 3.58, 0.22, false);
  box(parent, material, 2.59, 3.15, z, 2.48, 0.86, 0.22, false);
  for (const x of [1.45, 3.75]) box(parent, wood, x, 1.36, z, 0.12, 2.74, 0.42);
  box(parent, wood, 2.6, 2.69, z, 2.4, 0.14, 0.42);
}

function daylight(parent, start, end, height = 2.46) {
  const x = 4.86;
  const center = (start + end) / 2;
  const length = end - start;
  const sill = 0.58;
  const top = sill + height;
  box(parent, plaster, x, sill / 2, center, 0.16, sill, length, false);
  box(parent, plaster, x, (3.57 + top) / 2, center, 0.16, 3.57 - top, length, false);
  box(parent, trim, x - 0.08, sill, center, 0.36, 0.09, length);
  for (const y of [sill, top, sill + height * 0.23]) box(parent, frame, x, y, center, 0.085, 0.045, length);
  const paneCount = Math.ceil(length / 1.42);
  for (let index = 0; index <= paneCount; index++) {
    box(parent, frame, x, sill + height / 2, start + length * index / paneCount, 0.115, height, 0.06);
  }
}

function runner(parent, mat, width, depth, x, z) {
  box(parent, mat, x, 0.014, z, width, 0.026, depth, false);
}

function reception(scene) {
  const room = new THREE.Group();
  room.name = 'Recepción';
  scene.add(room);
  partition(room, 0.85, wall);
  box(room, plaster, -0.88, 2.02, 0.99, 4.37, 2.53, 0.045, false);
  box(room, trim, -0.88, 3.24, 1.025, 4.39, 0.045, 0.035, false);
  for (let index = 0; index < 13; index++) {
    box(room, wood, -4.73 + index * 0.13, 1.78, 1.04, 0.08, 3.54, 0.11);
  }
  const logo = wallSign(room, -0.99, 2.47, 1.026, 'FisiOpteryx');

  const desk = new THREE.Group();
  desk.position.set(-0.72, 0, 2.59);
  room.add(desk);
  floorShadow(desk, 0, 0.007, 0, 3.8, 1.85);
  box(desk, dark, 0, 0.095, 0, 2.78, 0.18, 0.78);
  box(desk, oakEdge, 0, 0.64, 0, 2.97, 0.95, 0.86);
  for (let index = 0; index < 39; index++) {
    box(desk, wood, -1.44 + index * 0.076, 0.62, 0.449, 0.046, 0.9, 0.04, false);
  }
  box(desk, pale, 0, 1.13, 0, 3.09, 0.1, 0.99);
  box(desk, softLight, 0, 0.19, 0.413, 2.72, 0.022, 0.017, false);
  box(desk, dark, 0.52, 1.21, -0.1, 0.3, 0.035, 0.22);
  box(desk, steel, 0.52, 1.33, -0.15, 0.047, 0.23, 0.045);
  box(desk, dark, 0.52, 1.47, -0.15, 0.53, 0.32, 0.048).rotation.y = -0.19;
  box(desk, paper, -0.55, 1.196, 0.23, 0.34, 0.018, 0.24).rotation.y = 0.14;
  plant(desk, -1.15, -0.03, 0.28, moss, 1.185);

  for (const x of [-1.88, 0.42]) {
    beam(room, frame, [x, 3.53, 2.27], [x, 2.91, 2.27], 0.009);
    cylinder(room, wood, 0.09, 0.24, 0.145, x, 2.92, 2.27);
    ball(room, softLight, x, 2.844, 2.27, 0.177, 0.026, 0.177);
  }

  runner(room, sand, 2.75, 1.75, -3.28, 5.21);
  for (const z of [4.89, 5.95]) {
    box(room, wood, -4.0, 0.26, z, 0.74, 0.16, 0.78);
    box(room, moss, -4, 0.44, z, 0.78, 0.25, 0.84);
    box(room, moss, -4.37, 0.64, z, 0.21, 0.43, 0.84);
  }
  cylinder(room, oakEdge, 0.22, 0.25, 0.42, -3.3, 0.21, 5.84);
  cylinder(room, pale, 0.34, 0.34, 0.052, -3.3, 0.44, 5.84);
  box(room, paper, -3.31, 0.475, 5.85, 0.24, 0.018, 0.15).rotation.y = 0.4;
  plant(room, -3.28, 1.68, 1.32, terracotta);
  plant(room, 3.96, 3.64, 1.44, moss);
  daylight(room, 0.96, 8.94);
  return logo;
}

function assessmentPoster() {
  const map = paintedTexture(320, 440, (ctx, width, height) => {
    ctx.fillStyle = '#f1e7d4';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#7b8b70';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(161, 225, 105, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#344b37';
    ctx.font = '22px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText('Movimiento', 160, 66);
    ctx.strokeStyle = '#344b37';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(165, 141, 15, 0, Math.PI * 2);
    ctx.moveTo(155, 175);
    ctx.lineTo(142, 230);
    ctx.lineTo(182, 258);
    ctx.lineTo(204, 304);
    ctx.moveTo(141, 231);
    ctx.lineTo(115, 274);
    ctx.lineTo(89, 321);
    ctx.moveTo(102, 213);
    ctx.lineTo(155, 176);
    ctx.lineTo(207, 208);
    ctx.stroke();
  });
  return new THREE.MeshStandardMaterial({ map });
}

function assessment(scene) {
  const room = new THREE.Group();
  room.name = 'Sala de valoración';
  scene.add(room);
  partition(room, -6.35, sageWall);
  box(room, sageWall, -2.62, 0.57, -6.2, 4.06, 1.14, 0.03, false);
  box(room, trim, -2.64, 1.14, -6.19, 4.09, 0.05, 0.06, false);
  box(room, wood, -2.64, 0.42, -5.91, 2.98, 0.72, 0.5);
  box(room, pale, -2.64, 0.8, -5.91, 3.05, 0.06, 0.59);
  for (const x of [-3.53, -2.63, -1.73]) {
    box(room, oakEdge, x, 0.44, -5.645, 0.82, 0.54, 0.03);
    box(room, frame, x, 0.59, -5.622, 0.17, 0.026, 0.018);
  }
  box(room, frame, -2.35, 2.09, -6.205, 0.88, 1.19, 0.028, false);
  decal(room, assessmentPoster(), 0.82, 1.13, -2.35, 2.09, -6.185);
  plant(room, -3.57, -5.87, 0.46, paper, 0.84);

  const couch = new THREE.Group();
  couch.position.set(-0.65, 0, -3.98);
  couch.rotation.y = -0.12;
  room.add(couch);
  floorShadow(couch, 0, 0.006, 0, 3.25, 1.65);
  for (const x of [-1.01, 0.87]) {
    for (const z of [-0.29, 0.29]) {
      box(couch, steel, x, 0.39, z, 0.078, 0.75, 0.08);
      box(couch, dark, x, 0.04, z, 0.16, 0.075, 0.14);
    }
    box(couch, steel, x, 0.21, 0, 0.075, 0.075, 0.67);
  }
  box(couch, wood, 0, 0.72, 0, 2.53, 0.105, 0.85);
  box(couch, green, 0.35, 0.838, 0, 1.78, 0.16, 0.88);
  const head = box(couch, moss, -0.95, 0.934, 0, 0.74, 0.16, 0.87);
  head.rotation.z = -0.27;
  box(couch, pale, 0.49, 0.931, 0.04, 0.53, 0.03, 0.46);
  cylinder(couch, paper, 0.096, 0.096, 0.58, 0.66, 1.004, 0.01).rotation.x = Math.PI / 2;
  cylinder(room, steel, 0.039, 0.039, 0.53, 0.88, 0.28, -5.05);
  cylinder(room, green, 0.26, 0.26, 0.092, 0.88, 0.57, -5.05);
  cylinder(room, dark, 0.19, 0.24, 0.065, 0.88, 0.045, -5.05);
  plant(room, 4.07, -4.78, 1.28, terracotta);
  daylight(room, -6.27, 0.73);
}

function parallelBars(room, x, z) {
  runner(room, green, 1.82, 4.28, x, z);
  for (const dx of [-0.64, 0.64]) {
    for (const dz of [-1.63, 1.63]) {
      box(room, steel, x + dx, 0.05, z + dz, 0.42, 0.09, 0.27);
      beam(room, steel, [x + dx, 0.08, z + dz], [x + dx, 0.99, z + dz], 0.048);
    }
    beam(room, wood, [x + dx, 1.02, z - 2.03], [x + dx, 1.02, z + 2.03], 0.059);
  }
}

function wallBars(room, x, z) {
  for (const dx of [-0.61, 0.61]) box(room, wood, x + dx, 1.54, z, 0.094, 2.4, 0.2);
  for (let rung = 0; rung < 13; rung++) {
    const height = 0.495 + rung * 0.171;
    beam(room, wood, [x - 0.62, height, z + 0.1], [x + 0.62, height, z + 0.1], 0.026);
  }
  for (const [dx, mat, length] of [[-0.24, terracotta, 0.88], [0.06, green, 1.03], [0.3, sand, 0.76]]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.014, 8, 24), mat);
    band.position.set(x + dx, 1.88, z + 0.19);
    band.scale.set(0.53, length * 3.9, 1);
    room.add(band);
  }
}

function gym(scene) {
  const room = new THREE.Group();
  room.name = 'Gimnasio terapéutico';
  scene.add(room);
  box(room, sageWall, 0, 1.78, -17.15, 9.68, 3.56, 0.16, false);
  box(room, trim, 0, 0.14, -17.049, 9.65, 0.11, 0.04, false);
  for (let index = 0; index < 10; index++) box(room, wood, -4.76 + index * 0.13, 1.77, -17.02, 0.072, 3.53, 0.07);
  box(room, plaster, 1.05, 2.55, -17.045, 3.85, 1.31, 0.025, false);
  wallSign(room, 1.05, 2.55, -17.028, 'Gimnasio terapéutico', 'FISIOPTERYX', 3.83);
  daylight(room, -17.06, -6.45, 2.56);

  parallelBars(room, -0.55, -12.18);
  wallBars(room, -2.49, -16.87);
  runner(room, terracotta, 1.04, 2.06, -3.36, -11.43);
  runner(room, moss, 1.04, 2.06, -3.36, -14.09);
  cylinder(room, paper, 0.15, 0.15, 0.43, -3.44, 0.16, -12.46).rotation.z = Math.PI / 2;
  ball(room, moss, 2.63, 0.48, -15.73, 0.48);
  ball(room, terracotta, 3.39, 0.35, -15.38, 0.35);
  floorShadow(room, 2.63, 0.007, -15.73, 1.18, 1.11);
  floorShadow(room, 3.39, 0.007, -15.38, 0.85, 0.87);
  box(room, wood, 3.45, 0.2, -13.49, 1.14, 0.36, 0.56);
  box(room, oakEdge, 3.45, 0.41, -13.49, 1.17, 0.075, 0.6);
  for (const [x, scale] of [[3.05, 0.09], [3.34, 0.11], [3.69, 0.14]]) {
    const y = 0.45 + scale;
    beam(room, steel, [x, y, -13.65], [x, y, -13.34], 0.023);
    cylinder(room, dark, scale, scale, 0.085, x, y, -13.65).rotation.x = Math.PI / 2;
    cylinder(room, dark, scale, scale, 0.085, x, y, -13.34).rotation.x = Math.PI / 2;
  }
  plant(room, -3.93, -15.87, 1.43, paper);
  plant(room, 4.04, -16.42, 1.52, terracotta);
  for (const z of [-10.3, -14.0]) {
    box(room, frame, -0.32, 3.42, z, 4.36, 0.07, 0.087);
    box(room, softLight, -0.32, 3.38, z, 4.24, 0.021, 0.064, false);
  }
}

function landscaping(scene) {
  const lawn = color('#9fa982');
  const ridge = color('#97ac96');
  box(scene, lawn, 10.5, -0.24, -3.35, 12, 0.36, 38, false);
  for (let index = 0; index < 17; index++) {
    const z = 9 - index * 1.63;
    const x = 6.6 + random() * 3.8;
    const height = 1.3 + random() * 2.4;
    cylinder(scene, oakEdge, 0.033, 0.09, height, x, height / 2, z);
    for (let branch = 0; branch < 4; branch++) {
      const angle = branch * 1.9;
      ball(scene, leafMaterials[index % 4], x + Math.cos(angle) * 0.55, height + branch * 0.2, z + Math.sin(angle) * 0.36, 0.76, 0.79, 0.8);
    }
  }
  for (const z of [-19, -9, 2, 13]) ball(scene, ridge, 24, -1.1, z, 9, 4.1, 9);
}

const shots = [
  { at: -1, position: [-0.99, 2.47, 5.0], target: [-0.99, 2.47, 1.026], fov: 46 },
  { at: 0, position: [0.51, 1.83, 7.68], target: [-0.15, 1.83, 2.14], fov: 55 },
  { at: 1, position: [0.85, 1.74, 5.67], target: [-0.62, 1.39, 2.38], fov: 53 },
  { at: 1.30, position: [2.46, 1.72, 3.63], target: [2.21, 1.62, -1.16], fov: 57 },
  { at: 1.58, position: [2.59, 1.71, 0.67], target: [1.01, 1.3, -3.39], fov: 57 },
  { at: 2, position: [2.11, 1.7, -1.71], target: [-0.64, 1.25, -4.36], fov: 55 },
  { at: 2.34, position: [2.57, 1.73, -4.29], target: [2.15, 1.53, -8.26], fov: 57 },
  { at: 2.56, position: [2.62, 1.75, -6.51], target: [0.78, 1.48, -11.27], fov: 57 },
  { at: 3, position: [0.25, 1.82, -8.03], target: [0.9, 1.36, -14.37], fov: 58 },
  { at: 4, position: [0.06, 1.92, -9.08], target: [0.97, 1.41, -14.63], fov: 61 },
];

function director(scene, x, y, z, target, intensity, span) {
  const light = new THREE.DirectionalLight('#fff0d7', intensity);
  light.position.set(x, y, z);
  light.target.position.set(...target);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  Object.assign(light.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 0.25, far: 28 });
  light.shadow.normalBias = 0.027;
  light.shadow.bias = -0.0003;
  scene.add(light, light.target);
}

export function buildClinic(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e1e7dd');
  scene.add(new THREE.HemisphereLight('#fff6e4', '#8c7b60', 2.03));
  director(scene, 7.8, 6.0, 1.5, [0, 0, 0.2], 1.45, 8.5);
  const fill = new THREE.DirectionalLight('#e5eddd', 0.58);
  fill.position.set(-3, 6, -12);
  scene.add(fill);

  const floor = decal(scene, flooring, 9.74, 26.21, 0, 0, -4.08);
  floor.rotation.x = -Math.PI / 2;
  box(scene, ceiling, 0, 3.63, -4.08, 9.86, 0.14, 26.21, false);
  box(scene, plaster, -4.91, 1.8, -4.08, 0.18, 3.6, 26.21, false);
  box(scene, plaster, 0, 1.8, 9.01, 9.8, 3.6, 0.16, false);
  box(scene, trim, -4.802, 0.11, -4.08, 0.07, 0.12, 26.21, false);
  landscaping(scene);
  const logo = reception(scene);
  assessment(scene);
  gym(scene);
  // The opening reveals the room around the same sign mounted on the wall.
  const openingWall = decal(scene, new THREE.MeshBasicMaterial({
    color: '#e8decb', transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  }), 250, 250, -0.99, 2.47, 1.022);
  openingWall.renderOrder = 10;

  const positionPath = new THREE.CatmullRomCurve3(shots.map((shot) => new THREE.Vector3(...shot.position)));
  const targetPath = new THREE.CatmullRomCurve3(shots.map((shot) => new THREE.Vector3(...shot.target)));
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 70);
  const aim = new THREE.Vector3();

  function resize() {
    const width = host.clientWidth;
    const height = host.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.65));
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(height, 1);
    camera.updateProjectionMatrix();
  }

  function render(progress) {
    const next = shots.findIndex((shot) => shot.at > progress);
    const upper = next < 0 ? shots.length - 1 : Math.max(1, next);
    const a = shots[upper - 1];
    const b = shots[upper];
    const mix = THREE.MathUtils.clamp((progress - a.at) / (b.at - a.at), 0, 1);
    const point = (upper - 1 + mix) / (shots.length - 1);
    positionPath.getPoint(point, camera.position);
    targetPath.getPoint(point, aim);
    const portrait = THREE.MathUtils.clamp((1.15 - camera.aspect) / 0.7, 0, 1);
    const closeFocus = Math.pow(Math.max(0, -progress), 1.6);
    if (closeFocus > 0) {
      const openingFov = THREE.MathUtils.degToRad(shots[0].fov + 43 * portrait);
      const framingWidth = 5.7 - 1.1 * portrait;
      const distance = framingWidth / (2 * Math.tan(openingFov / 2) * camera.aspect);
      camera.position.z += closeFocus * (logo.position.z + distance - shots[0].position[2]);
    }
    const receptionView = Math.max(0, 1 - Math.abs(progress));
    aim.x -= 0.5 * portrait * receptionView;
    camera.lookAt(aim);
    camera.fov = THREE.MathUtils.lerp(a.fov, b.fov, mix) + (16 + 27 * closeFocus + 6 * receptionView) * portrait;
    camera.updateProjectionMatrix();
    const wallOpacity = THREE.MathUtils.clamp(1 - (progress + 1) * 3.8, 0, 1);
    openingWall.visible = wallOpacity > 0;
    openingWall.material.opacity = wallOpacity;
    logo.renderOrder = openingWall.visible ? 11 : 0;
    logo.material.depthTest = !openingWall.visible;
    renderer.render(scene, camera);
  }

  host.appendChild(renderer.domElement);
  resize();
  return { render, resize, canvas: renderer.domElement };
}
