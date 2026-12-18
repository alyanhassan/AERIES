import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, Preload, Trail } from "@react-three/drei";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  JetErrorBoundary,
  JetModel,
  probeWebGL,
  type JetReadyInfo,
} from "@/components/three/JetModel";
import {
  hasPreloaderRevealed,
  isGpuWarmupComplete,
  markGpuWarmupComplete,
  subscribePreloaderReveal,
} from "@/lib/preload";

gsap.registerPlugin(ScrollTrigger);

const MODEL_LENGTH = 4.2; // final length in scene units

const DESKTOP_PATH_POINTS: [number, number, number][] = [
  [-7.4, -2.55, 3.6],
  [-2.8, -2.05, 1.4],
  [2.4, -0.95, -2.2],
  [5.2, 1.45, -5.8],
  [7.4, 3.35, -9.8],
];

const MOBILE_PATH_POINTS: [number, number, number][] = [
  [-2.35, -2.35, -1.2],
  [-0.85, -1.95, -2.8],
  [0.8, -0.8, -5.2],
  [1.7, 1.55, -8.0],
  [2.4, 3.1, -10.8],
];

const REDUCED_MOTION_PROGRESS = 0.78;
const MAX_BANK_RADIANS = THREE.MathUtils.degToRad(25);
const MAX_CLIMB_PITCH_RADIANS = THREE.MathUtils.degToRad(7);

// Pre-allocated scratch math helpers (zero allocations inside useFrame)
const _xAxis = new THREE.Vector3(1, 0, 0);
const _zAxis = new THREE.Vector3(0, 0, 1);
const _pos = new THREE.Vector3();
const _tangent = new THREE.Vector3();
const _tanPrev = new THREE.Vector3();
const _tanNext = new THREE.Vector3();
const _curveDelta = new THREE.Vector3();
const _qHeading = new THREE.Quaternion();
const _qRoll = new THREE.Quaternion();
const _qPitch = new THREE.Quaternion();
const _qTarget = new THREE.Quaternion();
const _worldTmp = new THREE.Vector3();

interface JetActorProps {
  progressRef: RefObject<number>;
  isMobile: boolean;
  reducedMotion: boolean;
  onWarmupDone: () => void;
}

