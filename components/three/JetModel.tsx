import { Component, useEffect, useMemo, type ReactNode } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import jetUrl from "../../src/assets/models/private_jet_aircraft_v2.glb?url";

export const JET_MODEL_URL = jetUrl;
export const JET_CREASE_ANGLE = Math.PI / 6; // 30 degrees

export interface JetReadyInfo {
  root: THREE.Group;
  leftExhaustLocal: THREE.Vector3;
  rightExhaustLocal: THREE.Vector3;
  leftWingletTipLocal: THREE.Vector3;
  rightWingletTipLocal: THREE.Vector3;
}

export interface WebGLProbeInfo {
  supported: boolean;
  isSoftware: boolean;
}

export function normalizePartName(name: string): string {
  return name.trim().replace(/_/g, " ").replace(/\s+/g, " ").toLowerCase();
}

let cachedWebGLProbe: WebGLProbeInfo | null = null;

export function probeWebGL(): WebGLProbeInfo {
  if (cachedWebGLProbe) return cachedWebGLProbe;
  if (typeof window === "undefined") {
    return { supported: false, isSoftware: false };
  }
  try {
    const canvas = document.createElement("canvas");
    const gl =
      (canvas.getContext("webgl2") as WebGL2RenderingContext | null) ||
      (canvas.getContext("webgl") as WebGLRenderingContext | null);
    if (!gl) {
      cachedWebGLProbe = { supported: false, isSoftware: false };
      return cachedWebGLProbe;
    }
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    const isSoftware = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    cachedWebGLProbe = { supported: true, isSoftware };
    return cachedWebGLProbe;
  } catch {
    cachedWebGLProbe = { supported: false, isSoftware: false };
    return cachedWebGLProbe;
  }
}

function cloneAndUpgradeMaterial(
  source: THREE.Material,
  cache: Map<THREE.Material, THREE.Material>,
  disposables: THREE.Material[],
): THREE.Material {
  const cached = cache.get(source);
  if (cached) return cached;

  const normName = normalizePartName(source.name);
  const isPearl = normName === "pearl white paint";
  const isGold = normName === "satin champagne gold";

  let result: THREE.Material;

  if (isPearl && !(source instanceof THREE.MeshPhysicalMaterial)) {
    const std = source as THREE.MeshStandardMaterial;
    const phys = new THREE.MeshPhysicalMaterial({
      name: std.name,
      color: std.color ? std.color.clone() : new THREE.Color(0xffffff),
      roughness: std.roughness ?? 0.35,
      metalness: std.metalness ?? 0.0,
      emissive: std.emissive ? std.emissive.clone() : new THREE.Color(0x000000),
      emissiveIntensity: std.emissiveIntensity ?? 1,
      opacity: std.opacity,
      transparent: std.transparent,
      alphaTest: std.alphaTest,
      depthTest: std.depthTest,
      depthWrite: std.depthWrite,
      side: std.side,
      envMapIntensity: 1.2,
      clearcoat: 0.6,
      clearcoatRoughness: 0.2,
      flatShading: false,
    });
    phys.needsUpdate = true;
    result = phys;
  } else {
    const cloned = source.clone();
    if ("flatShading" in cloned) {
      (cloned as THREE.MeshStandardMaterial).flatShading = false;
    }
    if ((isPearl || isGold) && "envMapIntensity" in cloned) {
      (cloned as THREE.MeshStandardMaterial).envMapIntensity = 1.2;
    }
    if (isPearl && cloned instanceof THREE.MeshPhysicalMaterial) {
      cloned.clearcoat = 0.6;
      cloned.clearcoatRoughness = 0.2;
    }
    cloned.needsUpdate = true;
    result = cloned;
  }

  cache.set(source, result);
  disposables.push(result);
  return result;
}

interface JetErrorBoundaryProps {
  onError?: (error: Error) => void;
  children: ReactNode;
}

interface JetErrorBoundaryState {
  hasError: boolean;
}

export class JetErrorBoundary extends Component<JetErrorBoundaryProps, JetErrorBoundaryState> {
  state: JetErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): JetErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.warn("[jet] Failed to load 3D jet model:", error.message || error);
    this.props.onError?.(error);
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

export interface JetModelProps {
  length?: number;
  onReady?: (info: JetReadyInfo) => void;
}

