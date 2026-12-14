import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface BuiltCylinderSegment {
  geometry: THREE.BufferGeometry;
  start: THREE.Vector3;
  tip: THREE.Vector3;
  dir: THREE.Vector3;
  length: number;
  radiusTop: number;
  radiusBottom: number;
  pointAt: (t: number) => THREE.Vector3;
  radiusAt: (t: number) => number;
}

export interface CanopyAnchorSpec {
  width: number;
  height: number;
  center: THREE.Vector3;
  sourceTip: THREE.Vector3;
}

export interface TwistedTreeBuildResult {
  trunkGeometry: THREE.BufferGeometry;
  foliageGeometry: THREE.BufferGeometry;
  segments: {
    seg1: BuiltCylinderSegment;
    seg2: BuiltCylinderSegment;
    seg3: BuiltCylinderSegment;
    limbL: BuiltCylinderSegment;
    limbR: BuiltCylinderSegment;
    limbBack: BuiltCylinderSegment;
  };
  canopies: CanopyAnchorSpec[];
}

export interface CanopyArchSideBuildResult {
  trunk: BuiltCylinderSegment;
  archLimb: BuiltCylinderSegment;
  trunkCrownCenter: THREE.Vector3;
  limbCrownCenter: THREE.Vector3;
}

/**
 * Merges multiple BufferGeometries safely even when parts mix indexed primitives
 * (Cylinder/Cone/Plane) and non-indexed polyhedra (Dodecahedron/Octahedron),
 * or omit optional attributes like uv/normal/color.
 */
export function mergeCompatibleGeometries(
  parts: ReadonlyArray<THREE.BufferGeometry>
): THREE.BufferGeometry {
  const validParts = parts.filter((g) => Boolean(g.attributes.position && g.attributes.position.count > 0));
  if (validParts.length === 0) {
    const empty = new THREE.BufferGeometry();
    empty.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(0), 3));
    empty.computeBoundingBox();
    empty.computeBoundingSphere();
    return empty;
  }

  const hasIndexed = validParts.some((g) => g.index !== null);
  const hasNonIndexed = validParts.some((g) => g.index === null);
  const mustDeindex = hasIndexed && hasNonIndexed;

  const anyHasNormal = validParts.some((g) => Boolean(g.attributes.normal));
  const anyHasUv = validParts.some((g) => Boolean(g.attributes.uv));
  const anyHasColor = validParts.some((g) => Boolean(g.attributes.color));

  const normalized: THREE.BufferGeometry[] = validParts.map((raw) => {
    const g = mustDeindex && raw.index ? raw.toNonIndexed() : raw.clone();
    const vertCount = g.attributes.position.count;

    // Strip non-standard attributes not shared across mixed procedural primitives
    const allowed = new Set<string>(['position']);
    if (anyHasNormal) allowed.add('normal');
    if (anyHasUv) allowed.add('uv');
    if (anyHasColor) allowed.add('color');

    for (const key of Object.keys(g.attributes)) {
      if (!allowed.has(key)) {
        g.deleteAttribute(key);
      }
    }

    if (anyHasNormal && !g.attributes.normal) {
      g.computeVertexNormals();
    }
    if (anyHasUv && !g.attributes.uv) {
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(vertCount * 2), 2));
    }
    if (anyHasColor && !g.attributes.color) {
      const white = new Float32Array(vertCount * 3);
      white.fill(1);
      g.setAttribute('color', new THREE.Float32BufferAttribute(white, 3));
    }

    return g;
  });

  const merged = mergeGeometries(normalized, false);
  for (const temp of normalized) {
    temp.dispose();
  }

  if (!merged) {
    throw new Error('mergeCompatibleGeometries failed to merge normalized geometries');
  }

  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Creates a low-poly cylinder segment whose base pivot sits exactly at `start`
 * and extends along rotated +Y to `tip`.
 */
