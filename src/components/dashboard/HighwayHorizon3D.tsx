import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Lightweight ambient Three.js perspective road & Signal Amber lane-light studs.
 * Uses already-installed `three` directly (no extra R3F/Rapier overhead), caps DPR at 1.5,
 * pauses when offscreen or tab is hidden, tracks light/dark theme, and disposes cleanly.
 */
export function HighwayHorizon3D() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.className = "h-full w-full block";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 120);
    camera.position.set(0, 2.35, 9.5);
    camera.lookAt(0, 0.4, -22);

    const isDark = () => document.documentElement.classList.contains("dark");

    // Subtle perspective road edge rails.
    const railGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-4.2, 0, 8),
      new THREE.Vector3(-4.2, 0, -52),
      new THREE.Vector3(4.2, 0, 8),
      new THREE.Vector3(4.2, 0, -52),
    ]);
    const railMat = new THREE.LineBasicMaterial({
      color: isDark() ? 0xf6f6f3 : 0x161513,
      transparent: true,
      opacity: isDark() ? 0.16 : 0.1,
    });
    const rails = new THREE.LineSegments(railGeo, railMat);
    scene.add(rails);

    // Centre dashed line segments drifting gently forward.
    const dashGeo = new THREE.BoxGeometry(0.11, 0.02, 1.6);
    const dashMat = new THREE.MeshBasicMaterial({
      color: 0xf3b81d,
      transparent: true,
      opacity: isDark() ? 0.46 : 0.34,
    });
    const dashCount = 14;
    const dashes = new THREE.InstancedMesh(dashGeo, dashMat, dashCount);
    scene.add(dashes);

    // Paired Signal Amber roadside cat-eye studs.
    const studGeo = new THREE.SphereGeometry(0.085, 8, 8);
    const studMat = new THREE.MeshBasicMaterial({
      color: 0xf3b81d,
      transparent: true,
      opacity: isDark() ? 0.72 : 0.5,
    });
    const studPairs = 12;
    const studs = new THREE.InstancedMesh(studGeo, studMat, studPairs * 2);
    scene.add(studs);

    const dummy = new THREE.Object3D();
    const span = 56;
    const updateInstances = (scroll: number) => {
      for (let i = 0; i < dashCount; i++) {
        const z = 8 - (((i / dashCount) * span + scroll) % span);
        dummy.position.set(0, 0, z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        dashes.setMatrixAt(i, dummy.matrix);
      }
      dashes.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < studPairs; i++) {
        const z = 8 - (((i / studPairs) * span + scroll) % span);
        const fade = Math.max(0.25, 1 - Math.abs(z - 4) / span);
        for (const side of [-1, 1]) {
          dummy.position.set(side * 4.2, 0.06, z);
          dummy.scale.setScalar(fade);
          dummy.updateMatrix();
          studs.setMatrixAt(i * 2 + (side === -1 ? 0 : 1), dummy.matrix);
        }
      }
      studs.instanceMatrix.needsUpdate = true;
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      renderer.setSize(rect.width, rect.height, false);
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
    };
    resize();
    updateInstances(0);

    const syncTheme = () => {
      const dark = isDark();
      railMat.color.setHex(dark ? 0xf6f6f3 : 0x161513);
      railMat.opacity = dark ? 0.16 : 0.1;
      dashMat.opacity = dark ? 0.46 : 0.34;
      studMat.opacity = dark ? 0.72 : 0.5;
    };
    const themeObserver = new MutationObserver(syncTheme);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    let targetX = 0;
    let targetY = 0;
    let camX = 0;
    let camY = 2.35;
    const onPointerMove = (e: PointerEvent) => {
      if (window.innerWidth <= 0 || window.innerHeight <= 0) return;
      targetX = ((e.clientX / window.innerWidth) * 2 - 1) * 0.55;
      targetY = ((e.clientY / window.innerHeight) * 2 - 1) * 0.14;
    };
    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);

    let inView = true;
    let tabVisible = document.visibilityState !== "hidden";
    let lost = false;
    let raf = 0;
    let last = performance.now();
    let scroll = 0;

    const tick = (now: number) => {
      raf = 0;
      if (!inView || !tabVisible || lost) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      scroll = (scroll + dt * 2.2) % span;
      camX += (targetX - camX) * Math.min(1, dt * 3.5);
      camY += (2.35 - targetY - camY) * Math.min(1, dt * 3.5);
      camera.position.set(camX, camY, 9.5);
      camera.lookAt(camX * 0.25, 0.4, -22);
      updateInstances(scroll);
      renderer.render(scene, camera);
      raf = window.requestAnimationFrame(tick);
    };

    const resume = () => {
      if (!raf && inView && tabVisible && !lost) {
        last = performance.now();
        raf = window.requestAnimationFrame(tick);
      }
    };
    const pause = () => {
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = Boolean(entry?.isIntersecting);
        if (inView) resume();
        else pause();
      },
      { threshold: 0.05 },
    );
    io.observe(host);

    const onVisibility = () => {
      tabVisible = document.visibilityState !== "hidden";
      if (tabVisible) resume();
      else pause();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      lost = true;
      pause();
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);

    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resume();

    return () => {
      pause();
      io.disconnect();
      ro.disconnect();
      themeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      railGeo.dispose();
      railMat.dispose();
      dashGeo.dispose();
      dashMat.dispose();
      studGeo.dispose();
      studMat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={hostRef} className="absolute inset-0 h-full w-full" />;
}
