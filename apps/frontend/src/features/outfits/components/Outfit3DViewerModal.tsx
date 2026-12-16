import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { getOutfit3DModelConfig } from '@/features/outfits/constants/outfit-3d-models';
import type { OutfitDetail } from '@/types/admin-analytics.types';
import { formatIDR } from '@/utils/currency';
import { resolveAssetUrl } from '@/utils/media';

type LightingPreset = 'studio' | 'warm' | 'contrast';
type ViewerState = 'checking' | 'loading' | 'ready' | 'missing' | 'error';

interface Outfit3DViewerModalProps {
  outfit: OutfitDetail;
  lookNumber: number;
  totalLooks: number;
  selectedCount: number;
  selectedTotal: number;
  onClose: () => void;
  onPrevLook: () => void;
  onNextLook: () => void;
  onAddFullLook: (event: ReactMouseEvent<HTMLButtonElement>) => void;
}

interface ThreeSceneHandle {
  zoomBy: (factor: number) => void;
  resetCamera: () => void;
  setAutoRotate: (enabled: boolean) => void;
  setLighting: (preset: LightingPreset) => void;
}

export function Outfit3DViewerModal({
  outfit,
  lookNumber,
  totalLooks,
  selectedCount,
  selectedTotal,
  onClose,
  onPrevLook,
  onNextLook,
  onAddFullLook,
}: Outfit3DViewerModalProps) {
  const modelConfig = getOutfit3DModelConfig(outfit.slug);
  const coverUrl =
    resolveAssetUrl(outfit.coverImageUrl) ??
    resolveAssetUrl(outfit.products[0]?.primaryImageUrl);

  const [localGlbBySlug, setLocalGlbBySlug] = useState<Record<string, string>>(
    {},
  );
  const activeLocalGlbUrl = localGlbBySlug[outfit.slug] ?? null;
  const targetGlbUrl = activeLocalGlbUrl ?? modelConfig?.glbUrl ?? null;

  const [viewerState, setViewerState] = useState<ViewerState>(
    targetGlbUrl ? 'checking' : 'missing',
  );
  const [loadPercent, setLoadPercent] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [lighting, setLighting] = useState<LightingPreset>('studio');

  // 2D HD Zoom + Pan + 3D Tilt fallback state when .glb is not yet dropped
  const [photoZoom, setPhotoZoom] = useState(1);
  const [photoPan, setPhotoPan] = useState({ x: 0, y: 0 });
  const [photoTilt, setPhotoTilt] = useState({ rx: 0, ry: 0 });
  const photoDragRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    originPanX: number;
    originPanY: number;
  }>({ pointerId: null, startX: 0, startY: 0, originPanX: 0, originPanY: 0 });

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const sceneHandleRef = useRef<ThreeSceneHandle | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Revoke any local blob URLs on unmount
  useEffect(() => {
    return () => {
      for (const url of Object.values(localGlbBySlug)) {
        if (url.startsWith('blob:')) {
          URL.revokeObjectURL(url);
        }
      }
    };
  }, [localGlbBySlug]);

  // Reset photo zoom/pan when changing look
  useEffect(() => {
    setPhotoZoom(1);
    setPhotoPan({ x: 0, y: 0 });
    setPhotoTilt({ rx: 0, ry: 0 });
  }, [outfit.id]);

  // Lock page scroll + Escape / Arrow keyboard shortcuts
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        onPrevLook();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        onNextLook();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose, onPrevLook, onNextLook]);

  // Sync autoRotate & lighting changes into active Three.js scene
  useEffect(() => {
    sceneHandleRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  useEffect(() => {
    sceneHandleRef.current?.setLighting(lighting);
  }, [lighting]);

  // Initialize Three.js WebGL Studio & load .glb whenever targetGlbUrl changes
  useEffect(() => {
    sceneHandleRef.current = null;
    setErrorMessage(null);
    setLoadPercent(0);

    if (!targetGlbUrl) {
      setViewerState('missing');
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let resizeObserver: ResizeObserver | null = null;
    let renderer: THREE.WebGLRenderer | null = null;
    let controls: OrbitControls | null = null;
    let pmremGenerator: THREE.PMREMGenerator | null = null;
    let envRenderTarget: THREE.WebGLRenderTarget | null = null;
    let loadedRoot: THREE.Object3D | null = null;

    async function bootThreeScene(glbUrl: string) {
      setViewerState('checking');

      // For public /models/*.glb URLs, verify the file actually exists and isn't Vite's HTML SPA fallback
      if (!glbUrl.startsWith('blob:')) {
        try {
          const headRes = await fetch(glbUrl, { method: 'HEAD' });
          const contentType = (headRes.headers.get('content-type') || '').toLowerCase();
          if (!headRes.ok || contentType.includes('text/html')) {
            if (!cancelled) setViewerState('missing');
            return;
          }
        } catch {
          if (!cancelled) setViewerState('missing');
          return;
        }
      }

      if (cancelled || !canvasHostRef.current) return;
      setViewerState('loading');

      const host = canvasHostRef.current;
      const width = Math.max(host.clientWidth, 320);
      const height = Math.max(host.clientHeight, 320);

      const scene = new THREE.Scene();

      const camera = new THREE.PerspectiveCamera(34, width / height, 0.05, 40);
      const defaultCameraPos = new THREE.Vector3(0, 1.05, 3.35);
      const defaultTarget = new THREE.Vector3(0, 0.94, 0);
      camera.position.copy(defaultCameraPos);

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      host.innerHTML = '';
      host.appendChild(renderer.domElement);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';

      // Soft studio reflections (IBL) with zero external network fetches
      pmremGenerator = new THREE.PMREMGenerator(renderer);
      envRenderTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRenderTarget.texture;

      // 3-Point Fashion Editorial Studio Rig
      const hemiLight = new THREE.HemisphereLight(0xffffff, 0xe8e2d8, 0.72);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.55);
      keyLight.position.set(2.4, 4.6, 3.2);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 14;
      keyLight.shadow.camera.left = -2;
      keyLight.shadow.camera.right = 2;
      keyLight.shadow.camera.top = 2.6;
      keyLight.shadow.camera.bottom = -1;
      keyLight.shadow.bias = -0.0004;
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0xf3f6ff, 0.65);
      fillLight.position.set(-2.8, 2.2, 2.0);
      scene.add(fillLight);

      const rimLight = new THREE.DirectionalLight(0xfff4e0, 0.8);
      rimLight.position.set(-0.6, 3.0, -3.2);
      scene.add(rimLight);

      // Soft grounded circular floor shadow catcher at y = 0
      const floorGeo = new THREE.CircleGeometry(2.6, 64);
      const floorMat = new THREE.ShadowMaterial({ opacity: 0.2 });
      const floorMesh = new THREE.Mesh(floorGeo, floorMat);
      floorMesh.rotation.x = -Math.PI / 2;
      floorMesh.position.y = 0;
      floorMesh.receiveShadow = true;
      scene.add(floorMesh);

      // Subtle architectural runway ring around model feet
      const ringGeo = new THREE.RingGeometry(0.68, 0.695, 72);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xcfc9be,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = 0.002;
      scene.add(ringMesh);

      controls = new OrbitControls(camera, renderer.domElement);
      controls.target.copy(defaultTarget);
      controls.enableDamping = true;
      controls.dampingFactor = 0.07;
      controls.enablePan = true;
      controls.enableZoom = true;
      controls.minDistance = 1.15;
      controls.maxDistance = 5.4;
      controls.minPolarAngle = 0.22;
      controls.maxPolarAngle = Math.PI * 0.53;
      controls.autoRotate = autoRotate;
      controls.autoRotateSpeed = 1.5;
      controls.update();

      const applyLightingPreset = (preset: LightingPreset) => {
        if (preset === 'warm') {
          hemiLight.intensity = 0.68;
          keyLight.color.setHex(0xffedd4);
          keyLight.intensity = 1.75;
          fillLight.color.setHex(0xffe6cc);
          fillLight.intensity = 0.55;
          rimLight.intensity = 1.05;
        } else if (preset === 'contrast') {
          hemiLight.intensity = 0.36;
          keyLight.color.setHex(0xffffff);
          keyLight.intensity = 2.05;
          fillLight.color.setHex(0xdde6ff);
          fillLight.intensity = 0.32;
          rimLight.intensity = 1.35;
        } else {
          hemiLight.intensity = 0.72;
          keyLight.color.setHex(0xfffaf2);
          keyLight.intensity = 1.55;
          fillLight.color.setHex(0xf3f6ff);
          fillLight.intensity = 0.65;
          rimLight.intensity = 0.8;
        }
      };

      applyLightingPreset(lighting);

      sceneHandleRef.current = {
        zoomBy: (factor: number) => {
          if (!controls) return;
          const offset = camera.position.clone().sub(controls.target);
          const nextDist = THREE.MathUtils.clamp(
            offset.length() * factor,
            controls.minDistance,
            controls.maxDistance,
          );
          offset.setLength(nextDist);
          camera.position.copy(controls.target).add(offset);
          controls.update();
        },
        resetCamera: () => {
          if (!controls) return;
          camera.position.copy(defaultCameraPos);
          controls.target.copy(defaultTarget);
          controls.update();
        },
        setAutoRotate: (enabled: boolean) => {
          if (controls) controls.autoRotate = enabled;
        },
        setLighting: applyLightingPreset,
      };

      const loader = new GLTFLoader();
      loader.load(
        glbUrl,
        (gltf) => {
          if (cancelled) return;
          loadedRoot = gltf.scene;

          // Normalize any Tripo3D / Meshy.ai scale & pivot cleanly onto floor y = 0
          const box = new THREE.Box3().setFromObject(loadedRoot);
          const size = box.getSize(new THREE.Vector3());
          const maxAxis = Math.max(size.y, size.x, size.z, 0.001);
          const targetHeight = 1.88;
          const scale = targetHeight / maxAxis;
          loadedRoot.scale.setScalar(scale);

          // Recompute bounds after scaling to center X/Z and place feet strictly at y = 0
          loadedRoot.updateMatrixWorld(true);
          const scaledBox = new THREE.Box3().setFromObject(loadedRoot);
          const center = scaledBox.getCenter(new THREE.Vector3());
          loadedRoot.position.x -= center.x;
          loadedRoot.position.z -= center.z;
          loadedRoot.position.y -= scaledBox.min.y;

          if (modelConfig?.initialYaw) {
            loadedRoot.rotation.y = modelConfig.initialYaw;
          }

          loadedRoot.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const mesh = child as THREE.Mesh;
              mesh.castShadow = true;
              mesh.receiveShadow = true;
            }
          });

          scene.add(loadedRoot);
          setLoadPercent(100);
          setViewerState('ready');
        },
        (progress) => {
          if (cancelled) return;
          if (progress.total > 0) {
            setLoadPercent(
              Math.min(99, Math.round((progress.loaded / progress.total) * 100)),
            );
          }
        },
        (err) => {
          if (cancelled) return;
          setErrorMessage(
            err instanceof Error
              ? err.message
              : 'Unable to parse 3D .glb file.',
          );
          setViewerState('error');
        },
      );

      resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry || !renderer) return;
        const w = Math.max(entry.contentRect.width, 200);
        const h = Math.max(entry.contentRect.height, 200);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
      resizeObserver.observe(host);

      const animate = () => {
        if (cancelled || !renderer || !controls) return;
        rafId = window.requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
      };
      animate();
    }

    void bootThreeScene(targetGlbUrl);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      controls?.dispose();
      if (loadedRoot) {
        loadedRoot.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.geometry?.dispose();
            const mats = Array.isArray(mesh.material)
              ? mesh.material
              : [mesh.material];
            for (const m of mats) {
              if (!m) continue;
              const std = m as THREE.MeshStandardMaterial;
              std.map?.dispose();
              std.normalMap?.dispose();
              std.roughnessMap?.dispose();
              std.metalnessMap?.dispose();
              m.dispose();
            }
          }
        });
      }
      envRenderTarget?.dispose();
      pmremGenerator?.dispose();
      renderer?.dispose();
      if (canvasHostRef.current) {
        canvasHostRef.current.innerHTML = '';
      }
    };
  }, [targetGlbUrl, modelConfig?.initialYaw]);

  function handleLocalGlbPick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const blobUrl = URL.createObjectURL(file);
    setLocalGlbBySlug((prev) => {
      const old = prev[outfit.slug];
      if (old?.startsWith('blob:')) URL.revokeObjectURL(old);
      return { ...prev, [outfit.slug]: blobUrl };
    });
  }

  // Fallback 2D HD Zoom + Pan + 3D Tilt handlers
  const handlePhotoWheel = useCallback((event: ReactWheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const delta = event.deltaY < 0 ? 0.2 : -0.2;
    setPhotoZoom((z) => {
      const next = Math.max(1, Math.min(2.6, Number((z + delta).toFixed(2))));
      if (next === 1) setPhotoPan({ x: 0, y: 0 });
      return next;
    });
  }, []);

  function handlePhotoPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    photoDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originPanX: photoPan.x,
      originPanY: photoPan.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePhotoPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (photoDragRef.current.pointerId === event.pointerId) {
      const dx = event.clientX - photoDragRef.current.startX;
      const dy = event.clientY - photoDragRef.current.startY;
      if (photoZoom > 1) {
        const limit = 240 * (photoZoom - 1);
        setPhotoPan({
          x: Math.max(-limit, Math.min(limit, photoDragRef.current.originPanX + dx)),
          y: Math.max(-limit, Math.min(limit, photoDragRef.current.originPanY + dy)),
        });
      } else {
        setPhotoTilt({
          ry: Math.max(-24, Math.min(24, dx * 0.14)),
          rx: Math.max(-10, Math.min(10, -dy * 0.08)),
        });
      }
    }
  }

  function handlePhotoPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (photoDragRef.current.pointerId === event.pointerId) {
      photoDragRef.current.pointerId = null;
      if (photoZoom === 1) {
        setPhotoTilt({ rx: 0, ry: 0 });
      }
    }
  }

  const is3DActive = viewerState === 'ready' || viewerState === 'loading';

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Full screen 3D studio: ${outfit.name}`}
      className="boutique-wall-stage motion-backdrop-in fixed inset-0 z-[110] flex flex-col overflow-hidden text-on-surface"
    >
      {/* Hidden local .glb file picker for instant 3D testing */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".glb,.gltf"
        onChange={handleLocalGlbPick}
        className="hidden"
      />

      {/* TOP EDITORIAL HEADER BAR */}
      <div className="relative z-30 flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
        <div className="flex items-center gap-3">
          <span className="rounded-full border border-[#D8D3CA] bg-white/90 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-on-surface shadow-xs">
            {String(lookNumber).padStart(2, '0')} /{' '}
            {String(totalLooks).padStart(2, '0')} · {outfit.name}
          </span>

          {viewerState === 'ready' ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#141416] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#6EE7B7]"
                aria-hidden="true"
              />
              <span>3D 360° Active</span>
            </span>
          ) : modelConfig ? (
            <span className="hidden items-center gap-1.5 rounded-full border border-[#D8D3CA] bg-white/85 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-on-surface-variant sm:inline-flex">
              <span>3D .glb Slot Ready</span>
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {modelConfig || activeLocalGlbUrl ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="press-scale inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#D8D3CA] bg-white/92 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-on-surface shadow-xs hover:border-on-surface"
            >
              <span
                className="material-symbols-outlined text-[16px]"
                aria-hidden="true"
              >
                view_in_ar
              </span>
              <span>
                {viewerState === 'ready' ? 'Swap .glb' : 'Preview Local .glb'}
              </span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={onClose}
            aria-label="Exit full screen"
            className="press-scale inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#141416] px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-white shadow-sm hover:bg-[#27272A]"
          >
            <span>Exit Full Screen</span>
            <span
              className="material-symbols-outlined text-[17px]"
              aria-hidden="true"
            >
              close_fullscreen
            </span>
          </button>
        </div>
      </div>

      {/* MAIN FULL SCREEN ARENA */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden">
        {/* Three.js WebGL Mount Host (Active Whenever .glb Exists) */}
        <div
          ref={canvasHostRef}
          className={`absolute inset-0 z-10 cursor-grab active:cursor-grabbing ${
            is3DActive ? 'block' : 'hidden'
          }`}
        />

        {/* Loading Progress Overlay for Three.js .glb */}
        {viewerState === 'loading' || viewerState === 'checking' ? (
          <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#F4F2EE]/75 backdrop-blur-xs">
            <span className="font-headline text-[18px] font-semibold tracking-[0.18em] text-on-surface uppercase">
              VESTYLE 3D Studio
            </span>
            <div className="h-[2px] w-48 overflow-hidden rounded-full bg-[#D8D3CA]">
              <div
                className="h-full bg-[#141416] transition-[width] duration-200"
                style={{ width: `${Math.max(18, loadPercent)}%` }}
              />
            </div>
            <span className="text-[11px] font-medium tabular-nums text-on-surface-variant">
              {viewerState === 'checking'
                ? 'Checking 3D asset...'
                : `Loading 3D model... ${loadPercent}%`}
            </span>
          </div>
        ) : null}

        {/* Fallback HD Zoomable + 3D Tilt View When .glb File Has Not Been Added Yet */}
        {!is3DActive ? (
          <div
            onWheel={handlePhotoWheel}
            onPointerDown={handlePhotoPointerDown}
            onPointerMove={handlePhotoPointerMove}
            onPointerUp={handlePhotoPointerUp}
            onPointerCancel={handlePhotoPointerUp}
            style={{ perspective: '1200px' }}
            className="relative z-10 flex h-full w-full select-none flex-col items-center justify-center overflow-hidden px-6 touch-none cursor-grab active:cursor-grabbing"
          >
            {/* Subtle Banner Explaining Exact .glb Drop Path for Look 01 & Look 02 */}
            {modelConfig ? (
              <div className="pointer-events-auto absolute top-2 left-1/2 z-30 flex max-w-[92vw] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-full border border-[#D8D3CA] bg-white/92 px-4 py-1.5 text-[11px] text-on-surface shadow-sm backdrop-blur-md">
                <span
                  className="material-symbols-outlined text-[16px] text-on-surface-variant"
                  aria-hidden="true"
                >
                  deployed_code
                </span>
                <span>
                  Taruh file{' '}
                  <code className="rounded bg-[#F1EFEA] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-on-surface">
                    public/models/{modelConfig.fileName}
                  </code>{' '}
                  untuk aktifkan 3D 360° penuh, atau
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="font-semibold text-accent underline underline-offset-2 hover:text-on-surface"
                >
                  coba file .glb lokal
                </button>
              </div>
            ) : null}

            {viewerState === 'error' && errorMessage ? (
              <div className="absolute top-14 left-1/2 z-30 -translate-x-1/2 rounded-full border border-error/30 bg-white px-4 py-1.5 text-[12px] text-error shadow-sm">
                {errorMessage}
              </div>
            ) : null}

            <div
              style={{
                transform: `translate3d(${photoPan.x}px, ${photoPan.y}px, 0) scale(${photoZoom}) rotateY(${photoTilt.ry}deg) rotateX(${photoTilt.rx}deg)`,
                transition:
                  photoDragRef.current.pointerId !== null
                    ? 'none'
                    : 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className="relative flex h-[82vh] max-h-[820px] items-end justify-center"
            >
              <span
                aria-hidden="true"
                className="shoe-sole-shadow pointer-events-none absolute bottom-1 left-1/2 h-6 w-44 -translate-x-1/2 rounded-full"
              />
              {coverUrl ? (
                <img
                  src={coverUrl}
                  alt={outfit.name}
                  draggable={false}
                  className="relative z-10 h-full w-auto max-w-[85vw] object-contain object-bottom drop-shadow-[0_24px_34px_rgba(20,18,16,0.16)]"
                />
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Floating Left & Right Look Arrows Inside Full Screen */}
        {totalLooks > 1 ? (
          <>
            <button
              type="button"
              onClick={onPrevLook}
              aria-label="Previous look"
              className="press-scale absolute left-4 top-1/2 z-30 inline-flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-[#D8D3CA] bg-white/55 text-on-surface opacity-45 shadow-sm backdrop-blur-md transition-[opacity,background-color,transform] duration-200 hover:scale-105 hover:bg-white hover:opacity-100 sm:left-7"
            >
              <span
                className="material-symbols-outlined text-[22px]"
                aria-hidden="true"
              >
                chevron_left
              </span>
            </button>
            <button
              type="button"
              onClick={onNextLook}
              aria-label="Next look"
              className="press-scale absolute right-4 top-1/2 z-30 inline-flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-[#D8D3CA] bg-white/55 text-on-surface opacity-45 shadow-sm backdrop-blur-md transition-[opacity,background-color,transform] duration-200 hover:scale-105 hover:bg-white hover:opacity-100 sm:right-7"
            >
              <span
                className="material-symbols-outlined text-[22px]"
                aria-hidden="true"
              >
                chevron_right
              </span>
            </button>
          </>
        ) : null}
      </div>

      {/* BOTTOM FLOATING STUDIO CONTROL DOCK */}
      <div className="relative z-30 flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
        {/* Left: Zoom, Auto-Spin & Lighting Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-full border border-[#D8D3CA] bg-white/92 p-1 shadow-xs backdrop-blur-md">
            <button
              type="button"
              onClick={() => {
                if (viewerState === 'ready') {
                  sceneHandleRef.current?.zoomBy(1.18);
                } else {
                  setPhotoZoom((z) => {
                    const next = Math.max(1, Number((z - 0.25).toFixed(2)));
                    if (next === 1) setPhotoPan({ x: 0, y: 0 });
                    return next;
                  });
                }
              }}
              aria-label="Zoom out"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-on-surface hover:bg-surface-container-low"
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                remove
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (viewerState === 'ready') {
                  sceneHandleRef.current?.resetCamera();
                } else {
                  setPhotoZoom(1);
                  setPhotoPan({ x: 0, y: 0 });
                  setPhotoTilt({ rx: 0, ry: 0 });
                }
              }}
              className="min-w-[56px] rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums text-on-surface hover:bg-surface-container-low"
            >
              {viewerState === 'ready'
                ? 'Reset'
                : `${Math.round(photoZoom * 100)}%`}
            </button>

            <button
              type="button"
              onClick={() => {
                if (viewerState === 'ready') {
                  sceneHandleRef.current?.zoomBy(0.84);
                } else {
                  setPhotoZoom((z) => Math.min(2.6, Number((z + 0.25).toFixed(2))));
                }
              }}
              aria-label="Zoom in"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-on-surface hover:bg-surface-container-low"
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                add
              </span>
            </button>
          </div>

          {viewerState === 'ready' ? (
            <>
              <button
                type="button"
                aria-pressed={autoRotate}
                onClick={() => setAutoRotate((prev) => !prev)}
                className={`press-scale inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] shadow-xs transition-colors ${
                  autoRotate
                    ? 'border-[#141416] bg-[#141416] text-white'
                    : 'border-[#D8D3CA] bg-white/92 text-on-surface hover:border-on-surface'
                }`}
              >
                <span
                  className="material-symbols-outlined text-[16px]"
                  aria-hidden="true"
                >
                  360
                </span>
                <span>{autoRotate ? 'Spin On' : 'Spin Off'}</span>
              </button>

              <div
                role="group"
                aria-label="Studio lighting preset"
                className="hidden items-center rounded-full border border-[#D8D3CA] bg-white/92 p-0.5 shadow-xs sm:inline-flex"
              >
                {(['studio', 'warm', 'contrast'] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={lighting === preset}
                    onClick={() => setLighting(preset)}
                    className={`min-h-8 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] transition-colors ${
                      lighting === preset
                        ? 'bg-[#141416] text-white'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <span className="hidden text-[11px] text-on-surface-variant md:inline">
              Scroll to zoom · Drag to tilt or pan
            </span>
          )}
        </div>

        {/* Right: Compact Quick-Shop Full Look Button */}
        <button
          type="button"
          disabled={selectedCount === 0}
          onClick={onAddFullLook}
          className="press-scale inline-flex min-h-10 items-center gap-2 rounded-full bg-[#141416] px-5 py-2 text-[12px] font-semibold text-white shadow-md hover:bg-[#27272A] disabled:opacity-40"
        >
          <span
            className="material-symbols-outlined text-[17px]"
            aria-hidden="true"
          >
            shopping_bag
          </span>
          <span>
            Add Look ({selectedCount}) · {formatIDR(selectedTotal)}
          </span>
        </button>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalContent, document.body)
    : modalContent;
}

export default Outfit3DViewerModal;