function JetActor({ progressRef, isMobile, reducedMotion, onWarmupDone }: JetActorProps) {
  const { gl, scene, camera } = useThree();
  const jetGroupRef = useRef<THREE.Group>(null);
  const leftExhaustAnchorRef = useRef<THREE.Mesh>(null!);
  const rightExhaustAnchorRef = useRef<THREE.Mesh>(null!);
  const compiledRef = useRef(false);
  const warmedFrameRef = useRef(false);

  const [exhaustLocal, setExhaustLocal] = useState<{
    left: THREE.Vector3;
    right: THREE.Vector3;
  }>(() => ({
    left: new THREE.Vector3(-MODEL_LENGTH * 0.48, 0, -0.18),
    right: new THREE.Vector3(-MODEL_LENGTH * 0.48, 0, 0.18),
  }));

  const curve = useMemo(() => {
    const pts = (isMobile ? MOBILE_PATH_POINTS : DESKTOP_PATH_POINTS).map(
      ([x, y, z]) => new THREE.Vector3(x, y, z),
    );
    return new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.5);
  }, [isMobile]);

  const handleModelReady = useCallback(
    (info: JetReadyInfo) => {
      setExhaustLocal({
        left: info.leftExhaustLocal,
        right: info.rightExhaustLocal,
      });
      if (!compiledRef.current) {
        compiledRef.current = true;
        try {
          gl.compile(scene, camera);
        } catch {
          // Non-fatal if browser defers compile
        }
      }
      if (reducedMotion && !warmedFrameRef.current) {
        warmedFrameRef.current = true;
        requestAnimationFrame(() => {
          onWarmupDone();
        });
      }
    },
    [gl, scene, camera, reducedMotion, onWarmupDone],
  );

  const evaluatePose = (
    t: number,
    elapsed: number,
    delta: number,
    snap: boolean,
  ) => {
    const jet = jetGroupRef.current;
    if (!jet) return;

    const clamped = THREE.MathUtils.clamp(t, 0, 1);
    curve.getPointAt(clamped, _pos);
    curve.getTangentAt(clamped, _tangent).normalize();

    const floatY = reducedMotion ? 0 : Math.sin(elapsed * 1.35) * 0.065;
    const floatRoll = reducedMotion ? 0 : Math.sin(elapsed * 0.9) * 0.028;

    jet.position.set(_pos.x, _pos.y + floatY, _pos.z);

    _qHeading.setFromUnitVectors(_xAxis, _tangent);

    const sampleStep = 0.03;
    curve.getTangentAt(Math.max(0, clamped - sampleStep), _tanPrev).normalize();
    curve.getTangentAt(Math.min(1, clamped + sampleStep), _tanNext).normalize();
    _curveDelta.subVectors(_tanNext, _tanPrev);
    const turnSignal = _tanPrev.z * _tanNext.x - _tanPrev.x * _tanNext.z + _curveDelta.y * 0.45;
    const bankAngle =
      THREE.MathUtils.clamp(turnSignal * 2.2, -MAX_BANK_RADIANS, MAX_BANK_RADIANS) +
      floatRoll;

    const climbPitch =
      THREE.MathUtils.clamp(_tangent.y, -0.35, 1) * MAX_CLIMB_PITCH_RADIANS;

    _qRoll.setFromAxisAngle(_tangent, bankAngle);
    _qPitch.setFromAxisAngle(_zAxis, climbPitch);
    _qTarget.copy(_qRoll).multiply(_qHeading).multiply(_qPitch).normalize();

    if (snap) {
      jet.quaternion.copy(_qTarget);
    } else {
      const alpha = 1 - Math.exp(-8 * Math.min(delta, 0.05));
      jet.quaternion.slerp(_qTarget, alpha);
    }

    jet.updateMatrixWorld(true);

    if (leftExhaustAnchorRef.current) {
      _worldTmp.copy(exhaustLocal.left).applyMatrix4(jet.matrixWorld);
      leftExhaustAnchorRef.current.position.copy(_worldTmp);
    }
    if (rightExhaustAnchorRef.current) {
      _worldTmp.copy(exhaustLocal.right).applyMatrix4(jet.matrixWorld);
      rightExhaustAnchorRef.current.position.copy(_worldTmp);
    }
  };

  useLayoutEffect(() => {
    const initialT = reducedMotion ? REDUCED_MOTION_PROGRESS : progressRef.current;
    evaluatePose(initialT, 0, 0, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [curve, reducedMotion, exhaustLocal]);

  useFrame((state, delta) => {
    if (!reducedMotion) {
      evaluatePose(progressRef.current, state.clock.elapsedTime, delta, false);
    }
    if (compiledRef.current && !warmedFrameRef.current) {
      warmedFrameRef.current = true;
      requestAnimationFrame(() => {
        onWarmupDone();
      });
    }
  });

  const trailLength = isMobile ? 7 : 12;

  return (
    <>
      <group ref={jetGroupRef}>
        <JetModel length={MODEL_LENGTH} onReady={handleModelReady} />
      </group>

      {/* Scene-space anchor meshes synced to exact exhaust world positions */}
      <mesh ref={leftExhaustAnchorRef} />
      <mesh ref={rightExhaustAnchorRef} />

      {!reducedMotion && (
        <>
          <Trail
            target={leftExhaustAnchorRef}
            width={0.14}
            length={trailLength}
            color="#F4EFE6"
            decay={1.2}
            stride={0.004}
            attenuation={(t) => t * t}
          />
          <Trail
            target={rightExhaustAnchorRef}
            width={0.14}
            length={trailLength}
            color="#F4EFE6"
            decay={1.2}
            stride={0.004}
            attenuation={(t) => t * t}
          />
        </>
      )}
    </>
  );
}

export interface JetFlightProps {
  progressRef: RefObject<number>;
  inView: boolean;
}

export function JetFlight({ progressRef, inView }: JetFlightProps) {
  const [webglInfo] = useState(() => probeWebGL());
  const [contextLost, setContextLost] = useState(false);
  const [warmed, setWarmed] = useState(() => isGpuWarmupComplete());
  const [revealed, setRevealed] = useState(() => hasPreloaderRevealed());
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : false,
  );
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );

  useEffect(() => {
    if (!webglInfo.supported) {
      markGpuWarmupComplete();
    }
  }, [webglInfo.supported]);

  useEffect(() => {
    const unsub = subscribePreloaderReveal(() => setRevealed(true));
    const fallbackTimer = window.setTimeout(() => setRevealed(true), 11000);
    return () => {
      unsub();
      window.clearTimeout(fallbackTimer);
    };
  }, []);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = () => setReducedMotion(mq.matches);

    window.addEventListener("resize", onResize, { passive: true });
    mq.addEventListener("change", onMotionChange);
    return () => {
      window.removeEventListener("resize", onResize);
      mq.removeEventListener("change", onMotionChange);
    };
  }, []);

  const handleWarmupDone = useCallback(() => {
    setWarmed(true);
    markGpuWarmupComplete();
  }, []);

  const handleModelError = useCallback(() => {
    setWarmed(true);
    markGpuWarmupComplete();
  }, []);

  if (!webglInfo.supported || contextLost) {
    return null;
  }

  const dpr: number | [number, number] = webglInfo.isSoftware
    ? 1
    : isMobile
      ? 1.25
      : [1, 1.75];

  return (
    <div
      aria-hidden="true"
      style={{
        visibility: revealed || inView ? "visible" : "hidden",
      }}
      className="pointer-events-none absolute inset-0 z-[5]"
    >
      <JetErrorBoundary onError={handleModelError}>
        <Canvas
          className="pointer-events-none h-full w-full"
          dpr={dpr}
          frameloop={inView || !warmed ? "always" : "never"}
          camera={{ fov: 35, position: [0, 0, 12], near: 0.1, far: 100 }}
          gl={{
            alpha: true,
            antialias: !webglInfo.isSoftware,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.1,
          }}
          onCreated={({ gl }) => {
            gl.domElement.style.pointerEvents = "none";
            gl.domElement.addEventListener(
              "webglcontextlost",
              (e) => {
                e.preventDefault();
                console.warn("[jet] WebGL context lost");
                setContextLost(true);
                handleWarmupDone();
              },
              false,
            );
          }}
        >
          <hemisphereLight args={["#BCD4E6", "#0B1320", 0.5]} />
          <directionalLight color="#FFC9A0" intensity={2.2} position={[-3, -5, -8]} />

          <Environment resolution={256}>
            <Lightformer
              form="rect"
              intensity={3.2}
              color="#E8714A"
              position={[-2, -6, -8]}
              scale={[18, 8, 1]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={2.4}
              color="#C9A96A"
              position={[2, -4, -9]}
              scale={[14, 6, 1]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={1.8}
              color="#BCD4E6"
              position={[0, 8, 2]}
              scale={[16, 10, 1]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={1.1}
              color="#F4EFE6"
              position={[-6, 3, 10]}
              scale={[12, 8, 1]}
              target={[0, 0, 0]}
            />
          </Environment>

          <Suspense fallback={null}>
            <JetActor
              progressRef={progressRef}
              isMobile={isMobile}
              reducedMotion={reducedMotion}
              onWarmupDone={handleWarmupDone}
            />
            <Preload all />
          </Suspense>
        </Canvas>
      </JetErrorBoundary>
    </div>
  );
}