export function JetModel({ length = 4.2, onReady }: JetModelProps) {
  const { scene } = useGLTF(JET_MODEL_URL);

  const {
    normalizedRoot,
    leftExhaustLocal,
    rightExhaustLocal,
    leftWingletTipLocal,
    rightWingletTipLocal,
    geometriesToDispose,
    materialsToDispose,
  } = useMemo(() => {
    const clonedScene = scene.clone(true);

    // Hierarchy: inner flips Z-up -> Y-up; orient flips nose from -X -> +X
    const innerGroup = new THREE.Group();
    innerGroup.rotation.set(-Math.PI / 2, 0, 0);
    innerGroup.add(clonedScene);

    const orientGroup = new THREE.Group();
    orientGroup.rotation.set(0, Math.PI, 0);
    orientGroup.add(innerGroup);

    const root = new THREE.Group();
    root.add(orientGroup);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const matCache = new Map<THREE.Material, THREE.Material>();

    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const oldGeometry = mesh.geometry;
        if (oldGeometry) {
          const creased = toCreasedNormals(oldGeometry, JET_CREASE_ANGLE);
          mesh.geometry = creased;
          geometries.push(creased);
          oldGeometry.dispose();
        }

        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) =>
            cloneAndUpgradeMaterial(m, matCache, materials),
          );
        } else if (mesh.material) {
          mesh.material = cloneAndUpgradeMaterial(mesh.material, matCache, materials);
        }

        mesh.frustumCulled = true;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
      }
    });

    root.updateMatrixWorld(true);
    const rawBox = new THREE.Box3().setFromObject(root);
    const rawSize = rawBox.getSize(new THREE.Vector3());
    const rawCenter = rawBox.getCenter(new THREE.Vector3());

    if (rawSize.x < rawSize.y || rawSize.x < rawSize.z) {
      console.warn(
        `[jet] Unexpected normalized bounds: expected X to be longest axis, got (${rawSize.x.toFixed(2)}, ${rawSize.y.toFixed(2)}, ${rawSize.z.toFixed(2)})`,
      );
    }

    const scaleFactor = rawSize.x > 0 ? length / rawSize.x : 1;
    orientGroup.scale.setScalar(scaleFactor);
    orientGroup.position.copy(rawCenter).multiplyScalar(-scaleFactor);
    root.updateMatrixWorld(true);

    let leftExhaustObj: THREE.Object3D | undefined;
    let rightExhaustObj: THREE.Object3D | undefined;
    let leftWingletObj: THREE.Object3D | undefined;
    let rightWingletObj: THREE.Object3D | undefined;

    root.traverse((obj) => {
      const n = normalizePartName(obj.name);
      if (!leftExhaustObj && n === "left exhaust") leftExhaustObj = obj;
      if (!rightExhaustObj && n === "right exhaust") rightExhaustObj = obj;
      if (!leftWingletObj && n === "left gold winglet") leftWingletObj = obj;
      if (!rightWingletObj && n === "right gold winglet") rightWingletObj = obj;
    });

    const fallbackTailX = -length * 0.48;
    const leftEx = new THREE.Vector3(fallbackTailX, 0, -length * 0.043);
    const rightEx = new THREE.Vector3(fallbackTailX, 0, length * 0.043);

    if (leftExhaustObj) {
      const box = new THREE.Box3().setFromObject(leftExhaustObj);
      if (!box.isEmpty()) box.getCenter(leftEx);
    }
    if (rightExhaustObj) {
      const box = new THREE.Box3().setFromObject(rightExhaustObj);
      if (!box.isEmpty()) box.getCenter(rightEx);
    }

    // Winglets: nose +X, up +Y, left wing -Z, right wing +Z
    const leftWingTip = new THREE.Vector3(-length * 0.14, length * 0.08, -length * 0.46);
    const rightWingTip = new THREE.Vector3(-length * 0.14, length * 0.08, length * 0.46);

    if (leftWingletObj) {
      const box = new THREE.Box3().setFromObject(leftWingletObj);
      if (!box.isEmpty()) {
        leftWingTip.set(
          (box.min.x + box.max.x) * 0.5,
          box.max.y,
          box.min.z,
        );
      }
    }
    if (rightWingletObj) {
      const box = new THREE.Box3().setFromObject(rightWingletObj);
      if (!box.isEmpty()) {
        rightWingTip.set(
          (box.min.x + box.max.x) * 0.5,
          box.max.y,
          box.max.z,
        );
      }
    }

    return {
      normalizedRoot: root,
      leftExhaustLocal: leftEx,
      rightExhaustLocal: rightEx,
      leftWingletTipLocal: leftWingTip,
      rightWingletTipLocal: rightWingTip,
      geometriesToDispose: geometries,
      materialsToDispose: materials,
    };
  }, [scene, length]);

  useEffect(() => {
    onReady?.({
      root: normalizedRoot,
      leftExhaustLocal,
      rightExhaustLocal,
      leftWingletTipLocal,
      rightWingletTipLocal,
    });
  }, [
    normalizedRoot,
    leftExhaustLocal,
    rightExhaustLocal,
    leftWingletTipLocal,
    rightWingletTipLocal,
    onReady,
  ]);

  useEffect(() => {
    return () => {
      geometriesToDispose.forEach((geo) => geo.dispose());
      materialsToDispose.forEach((mat) => mat.dispose());
    };
  }, [geometriesToDispose, materialsToDispose]);

  return <primitive object={normalizedRoot} />;
}

useGLTF.preload(JET_MODEL_URL);