export function createPivotCylinderSegment(
  start: THREE.Vector3,
  euler: THREE.Euler,
  length: number,
  radiusTop: number,
  radiusBottom: number,
  radialSegments = 6
): BuiltCylinderSegment {
  const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, length, radialSegments);
  // Move bottom cap to local (0, 0, 0) BEFORE rotating so `start` is the true pivot
  geometry.translate(0, length * 0.5, 0);

  const rotMat = new THREE.Matrix4().makeRotationFromEuler(euler);
  geometry.applyMatrix4(rotMat);
  geometry.translate(start.x, start.y, start.z);

  const dir = new THREE.Vector3(0, 1, 0).applyMatrix4(rotMat).normalize();
  const tip = start.clone().addScaledVector(dir, length);

  return {
    geometry,
    start: start.clone(),
    tip,
    dir,
    length,
    radiusTop,
    radiusBottom,
    pointAt: (t: number) => start.clone().addScaledVector(dir, length * t),
    radiusAt: (t: number) => THREE.MathUtils.lerp(radiusBottom, radiusTop, t),
  };
}

/**
 * Returns the exact base pivot for a chained segment so it starts embedded
 * inside the previous segment's top tip without any gap on sharp bends.
 */
export function computeChainedStart(parent: BuiltCylinderSegment, embed = 0.2): THREE.Vector3 {
  return parent.tip.clone().addScaledVector(parent.dir, -embed);
}

/**
 * Returns a branch base inside the parent trunk segment at fraction `t`,
 * recessed inward from the outer bark toward the trunk centerline along `branchDir`.
 */
export function computeBranchStart(
  parent: BuiltCylinderSegment,
  t: number,
  branchEuler: THREE.Euler,
  embedRatio = 0.24
): THREE.Vector3 {
  const branchDir = new THREE.Vector3(0, 1, 0).applyEuler(branchEuler).normalize();
  const center = parent.pointAt(t);
  const parentRadius = parent.radiusAt(t);
  return center.clone().addScaledVector(branchDir, parentRadius * embedRatio);
}

/**
 * Builds crossed PS1 alpha-test foliage planes centered at an arbitrary 3D point.
 */
