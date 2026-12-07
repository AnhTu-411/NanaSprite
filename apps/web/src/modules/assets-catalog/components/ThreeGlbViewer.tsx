"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Box, Grid3X3, Pause, Play, RotateCcw, SunMedium } from "lucide-react";

type LightPreset = "studio" | "warm" | "cool";

interface ThreeGlbViewerProps {
  modelUrl: string;
  posterUrl?: string;
  title: string;
}

export function ThreeGlbViewer({
  modelUrl,
  posterUrl,
  title,
}: ThreeGlbViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [wireframe, setWireframe] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [lightPreset, setLightPreset] = useState<LightPreset>("studio");
  const [stats, setStats] = useState<{ meshes: number; triangles: number } | null>(
    null,
  );

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const modelRootRef = useRef<THREE.Object3D | null>(null);
  const lightsRef = useRef<{
    key: THREE.DirectionalLight;
    fill: THREE.DirectionalLight;
    hemi: THREE.HemisphereLight;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setAutoRotate(false);
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setStatus("error");
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 420);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Subtle ground grid harmonized with #242039 Honey Arcade stage
    const grid = new THREE.GridHelper(6, 18, 0x7a6c99, 0x3b335a);
    grid.position.y = -1.0;
    const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
    gridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.42;
    });
    scene.add(grid);

    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || 640) / (container.clientHeight || 420),
      0.05,
      100,
    );
    camera.position.set(2.4, 1.5, 2.8);
    cameraRef.current = camera;

    const hemi = new THREE.HemisphereLight(0xfff6e5, 0x2d2847, 1.3);
    const key = new THREE.DirectionalLight(0xfff8eb, 2.15);
    key.position.set(4, 6, 4);
    const fill = new THREE.DirectionalLight(0xffd79b, 0.85);
    fill.position.set(-4, 2, -3);
    scene.add(hemi, key, fill);
    lightsRef.current = { key, fill, hemi };

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = !prefersReduced;
    controls.autoRotateSpeed = 1.4;
    controls.minDistance = 1.1;
    controls.maxDistance = 8.5;
    controls.target.set(0, 0, 0);
    controlsRef.current = controls;

    let disposed = false;
    let rafId = 0;

    const loader = new GLTFLoader();
    setStatus("loading");
    loader.load(
      modelUrl,
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;

        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale = 2.0 / maxDim;
        root.scale.setScalar(scale);
        root.position.set(
          -center.x * scale,
          -center.y * scale,
          -center.z * scale,
        );

        let meshes = 0;
        let triangles = 0;
        root.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            meshes++;
            const geom = (obj as THREE.Mesh).geometry;
            if (geom.index) {
              triangles += Math.round(geom.index.count / 3);
            } else if (geom.attributes.position) {
              triangles += Math.round(geom.attributes.position.count / 3);
            }
          }
        });

        grid.position.y = -(size.y * scale) / 2 - 0.04;
        scene.add(root);
        modelRootRef.current = root;
        setStats({ meshes, triangles });
        setStatus("ready");
      },
      undefined,
      () => {
        if (!disposed) setStatus("error");
      },
    );

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    const animate = () => {
      if (disposed) return;
      rafId = window.requestAnimationFrame(animate);
      if (document.hidden) return;
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material)
            ? mesh.material
            : [mesh.material];
          mats.forEach((m) => m?.dispose());
        }
      });
      renderer.dispose();
    };
  }, [modelUrl]);

  useEffect(() => {
    const root = modelRootRef.current;
    if (!root) return;
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mats = Array.isArray((obj as THREE.Mesh).material)
          ? ((obj as THREE.Mesh).material as THREE.Material[])
          : [(obj as THREE.Mesh).material as THREE.Material];
        mats.forEach((m) => {
          if ("wireframe" in m) {
            (m as THREE.MeshStandardMaterial).wireframe = wireframe;
          }
        });
      }
    });
  }, [wireframe]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  useEffect(() => {
    const lights = lightsRef.current;
    if (!lights) return;
    if (lightPreset === "studio") {
      lights.key.color.setHex(0xfff8eb);
      lights.key.intensity = 2.15;
      lights.fill.color.setHex(0xffd79b);
      lights.hemi.color.setHex(0xfff6e5);
    } else if (lightPreset === "warm") {
      lights.key.color.setHex(0xffc86a);
      lights.key.intensity = 2.45;
      lights.fill.color.setHex(0xf19b55);
      lights.hemi.color.setHex(0xfff0cb);
    } else {
      lights.key.color.setHex(0xdbeafe);
      lights.key.intensity = 2.2;
      lights.fill.color.setHex(0x8fa3bf);
      lights.hemi.color.setHex(0xe0f2fe);
    }
  }, [lightPreset]);

  function resetCamera() {
    if (!cameraRef.current || !controlsRef.current) return;
    cameraRef.current.position.set(2.4, 1.5, 2.8);
    controlsRef.current.target.set(0, 0, 0);
    controlsRef.current.update();
  }

  return (
    <div className="relative h-full w-full overflow-hidden rounded-[var(--radius-md)] bg-[#1d1930]">
      <div
        ref={containerRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label={`Interactive 3D inspector for ${title}`}
      />

      {status === "loading" && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#1d1930]/85 text-[#FFF0CB]">
          <Box className="h-6 w-6 animate-pulse text-[#FFC86A]" />
          <p className="mt-2 text-xs font-medium text-[#FFF0CB]/85">
            Loading 3D model (.GLB)...
          </p>
        </div>
      )}

      {status === "error" && posterUrl && (
        <div className="absolute inset-0">
          <img src={posterUrl} alt={title} className="h-full w-full object-cover" />
          <div className="absolute bottom-3 left-3 rounded bg-[#242039]/85 px-2.5 py-1 text-xs text-[#FFF0CB]">
            WebGL unavailable — showing static preview
          </div>
        </div>
      )}

      {/* Top-left telemetry badge */}
      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#242039]/85 px-2 py-1 text-[11px] font-semibold text-[#FFF0CB] backdrop-blur-sm">
          <Box className="h-3.5 w-3.5 text-[#FFC86A]" />
          3D Interactive Inspector
        </span>
        {stats && (
          <span className="font-mono-num hidden rounded-[4px] bg-[#242039]/80 px-2 py-1 text-[11px] text-[#FFF0CB]/90 backdrop-blur-sm sm:inline-block">
            {stats.triangles.toLocaleString()} tris · {stats.meshes} mesh
          </span>
        )}
      </div>

      {/* Bottom control dock */}
      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
        <span className="hidden text-[11px] text-[#FFF0CB]/75 sm:inline">
          Drag to orbit · Scroll to zoom
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setWireframe((v) => !v)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-[4px] px-2.5 text-xs font-semibold transition-colors ${
              wireframe
                ? "bg-[#FFC86A] text-[#242039]"
                : "bg-[#242039]/85 text-[#FFF0CB] hover:bg-[#242039]"
            }`}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
            Wireframe
          </button>

          <button
            type="button"
            onClick={() =>
              setLightPreset((p) =>
                p === "studio" ? "warm" : p === "warm" ? "cool" : "studio",
              )
            }
            className="inline-flex h-8 items-center gap-1.5 rounded-[4px] bg-[#242039]/85 px-2.5 text-xs font-medium text-[#FFF0CB] hover:bg-[#242039]"
          >
            <SunMedium className="h-3.5 w-3.5 text-[#FFC86A]" />
            {lightPreset === "studio"
              ? "Studio"
              : lightPreset === "warm"
                ? "Warm"
                : "Cool"}
          </button>

          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            aria-label={autoRotate ? "Pause auto-rotation" : "Enable auto-rotation"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#242039]/85 text-[#FFF0CB] hover:bg-[#242039]"
          >
            {autoRotate ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={resetCamera}
            aria-label="Reset camera view"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#242039]/85 text-[#FFF0CB] hover:bg-[#242039]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
