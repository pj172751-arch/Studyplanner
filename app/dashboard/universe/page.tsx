'use client';

import { useEffect, useRef, useMemo, useState } from 'react';
import * as THREE from 'three';
import { useStore } from '@/lib/store';
import { Orbit, Info, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';

const SUBJECT_COLORS: Record<string, string> = {
  Mathematics: '#8b5cf6',
  Physics: '#3b82f6',
  Chemistry: '#10b981',
  Biology: '#22d3ee',
  English: '#f59e0b',
  History: '#ef4444',
  'Computer Science': '#d946ef',
  Other: '#6b7280',
};

function getSubjectColor(subject: string): string {
  return SUBJECT_COLORS[subject] || SUBJECT_COLORS.Other;
}

function hexToVec3(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16) / 255,
    parseInt(h.slice(2, 4), 16) / 255,
    parseInt(h.slice(4, 6), 16) / 255,
  ];
}

export default function StudyUniversePage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const { state, getSubjectHours } = useStore();
  const [hoveredPlanet, setHoveredPlanet] = useState<string | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const subjectHours = getSubjectHours();
  const planetsRef = useRef<Map<string, { mesh: THREE.Mesh; glow: THREE.Mesh; label: string; hours: number }>>(new Map());

  // Calculate planet data
  const planetData = useMemo(() => {
    const entries = Object.entries(subjectHours).sort((a, b) => b[1] - a[1]);
    const maxHours = Math.max(...entries.map(e => e[1]), 1);
    return entries.map(([subject, hours], i) => ({
      subject,
      hours,
      radius: 0.3 + (hours / maxHours) * 0.8, // Planet size 0.3 → 1.1
      orbitRadius: 3 + i * 2.2,
      color: getSubjectColor(subject),
      speed: 0.3 / (1 + i * 0.3), // Outer planets orbit slower
      // Decay: if no recent sessions (last 7 days), planet fades
      lastStudied: state.sessions
        .filter(s => (s.subject || s.label) === subject)
        .sort((a, b) => b.date.localeCompare(a.date))[0]?.date || '',
    }));
  }, [subjectHours, state.sessions]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Scene setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.set(0, 8, 16);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    rendererRef.current = renderer;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0x222233, 0.4);
    scene.add(ambientLight);
    const pointLight = new THREE.PointLight(0xffeedd, 2, 50);
    pointLight.position.set(0, 0, 0);
    scene.add(pointLight);

    // Central star (sun)
    const starGeo = new THREE.SphereGeometry(1.2, 32, 32);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffd93d });
    const star = new THREE.Mesh(starGeo, starMat);
    scene.add(star);

    // Star glow
    const starGlowGeo = new THREE.SphereGeometry(1.6, 32, 32);
    const starGlowMat = new THREE.MeshBasicMaterial({ 
      color: 0xffd93d, transparent: true, opacity: 0.15 
    });
    const starGlow = new THREE.Mesh(starGlowGeo, starGlowMat);
    scene.add(starGlow);

    // Orbit rings
    planetData.forEach(planet => {
      const ringGeo = new THREE.RingGeometry(planet.orbitRadius - 0.02, planet.orbitRadius + 0.02, 128);
      const ringMat = new THREE.MeshBasicMaterial({ 
        color: 0xffffff, transparent: true, opacity: 0.04, side: THREE.DoubleSide 
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      scene.add(ring);
    });

    // Create planets
    const planets = new Map<string, { mesh: THREE.Mesh; glow: THREE.Mesh; label: string; hours: number }>();
    
    planetData.forEach(planet => {
      const todayDate = new Date();
      const lastDate = planet.lastStudied ? new Date(planet.lastStudied) : new Date(0);
      const daysSince = Math.floor((todayDate.getTime() - lastDate.getTime()) / 86400000);
      const decayFactor = Math.max(0.2, 1 - daysSince * 0.1); // Decays over 8 days

      const [r, g, b] = hexToVec3(planet.color);
      
      // Planet mesh
      const geo = new THREE.SphereGeometry(planet.radius, 32, 32);
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(r * decayFactor, g * decayFactor, b * decayFactor),
        roughness: 0.4,
        metalness: 0.3,
        emissive: new THREE.Color(r * 0.15 * decayFactor, g * 0.15 * decayFactor, b * 0.15 * decayFactor),
      });
      const mesh = new THREE.Mesh(geo, mat);
      scene.add(mesh);

      // Glow ring around planet
      const glowGeo = new THREE.SphereGeometry(planet.radius * 1.3, 32, 32);
      const glowMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(r, g, b),
        transparent: true,
        opacity: 0.08 * decayFactor,
      });
      const glow = new THREE.Mesh(glowGeo, glowMat);
      scene.add(glow);

      // If decayed, add "cracks" (wireframe)
      if (daysSince > 3) {
        const wireGeo = new THREE.SphereGeometry(planet.radius * 1.01, 8, 6);
        const wireMat = new THREE.MeshBasicMaterial({ 
          color: 0x000000, wireframe: true, transparent: true, opacity: 0.3 * (1 - decayFactor) 
        });
        const wire = new THREE.Mesh(wireGeo, wireMat);
        mesh.add(wire);
      }

      planets.set(planet.subject, { mesh, glow, label: planet.subject, hours: planet.hours });
    });
    planetsRef.current = planets;

    // Stars background
    const starFieldGeo = new THREE.BufferGeometry();
    const starPositions = new Float32Array(3000);
    for (let i = 0; i < 3000; i++) {
      starPositions[i] = (Math.random() - 0.5) * 200;
    }
    starFieldGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starFieldMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.1, transparent: true, opacity: 0.6 });
    const starField = new THREE.Points(starFieldGeo, starFieldMat);
    scene.add(starField);

    // Animation
    const clock = new THREE.Clock();
    let mouseX = 0, mouseY = 0;
    let cameraAngle = 0;
    let isDragging = false;
    let lastMouseX = 0;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      if (isDragging) {
        cameraAngle += (e.clientX - lastMouseX) * 0.005;
        lastMouseX = e.clientX;
      }
    };
    const handleMouseDown = (e: MouseEvent) => { isDragging = true; lastMouseX = e.clientX; };
    const handleMouseUp = () => { isDragging = false; };

    container.addEventListener('mousemove', handleMouseMove);
    container.addEventListener('mousedown', handleMouseDown);
    container.addEventListener('mouseup', handleMouseUp);

    let animId: number;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Rotate camera orbit
      if (!isDragging) cameraAngle += 0.002;
      camera.position.x = Math.sin(cameraAngle) * 16;
      camera.position.z = Math.cos(cameraAngle) * 16;
      camera.position.y = 8 + mouseY * 2;
      camera.lookAt(0, 0, 0);

      // Animate star
      star.rotation.y = elapsed * 0.2;
      starGlow.scale.setScalar(1 + Math.sin(elapsed * 2) * 0.05);

      // Animate planets
      planetData.forEach(planet => {
        const entry = planets.get(planet.subject);
        if (!entry) return;
        const angle = elapsed * planet.speed;
        const x = Math.cos(angle) * planet.orbitRadius;
        const z = Math.sin(angle) * planet.orbitRadius;
        const y = Math.sin(elapsed * planet.speed * 0.5) * 0.3; // Slight bobbing
        entry.mesh.position.set(x, y, z);
        entry.glow.position.set(x, y, z);
        entry.mesh.rotation.y = elapsed * 0.5;
      });

      // Animate star field
      starField.rotation.y = elapsed * 0.01;

      renderer.render(scene, camera);
    };
    animate();

    // Resize
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      container.removeEventListener('mousemove', handleMouseMove);
      container.removeEventListener('mousedown', handleMouseDown);
      container.removeEventListener('mouseup', handleMouseUp);
      renderer.dispose();
      if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement);
    };
  }, [planetData]);

  return (
    <>
      <div className="mb-5 flex items-end justify-between">
        <div>
          <p className="text-white/25 text-sm font-medium">Explore</p>
          <h1 className="text-2xl xl:text-3xl text-white font-semibold tracking-tight mt-0.5">
            Study <span className="bg-clip-text text-transparent bg-gradient-to-r from-violet-400 to-cyan-400">Universe</span>
          </h1>
        </div>
        <button onClick={() => setShowInfo(!showInfo)} className="p-2 rounded-lg bg-white/[0.03] border border-white/[0.04] text-white/20 hover:text-white/40 transition-all">
          <Info className="w-4 h-4" />
        </button>
      </div>

      {showInfo && (
        <div className="mb-4 bg-violet-500/[0.04] border border-violet-500/10 rounded-xl p-4 text-[12px] text-white/40 space-y-1">
          <p>🌟 Each <strong className="text-white/60">planet</strong> represents a subject you&apos;ve studied.</p>
          <p>📏 Planet <strong className="text-white/60">size</strong> = hours studied. More study = bigger planet.</p>
          <p>💀 Neglected subjects <strong className="text-white/60">decay</strong> and crack. Study them to restore!</p>
          <p>🖱️ <strong className="text-white/60">Drag</strong> to orbit the camera around your universe.</p>
        </div>
      )}

      {/* 3D Canvas */}
      <div className="rounded-2xl bg-white/[0.02] border border-white/[0.04] overflow-hidden relative" style={{ height: 'calc(100vh - 220px)', minHeight: '400px' }}>
        <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {/* Planet Legend */}
        <div className="absolute bottom-4 left-4 flex flex-wrap gap-2">
          {planetData.map(p => {
            const todayDate = new Date();
            const lastDate = p.lastStudied ? new Date(p.lastStudied) : new Date(0);
            const daysSince = Math.floor((todayDate.getTime() - lastDate.getTime()) / 86400000);
            const isDecayed = daysSince > 3;
            
            return (
              <div key={p.subject} className={cn(
                "flex items-center gap-2 bg-black/40 backdrop-blur-md rounded-lg px-3 py-1.5 border border-white/[0.06]",
                isDecayed && "opacity-40"
              )}>
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color, boxShadow: `0 0 6px ${p.color}40` }} />
                <span className="text-[10px] text-white/60 font-medium">{p.subject}</span>
                <span className="text-[9px] text-white/25">{p.hours.toFixed(1)}h</span>
                {isDecayed && <span className="text-[9px] text-rose-400/60">💀</span>}
              </div>
            );
          })}
        </div>

        {/* Empty State */}
        {planetData.length === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm z-10">
            <Orbit className="w-12 h-12 text-white/10 mb-4" />
            <p className="text-white/20 text-sm">Your universe is empty</p>
            <p className="text-white/10 text-xs mt-1">Log study sessions to create planets</p>
          </div>
        )}
      </div>
    </>
  );
}