export function buildCrossedFoliageGeoAt(
  w: number,
  h: number,
  center: THREE.Vector3
): THREE.BufferGeometry {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const c = Math.SQRT1_2;
  const cx = center.x;
  const cy = center.y;
  const cz = center.z;

  const positions = new Float32Array([
    cx - hw * c, cy - hh, cz - hw * c,
    cx + hw * c, cy - hh, cz + hw * c,
    cx + hw * c, cy + hh, cz + hw * c,
    cx - hw * c, cy + hh, cz - hw * c,
    cx - hw * c, cy - hh, cz + hw * c,
    cx + hw * c, cy - hh, cz - hw * c,
    cx + hw * c, cy + hh, cz - hw * c,
    cx - hw * c, cy + hh, cz + hw * c,
  ]);
  const normals = new Float32Array([
    -c, 0.25, c, -c, 0.25, c, -c, 0.25, c, -c, 0.25, c,
    c, 0.25, c, c, 0.25, c, c, 0.25, c, c, 0.25, c,
  ]);
  const uvs = new Float32Array([
    0, 0, 1, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 1, 1, 0, 1,
  ]);
  const indices = [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Builds the tall crooked low-poly PS1 tree with continuous pivot-to-tip trunk segments,
 * solidly embedded limbs, and foliage crowns anchored directly at segment/branch tips.
 */
export function buildTwistedTreeGeometries(): TwistedTreeBuildResult {
  const seg1 = createPivotCylinderSegment(
    new THREE.Vector3(0, 0, 0),
    new THREE.Euler(0.04, 0, 0.16),
    3.8,
    0.45,
    0.78,
    6
  );

  const seg2 = createPivotCylinderSegment(
    computeChainedStart(seg1, 0.22),
    new THREE.Euler(-0.08, 0.55, -0.24),
    3.9,
    0.31,
    0.44,
    6
  );

  const seg3 = createPivotCylinderSegment(
    computeChainedStart(seg2, 0.18),
    new THREE.Euler(0.16, 0.2, 0.28),
    3.8,
    0.16,
    0.3,
    6
  );

  const limbLEuler = new THREE.Euler(0.14, 0.25, 0.88);
  const limbL = createPivotCylinderSegment(
    computeBranchStart(seg2, 0.66, limbLEuler, 0.22),
    limbLEuler,
    2.75,
    0.08,
    0.2,
    5
  );

  const limbREuler = new THREE.Euler(-0.16, -0.45, -0.92);
  const limbR = createPivotCylinderSegment(
    computeBranchStart(seg3, 0.26, limbREuler, 0.22),
    limbREuler,
    2.5,
    0.07,
    0.18,
    5
  );

  const limbBackEuler = new THREE.Euler(-0.68, 0.3, 0.22);
  const limbBack = createPivotCylinderSegment(
    computeBranchStart(seg3, 0.56, limbBackEuler, 0.22),
    limbBackEuler,
    2.1,
    0.06,
    0.14,
    5
  );

  const trunkParts = [
    seg1.geometry,
    seg2.geometry,
    seg3.geometry,
    limbL.geometry,
    limbR.geometry,
    limbBack.geometry,
  ];
  const trunkGeometry = mergeCompatibleGeometries(trunkParts);

  const canopies: CanopyAnchorSpec[] = [
    {
      width: 4.6,
      height: 4.0,
      center: seg3.tip.clone().addScaledVector(seg3.dir, -0.55),
      sourceTip: seg3.tip.clone(),
    },
    {
      width: 2.7,
      height: 2.4,
      center: limbL.tip.clone().addScaledVector(limbL.dir, -0.35),
      sourceTip: limbL.tip.clone(),
    },
    {
      width: 2.5,
      height: 2.2,
      center: limbR.tip.clone().addScaledVector(limbR.dir, -0.32),
      sourceTip: limbR.tip.clone(),
    },
    {
      width: 2.2,
      height: 2.0,
      center: limbBack.tip.clone().addScaledVector(limbBack.dir, -0.3),
      sourceTip: limbBack.tip.clone(),
    },
  ];

  const foliageParts = canopies.map((c) => buildCrossedFoliageGeoAt(c.width, c.height, c.center));
  const foliageGeometry = mergeCompatibleGeometries(foliageParts);
  foliageParts.forEach((f) => f.dispose());

  return {
    trunkGeometry,
    foliageGeometry,
    segments: {
      seg1,
      seg2,
      seg3,
      limbL,
      limbR,
      limbBack,
    },
    canopies,
  };
}

/**
 * Builds one side of a dense forced-landing canopy arch with grounded base,
 * inward-leaning trunk, solidly embedded overhead limb, and tip-anchored foliage centers.
 */
export function buildCanopyArchSide(
  side: -1 | 1,
  groundOffsetY: number
): CanopyArchSideBuildResult {
  const trunkStart = new THREE.Vector3(side * 5.6, groundOffsetY - 0.35, 0);
  const trunk = createPivotCylinderSegment(
    trunkStart,
    new THREE.Euler(0, 0, side * 0.15),
    9.0,
    0.45,
    0.74,
    6
  );

  const limbEuler = new THREE.Euler(side * 0.06, 0, side * 1.12);
  const archLimb = createPivotCylinderSegment(
    computeBranchStart(trunk, 0.86, limbEuler, 0.2),
    limbEuler,
    4.4,
    0.22,
    0.38,
    5
  );

  const trunkCrownCenter = trunk.tip.clone().addScaledVector(trunk.dir, -0.35);
  const limbCrownCenter = archLimb.tip.clone().addScaledVector(archLimb.dir, -0.45);

  return {
    trunk,
    archLimb,
    trunkCrownCenter,
    limbCrownCenter,
  };
}
