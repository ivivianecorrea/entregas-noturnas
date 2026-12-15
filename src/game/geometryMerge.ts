import * as THREE from 'three';
import { mergeCompatibleGeometries } from './treeBuilder';

export interface MergeStaticGroupOptions {
  trackGeo: <T extends THREE.BufferGeometry>(geo: T) => T;
  skipObjects?: ReadonlySet<THREE.Object3D>;
  groundSurfaceSet?: Set<THREE.Object3D>;
  groundSurfaceTargets?: THREE.Object3D[];
}

function hasBlockedAncestorOrUserData(
  obj: THREE.Object3D,
  root: THREE.Object3D,
  skipObjects?: ReadonlySet<THREE.Object3D>
): boolean {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (skipObjects?.has(curr)) return true;
    const ud = curr.userData;
    if (
      ud &&
      (ud.noMerge === true ||
        typeof ud.interactableId === 'string' ||
        ud.shelfSlotIndex !== undefined ||
        ud.orderBoardSlotIndex !== undefined ||
        ud.isHitProxy === true)
    ) {
      return true;
    }
    if (curr === root) break;
    curr = curr.parent;
  }
  return false;
}

/**
 * Merges static non-interactive THREE.Mesh descendants under `rootGroup` by shared material
 * using `mergeGeometries`, cutting dozens/hundreds of static prop draw calls down to ~1 per material.
 * Preserves local-to-root transforms, renderOrder, and updates groundSurfaceTargets if provided.
 */
export function mergeStaticGroupMeshes(
  rootGroup: THREE.Group,
  options: MergeStaticGroupOptions
): number {
  const { trackGeo, skipObjects, groundSurfaceSet, groundSurfaceTargets } = options;

  rootGroup.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(rootGroup.matrixWorld).invert();
  const relMatrix = new THREE.Matrix4();

  interface MergeCandidate {
    mesh: THREE.Mesh;
    material: THREE.Material;
    matrix: THREE.Matrix4;
    isGroundSurface: boolean;
  }

  const buckets = new Map<string, MergeCandidate[]>();

  rootGroup.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    if (child instanceof THREE.InstancedMesh) return;
    if ((child as THREE.Mesh & { isSkinnedMesh?: boolean }).isSkinnedMesh) return;
    if (!child.visible) return;
    if (Array.isArray(child.material)) return;
    const mat = child.material;
    if (!mat || mat.visible === false) return;
    if (hasBlockedAncestorOrUserData(child, rootGroup, skipObjects)) return;
    if (!child.geometry || !child.geometry.attributes.position) return;
    // Skip custom instanced or special shader geometries that rely on per-object matrices/attributes
    if (child.geometry.attributes.aWaterDepth || child.geometry.attributes.aAnchor) return;

    relMatrix.multiplyMatrices(invRoot, child.matrixWorld);
    if (relMatrix.determinant() <= 0) return;

    const isGroundSurface = Boolean(groundSurfaceSet?.has(child));
    const bucketKey = `${mat.uuid}|${child.renderOrder}|${child.castShadow ? 1 : 0}|${child.receiveShadow ? 1 : 0}|${isGroundSurface ? 1 : 0}`;
    let list = buckets.get(bucketKey);
    if (!list) {
      list = [];
      buckets.set(bucketKey, list);
    }
    list.push({
      mesh: child,
      material: mat,
      matrix: relMatrix.clone(),
      isGroundSurface,
    });
  });

  let mergedMeshCount = 0;

  for (const candidates of buckets.values()) {
    if (candidates.length < 2) continue;

    const preparedGeos: THREE.BufferGeometry[] = [];
    for (const item of candidates) {
      const g = item.mesh.geometry.clone();
      g.applyMatrix4(item.matrix);
      preparedGeos.push(g);
    }

    const mergedGeo = trackGeo(mergeCompatibleGeometries(preparedGeos));
    for (const g of preparedGeos) {
      g.dispose();
    }

    const sample = candidates[0];
    const mergedMesh = new THREE.Mesh(mergedGeo, sample.material);
    mergedMesh.renderOrder = sample.mesh.renderOrder;
    mergedMesh.castShadow = sample.mesh.castShadow;
    mergedMesh.receiveShadow = sample.mesh.receiveShadow;

    for (const item of candidates) {
      item.mesh.removeFromParent();
      if (item.isGroundSurface && groundSurfaceTargets) {
        const idx = groundSurfaceTargets.indexOf(item.mesh);
        if (idx !== -1) {
          groundSurfaceTargets.splice(idx, 1);
        }
      }
    }

    rootGroup.add(mergedMesh);
    if (sample.isGroundSurface && groundSurfaceTargets) {
      groundSurfaceTargets.push(mergedMesh);
    }
    mergedMeshCount += candidates.length - 1;
  }

  return mergedMeshCount;
}
