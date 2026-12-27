// Compact vertex buffers. No scene code in here.
import * as THREE from 'three';

// The page's own copy is dropped once the graphics card has the data.
const release = function () { this.array = null; };
export function onCard(geometry) {
  for (const a of [...Object.values(geometry.attributes), geometry.index]) if (a) (a.isInterleavedBufferAttribute ? a.data : a).onUpload(release);
  return geometry;
}

// Landmark triangles, optionally only those listed in `faces`. A quad arrives as two triangles
// with six corners; equal corners of neighbouring triangles are stored once.
// 28 bytes a vertex: position, wall coordinates, colour, and the normal with the surface kind.
export function packLandmark({ pos, col, mat }, faces) {
  const count = faces ? faces.length : pos.length / 9, P = new Float32Array(count * 9), W = new Float32Array(count * 6), C = new Uint8Array(count * 12), N = new Int8Array(count * 12), X = new Uint32Array(count * 3);
  const before = [-1, -1, -1], now = [0, 0, 0]; let n = 0;
  for (let q = 0; q < count; q++) {
    const s = (faces ? faces[q] : q) * 9, ax = pos[s + 3] - pos[s], ay = pos[s + 4] - pos[s + 1], az = pos[s + 5] - pos[s + 2], bx = pos[s + 6] - pos[s], by = pos[s + 7] - pos[s + 1], bz = pos[s + 8] - pos[s + 2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = 127 / (Math.hypot(nx, ny, nz) || 1); nx = Math.round(nx * l); ny = Math.round(ny * l); nz = Math.round(nz * l);
    for (let j = 0; j < 3; j++) {
      const i = s + j * 3, r = Math.min(255, col[i] * 255 + .5) | 0, g = Math.min(255, col[i + 1] * 255 + .5) | 0, b = Math.min(255, col[i + 2] * 255 + .5) | 0, kind = mat[i];
      let v = -1;
      for (const o of before) if (o >= 0 && P[o * 3] === pos[i] && P[o * 3 + 1] === pos[i + 1] && P[o * 3 + 2] === pos[i + 2] && W[o * 2] === mat[i + 1] && W[o * 2 + 1] === mat[i + 2] && N[o * 4] === nx && N[o * 4 + 1] === ny && N[o * 4 + 2] === nz && N[o * 4 + 3] === kind && C[o * 4] === r && C[o * 4 + 1] === g && C[o * 4 + 2] === b) { v = o; break; }
      if (v < 0) { v = n++; P[v * 3] = pos[i]; P[v * 3 + 1] = pos[i + 1]; P[v * 3 + 2] = pos[i + 2]; W[v * 2] = mat[i + 1]; W[v * 2 + 1] = mat[i + 2]; N[v * 4] = nx; N[v * 4 + 1] = ny; N[v * 4 + 2] = nz; N[v * 4 + 3] = kind; C[v * 4] = r; C[v * 4 + 1] = g; C[v * 4 + 2] = b; }
      X[q * 3 + j] = now[j] = v;
    }
    before[0] = now[0]; before[1] = now[1]; before[2] = now[2];
  }
  const geometry = new THREE.BufferGeometry(), normal = new THREE.InterleavedBuffer(N.slice(0, n * 4), 4);
  geometry.setAttribute('position', new THREE.BufferAttribute(P.slice(0, n * 3), 3));
  geometry.setAttribute('aW', new THREE.BufferAttribute(W.slice(0, n * 2), 2));
  geometry.setAttribute('color', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(C.slice(0, n * 4), 4), 3, 0, true));
  geometry.setAttribute('normal', new THREE.InterleavedBufferAttribute(normal, 3, 0, true));
  geometry.setAttribute('aK', new THREE.InterleavedBufferAttribute(normal, 1, 3, false));
  geometry.setIndex(new THREE.BufferAttribute(n > 65535 ? X : new Uint16Array(X), 1));
  geometry.computeBoundingSphere();
  return onCard(geometry);
}

// The same model split into square cells, so that only the parts in view are drawn.
export function landmarkCells(model, size) {
  const { pos } = model, cells = new Map();
  for (let q = 0, i = 0; i < pos.length; q++, i += 9) {
    const key = Math.floor(pos[i] / size) * 1000 + Math.floor(pos[i + 2] / size);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(q);
  }
  return [...cells.values()].map(faces => packLandmark(model, faces));
}

// Road surfaces, 28 bytes a vertex: position with the metres along the road,
// then across, end distance, tunnel darkness and width, then the normal with the kind.
export function packRoad(d) {
  const n = d.pos.length / 3, smooth = new THREE.BufferGeometry();
  smooth.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); smooth.setIndex(new THREE.BufferAttribute(d.idx, 1)); smooth.computeVertexNormals();
  const src = smooth.attributes.normal.array, P = new Float32Array(n * 4), R = new Int16Array(n * 4), N = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const a = i * 4, b = i * 3;
    P[a] = d.pos[b]; P[a + 1] = d.pos[b + 1]; P[a + 2] = d.pos[b + 2]; P[a + 3] = d.inf[a + 2];
    R[a] = Math.round(d.inf[a] * 1024); R[a + 1] = Math.round(Math.min(120, d.inf[a + 3]) * 256); R[a + 2] = Math.round(d.siz[i * 2 + 1] * 1024); R[a + 3] = Math.round(d.siz[i * 2] * 256);
    for (let j = 0; j < 3; j++) N[a + j] = Math.round(src[b + j] * 127);
    N[a + 3] = Math.round(d.inf[a + 1]);
  }
  const geometry = new THREE.BufferGeometry(), position = new THREE.InterleavedBuffer(P, 4), normal = new THREE.InterleavedBuffer(N, 4);
  geometry.setAttribute('position', new THREE.InterleavedBufferAttribute(position, 3, 0));
  geometry.setAttribute('aL', new THREE.InterleavedBufferAttribute(position, 1, 3));
  geometry.setAttribute('aR', new THREE.BufferAttribute(R, 4));
  geometry.setAttribute('normal', new THREE.InterleavedBufferAttribute(normal, 3, 0, true));
  geometry.setAttribute('aK', new THREE.InterleavedBufferAttribute(normal, 1, 3, false));
  geometry.setIndex(new THREE.BufferAttribute(d.idx, 1)); geometry.computeBoundingSphere();
  return onCard(geometry);
}
