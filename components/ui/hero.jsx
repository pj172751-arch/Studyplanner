import { useEffect, useRef } from "react";
import * as THREE from "three";

// ─── GLSL SHADERS ────────────────────────────────────────────────────────────
const vert = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const frag = `
  uniform vec2  uMouse;
  uniform float uHover;
  uniform float uTime;
  uniform float uAspect;
  varying vec2  vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    vec2 u = f*f*(3.0-2.0*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
               mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);
  }
  float fbm(vec2 p) {
    float v=0.0; float a=0.5;
    for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.1+vec2(5.2,1.3);a*=0.5;}
    return v;
  }

  void main() {
    vec2 uv   = vUv;
    vec2 uvA  = vec2(uv.x * uAspect, uv.y);
    vec2 mA   = vec2(uMouse.x * uAspect, uMouse.y);
    float dist = distance(uvA, mA);

    float n    = fbm(uv * 6.0 + uTime * 0.12) * 0.13;
    float r    = 0.26;
    float mask = smoothstep(r+0.04+n, r-0.04+n, dist) * uHover;

    vec3 dark = mix(vec3(0.024,0.039,0.063), vec3(0.016,0.012,0.039), uv.y);
    vec2 gUv  = fract(uv * 38.0);
    float dot = smoothstep(0.08,0.0,length(gUv-0.5));
    dark += dot * vec3(0.03,0.07,0.12);
    float diag = step(0.97, fract((uv.x*uAspect + uv.y)*14.0));
    dark += diag * 0.025;

    float c1 = exp(-dist*dist*14.0);
    float c2 = exp(-pow(dist-0.15,2.0)*20.0);
    float c3 = exp(-dist*dist*6.0);

    vec3 neon = vec3(0.0);
    neon += vec3(0.0, 0.9, 1.0)  * c1 * 0.9;
    neon += vec3(0.48,0.30,1.0)  * c2 * 0.7;
    neon += vec3(0.0, 1.0, 0.53) * exp(-pow(dist-0.22,2.0)*30.0) * 0.5;
    neon += vec3(1.0, 0.84, 0.0) * exp(-dist*dist*40.0) * 0.4;
    float scan = 0.85 + 0.15*sin(uv.y * 320.0 + uTime*2.0);
    neon *= scan;
    float rings = sin((dist - uTime*0.08)*55.0)*0.5+0.5;
    neon += vec3(0.0, 0.9, 1.0) * rings * exp(-dist*6.0) * 0.25;
    neon += vec3(0.02,0.0,0.06) * (1.0-c3);

    float star    = step(0.9975, hash(floor(uv*380.0)));
    float twinkle = 0.5+0.5*sin(uTime*3.0+hash(floor(uv*380.0))*6.28);
    dark += star * 0.7 * twinkle;
    neon += star * vec3(0.0,0.9,1.0) * twinkle;

    vec3 col = mix(dark, neon, mask);
    float vig = 1.0 - length((uv - 0.5)*1.3);
    col *= smoothstep(0.0,0.6,vig);

    gl_FragColor = vec4(col, 1.0);
  }
`;

const M = (c, e, r, m) => new THREE.MeshStandardMaterial({ color: c, emissive: e, roughness: r, metalness: m });
const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);

export default function StudyPlannerHero({ onStart }) {
    const mountRef = useRef(null);
    const mouseRef = useRef({ x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, hover: 0, th: 0 });

    useEffect(() => {
        const el = mountRef.current;
        if (!el) return;

        const W = window.innerWidth, H = window.innerHeight;
        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(W, H);
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        renderer.shadowMap.enabled = true;
        el.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(58, W / H, 0.1, 100);
        camera.position.z = 5;

        /* ── background ── */
        const bgMat = new THREE.ShaderMaterial({
            vertexShader: vert, fragmentShader: frag,
            uniforms: {
                uMouse: { value: new THREE.Vector2(0.5, 0.5) },
                uHover: { value: 0 },
                uTime: { value: 0 },
                uAspect: { value: W / H },
            }
        });
        scene.add(new THREE.Mesh(new THREE.PlaneGeometry(30, 20), bgMat));

        /* ── lights ── */
        scene.add(new THREE.AmbientLight(0x112233, 4));
        const pl1 = new THREE.PointLight(0x00e5ff, 10, 18); pl1.position.set(3, 3, 3); scene.add(pl1);
        const pl2 = new THREE.PointLight(0x7c4dff, 8, 16); pl2.position.set(-3, -2, 3); scene.add(pl2);
        const pl3 = new THREE.PointLight(0x00ff87, 5, 12); pl3.position.set(0, -3, 2); scene.add(pl3);

        /* ── materials ── */
        const cyan = M(0x00e5ff, 0x003344, 0.18, 0.85);
        const purple = M(0x7c4dff, 0x1a0044, 0.18, 0.85);
        const green = M(0x00ff87, 0x003322, 0.25, 0.80);
        const gold = M(0xffd600, 0x331500, 0.28, 0.82);
        const white = M(0xf0faff, 0x101828, 0.70, 0.05);
        const pink = M(0xff4d8f, 0x220022, 0.25, 0.75);
        const orange = M(0xff7043, 0x1a0800, 0.28, 0.75);

        const floaters = [];

        /* ══════════════════════════════════════
           1. PENCIL  (left side)
        ══════════════════════════════════════ */
        const pencil = new THREE.Group();
        pencil.add(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 2.2, 6), gold));
        const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.070, 0.070, 0.13, 6), M(0xbbbbbb, 0x111111, 0.3, 0.9));
        ferrule.position.y = 1.09; pencil.add(ferrule);
        const eraserTop = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.20, 6), M(0xff8a80, 0x220000, 0.6, 0.1));
        eraserTop.position.y = 1.23; pencil.add(eraserTop);
        const wood = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.30, 6), M(0xffe0b2, 0x221100, 0.8, 0.0));
        wood.position.y = -1.25; pencil.add(wood);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.15, 6), M(0x222222, 0x000000, 0.95, 0.0));
        tip.position.y = -1.48; pencil.add(tip);
        pencil.position.set(-3.6, 0.7, 0.1);
        pencil.rotation.set(0.1, 0.2, 0.4);
        scene.add(pencil);
        floaters.push({ g: pencil, by: 0.7, sp: 0.80, am: 0.30, ry: 0.003, rz: 0.0005 });

        /* ══════════════════════════════════════
           2. ERASER  (standalone, top-right)
        ══════════════════════════════════════ */
        const eraser = new THREE.Group();
        eraser.add(box(0.95, 0.44, 0.34, M(0xff8a80, 0x330011, 0.45, 0.15)));
        const band = box(0.97, 0.46, 0.09, M(0x00e5ff, 0x002233, 0.3, 0.7));
        band.position.z = 0.14; eraser.add(band);
        const scuff = box(0.95, 0.09, 0.35, M(0xd4a0a0, 0x110000, 0.8, 0.0));
        scuff.position.y = -0.185; eraser.add(scuff);
        eraser.position.set(3.7, 1.9, -0.1);
        eraser.rotation.set(0.15, -0.3, -0.15);
        scene.add(eraser);
        floaters.push({ g: eraser, by: 1.9, sp: 0.65, am: 0.25, ry: -0.004, rx: 0.001 });

        /* ══════════════════════════════════════
           3. OPEN NOTEBOOK  (right-centre)
        ══════════════════════════════════════ */
        const notebook = new THREE.Group();
        // covers
        const covL = box(1.05, 1.45, 0.07, purple); covL.position.x = -0.55; notebook.add(covL);
        const covR = box(1.05, 1.45, 0.07, purple); covR.position.x = 0.55; notebook.add(covR);
        // pages
        const pgL = box(0.98, 1.38, 0.055, white); pgL.position.set(-0.55, 0, 0.06); notebook.add(pgL);
        const pgR = box(0.98, 1.38, 0.055, white); pgR.position.set(0.55, 0, 0.06); notebook.add(pgR);
        // spine
        notebook.add(box(0.10, 1.45, 0.10, cyan));
        // ruled lines
        for (let side of [-0.55, 0.55]) {
            for (let i = 0; i < 7; i++) {
                const ln = box(0.82, 0.016, 0.001, M(0xaaddff, 0x002233, 0.5, 0.2));
                ln.position.set(side, 0.52 - i * 0.17, 0.097); notebook.add(ln);
            }
        }
        // red margin
        const margin = box(0.012, 1.38, 0.001, M(0xff5555, 0x330000, 0.5, 0.0));
        margin.position.set(-0.18, 0, 0.098); notebook.add(margin);
        notebook.position.set(2.5, -0.5, -0.3);
        notebook.rotation.set(-0.08, -0.35, 0.05);
        scene.add(notebook);
        floaters.push({ g: notebook, by: -0.5, sp: 0.55, am: 0.35, ry: 0.004, rx: 0.0008 });

        /* ══════════════════════════════════════
           4. RULER  (bottom-left)
        ══════════════════════════════════════ */
        const ruler = new THREE.Group();
        ruler.add(box(2.70, 0.27, 0.07, green));
        for (let i = 0; i <= 14; i++) {
            const major = i % 2 === 0;
            const tk = box(0.022, major ? 0.17 : 0.10, 0.075, M(0xffffff, 0x112211, 0.4, 0.3));
            tk.position.set(-1.30 + i * 0.20, major ? 0.05 : 0.03, 0); ruler.add(tk);
        }
        ruler.position.set(-2.9, -1.8, 0.2);
        ruler.rotation.set(0.1, 0.15, 0.08);
        scene.add(ruler);
        floaters.push({ g: ruler, by: -1.8, sp: 0.70, am: 0.22, ry: -0.003, rz: 0.0006 });

        /* ══════════════════════════════════════
           5. MATH SYMBOLS  + − × ÷ =
        ══════════════════════════════════════ */
        const symbols = [
            { sym: '+', pos: [-1.1, 2.1, -0.5], mat: cyan, s: 0.62, sp: 1.10, am: 0.28 },
            { sym: '-', pos: [0.9, 2.3, -0.6], mat: purple, s: 0.55, sp: 0.90, am: 0.22 },
            { sym: '×', pos: [4.1, -0.2, -0.8], mat: pink, s: 0.50, sp: 1.30, am: 0.24 },
            { sym: '÷', pos: [-3.9, -0.8, -0.6], mat: orange, s: 0.55, sp: 0.75, am: 0.30 },
            { sym: '=', pos: [0.1, -2.2, -0.4], mat: green, s: 0.60, sp: 0.85, am: 0.26 },
        ];

        symbols.forEach(({ sym, pos, mat, s, sp, am }) => {
            const g = new THREE.Group();
            const bw = 0.78 * s, bt = 0.17 * s, bd = 0.12 * s;

            if (sym === '+') {
                g.add(box(bw, bt, bd, mat));
                g.add(box(bt, bw, bd, mat));
            } else if (sym === '-') {
                g.add(box(bw, bt, bd, mat));
            } else if (sym === '×') {
                const a = box(bw, bt, bd, mat); a.rotation.z = Math.PI / 4; g.add(a);
                const b = box(bw, bt, bd, mat); b.rotation.z = -Math.PI / 4; g.add(b);
            } else if (sym === '÷') {
                g.add(box(bw, bt, bd, mat));
                const d1 = new THREE.Mesh(new THREE.SphereGeometry(bt * 0.7, 8, 8), mat); d1.position.y = bw * 0.42; g.add(d1);
                const d2 = new THREE.Mesh(new THREE.SphereGeometry(bt * 0.7, 8, 8), mat); d2.position.y = -bw * 0.42; g.add(d2);
            } else if (sym === '=') {
                const r1 = box(bw, bt, bd, mat); r1.position.y = bt * 1.1; g.add(r1);
                const r2 = box(bw, bt, bd, mat); r2.position.y = -bt * 1.1; g.add(r2);
            }

            g.position.set(...pos);
            scene.add(g);
            floaters.push({ g, by: pos[1], sp, am, ry: 0.008 * (Math.random() > 0.5 ? 1 : -1), rx: 0.004 * (Math.random() > 0.5 ? 1 : -1) });
        });

        /* ── particles ── */
        const PC = 160, pPos = new Float32Array(PC * 3), pCol = new Float32Array(PC * 3);
        const pal = [[0, 0.9, 1], [0.48, 0.3, 1], [0, 1, 0.53], [1, 0.84, 0], [1, 0.3, 0.56]];
        for (let i = 0; i < PC; i++) {
            pPos[i * 3] = (Math.random() - 0.5) * 16;
            pPos[i * 3 + 1] = (Math.random() - 0.5) * 10;
            pPos[i * 3 + 2] = (Math.random() - 0.5) * 5 - 2;
            const c = pal[i % pal.length];
            pCol[i * 3] = c[0]; pCol[i * 3 + 1] = c[1]; pCol[i * 3 + 2] = c[2];
        }
        const pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
        pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
        const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.042, vertexColors: true, transparent: true, opacity: 0.85 }));
        scene.add(particles);

        /* ── animate ── */
        let t = 0, camX = 0, camY = 0, animId;
        const animate = () => {
            animId = requestAnimationFrame(animate);
            t += 0.016;
            const m = mouseRef.current;
            m.x += (m.tx - m.x) * 0.07;
            m.y += (m.ty - m.y) * 0.07;
            m.hover += (m.th - m.hover) * 0.035;

            bgMat.uniforms.uMouse.value.set(m.x, m.y);
            bgMat.uniforms.uHover.value = m.hover;
            bgMat.uniforms.uTime.value = t;

            camX += ((m.x - 0.5) * 0.7 - camX) * 0.045;
            camY += ((m.y - 0.5) * 0.4 - camY) * 0.045;
            camera.position.x = camX;
            camera.position.y = -camY;
            camera.lookAt(0, 0, 0);

            floaters.forEach((f, i) => {
                f.g.position.y = f.by + Math.sin(t * f.sp + i * 1.57) * f.am;
                if (f.ry) f.g.rotation.y += f.ry;
                if (f.rx) f.g.rotation.x += f.rx;
                if (f.rz) f.g.rotation.z += f.rz;
            });

            pl1.position.x = 3 + (m.x - 0.5) * 2.5;
            pl1.position.y = 3 + (m.y - 0.5) * 2.0;
            pl1.intensity = 8 + m.hover * 14;
            pl2.intensity = 6 + m.hover * 8;

            particles.rotation.y += 0.0007;
            particles.rotation.x += 0.0003;
            renderer.render(scene, camera);
        };
        animate();

        const onMove = e => { mouseRef.current.tx = e.clientX / window.innerWidth; mouseRef.current.ty = 1 - (e.clientY / window.innerHeight); };
        const onEnter = () => { mouseRef.current.th = 1; };
        const onLeave = () => { mouseRef.current.th = 0; };
        const onResize = () => {
            const W = window.innerWidth, H = window.innerHeight;
            renderer.setSize(W, H);
            camera.aspect = W / H; camera.updateProjectionMatrix();
            bgMat.uniforms.uAspect.value = W / H;
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('resize', onResize);
        el.addEventListener('mouseenter', onEnter);
        el.addEventListener('mouseleave', onLeave);
        return () => {
            cancelAnimationFrame(animId);
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('resize', onResize);
            el.removeEventListener('mouseenter', onEnter);
            el.removeEventListener('mouseleave', onLeave);
            renderer.dispose();
            if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
        };
    }, []);

    return (
        <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden', background: '#060a0f', cursor: 'none' }}>
            <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&family=Syne:wght@300;400;500;700&display=swap');
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}

        .sp-cursor{
          position:fixed;pointer-events:none;z-index:9999;
          width:18px;height:18px;border-radius:50%;
          border:1.5px solid #00e5ff;
          transform:translate(-50%,-50%);
          mix-blend-mode:difference;
        }
        .sp-cursor-dot{
          position:fixed;pointer-events:none;z-index:9999;
          width:5px;height:5px;border-radius:50%;
          background:#00e5ff;
          transform:translate(-50%,-50%);
        }

        @keyframes ticker  {0%{transform:translateX(0)}100%{transform:translateX(-50%)}}
        @keyframes fadeUp  {from{opacity:0;transform:translateY(28px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pulseGlow{0%,100%{box-shadow:0 0 12px #00e5ff44}50%{box-shadow:0 0 28px #00e5ffaa,0 0 60px #00e5ff44}}
        @keyframes spinSlow {from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
        @keyframes blink    {0%,100%{opacity:1}50%{opacity:0}}

        .fade-1{animation:fadeUp 0.9s 0.1s both ease-out;}
        .fade-2{animation:fadeUp 0.9s 0.3s both ease-out;}
        .fade-3{animation:fadeUp 0.9s 0.5s both ease-out;}
        .fade-4{animation:fadeUp 0.9s 0.7s both ease-out;}
        .fade-5{animation:fadeUp 0.9s 0.9s both ease-out;}

        .cta-primary{
          background:#00e5ff;color:#030c14;
          border:none;padding:14px 36px;
          font-family:'Orbitron',sans-serif;font-size:12px;font-weight:700;letter-spacing:2px;
          cursor:pointer;border-radius:3px;
          animation:pulseGlow 2.5s infinite;
          transition:transform 0.15s,background 0.2s;
          text-transform:uppercase;
        }
        .cta-primary:hover{transform:scale(1.05);background:#40eeff;}

        .nav-link{
          color:#546e7a;font-size:12px;letter-spacing:1.5px;
          text-decoration:none;text-transform:uppercase;
          transition:color 0.2s;font-family:'Syne',sans-serif;
        }
        .nav-link:hover{color:#00e5ff;}

        .tag-badge{
          display:inline-flex;align-items:center;gap:6px;
          background:#00e5ff0d;border:1px solid #00e5ff33;
          border-radius:2px;padding:5px 12px;
          color:#00e5ff;font-size:10px;letter-spacing:2.5px;font-family:'Syne',sans-serif;
          text-transform:uppercase;
        }
        .tag-dot{width:5px;height:5px;border-radius:50%;background:#00e5ff;animation:blink 1.4s infinite;}
        .ticker-inner{display:flex;white-space:nowrap;animation:ticker 22s linear infinite;}
        .ticker-inner:hover{animation-play-state:paused;}
      `}</style>

            <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} />
            <CursorFollower />

            <div style={{ position: 'absolute', inset: 0, zIndex: 10, display: 'flex', flexDirection: 'column', fontFamily: "'Syne',sans-serif" }}>

                {/* NAV */}
                <nav className="fade-1" style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '22px 52px',
                    borderBottom: '1px solid #0e2a3a55',
                    backdropFilter: 'blur(4px)',
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                            width: 32, height: 32, borderRadius: 6,
                            background: 'linear-gradient(135deg,#00e5ff,#7c4dff)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            animation: 'spinSlow 12s linear infinite',
                        }}>
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                <rect x="2" y="2" width="5" height="5" rx="1" fill="#030c14" />
                                <rect x="9" y="2" width="5" height="5" rx="1" fill="#030c14" />
                                <rect x="2" y="9" width="5" height="5" rx="1" fill="#030c14" />
                                <circle cx="11.5" cy="11.5" r="2.5" fill="#030c14" />
                            </svg>
                        </div>
                        <span style={{ fontFamily: "'Orbitron',sans-serif", fontSize: 15, fontWeight: 700, color: '#e0f7fa', letterSpacing: 2 }}>
                            STUDY<span style={{ color: '#00e5ff' }}>FLOW</span>
                        </span>
                    </div>

                    <div style={{ display: 'flex', gap: 32 }}>
                        {['Sessions', 'Analytics', 'Schedule'].map(l => (
                            <a key={l} href="#" className="nav-link">{l}</a>
                        ))}
                    </div>

                    <button className="cta-primary" style={{ padding: '9px 22px', fontSize: 11 }}>
                        Get Started
                    </button>
                </nav>

                {/* HERO BODY */}
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', paddingLeft: 52 }}>
                    <div style={{ maxWidth: 560 }}>

                        <div className="tag-badge fade-2" style={{ marginBottom: 24 }}>
                            <span className="tag-dot" />
                            AI-POWERED STUDY PLANNER · NOW LIVE
                        </div>

                        <h1 className="fade-3" style={{
                            fontFamily: "'Orbitron',sans-serif",
                            fontSize: 'clamp(38px,6vw,78px)',
                            fontWeight: 900,
                            lineHeight: 1.0,
                            letterSpacing: '-1px',
                            color: '#e8f5ff',
                            marginBottom: 8,
                            textTransform: 'uppercase',
                        }}>
                            MASTER
                            <br />
                            <span style={{ WebkitTextStroke: '1.5px #00e5ff', color: 'transparent' }}>YOUR STUDY</span>
                            <br />
                            <span style={{ color: '#00e5ff', textShadow: '0 0 40px #00e5ffaa' }}>GAME</span>
                        </h1>

                        <p className="fade-4" style={{
                            color: '#4a7a8a', fontSize: 14, lineHeight: 1.75,
                            maxWidth: 440, marginTop: 20, marginBottom: 36,
                            letterSpacing: '0.3px',
                        }}>
                            Track study time, breaks &amp; revision in real-time.
                            Visualize your focus patterns with neon-lit charts designed
                            for students who mean business.
                        </p>

                        <div className="fade-5">
                            <button className="cta-primary" onClick={() => window.location.href = '/dashboard'}>Start Planning →</button>
                        </div>

                    </div>
                </div>

                {/* CORNER LABELS */}
                <div style={{ position: 'absolute', top: 90, right: 52, textAlign: 'right', pointerEvents: 'none' }}>
                    {['FOCUS', 'TRACK', 'ANALYZE'].map((w, i) => (
                        <div key={w} style={{
                            fontFamily: "'Orbitron',sans-serif",
                            fontSize: 10, letterSpacing: 4, color: '#0e2a3a',
                            marginBottom: 6,
                            animation: `fadeUp 0.9s ${0.6 + i * 0.2}s both ease-out`,
                        }}>{w}</div>
                    ))}
                </div>

                {/* HOVER HINT */}
                <div style={{
                    position: 'absolute', bottom: 80, right: 52,
                    color: '#1a3a4a', fontSize: 9, letterSpacing: 3, textTransform: 'uppercase',
                    animation: 'fadeUp 1s 1.4s both ease-out',
                    display: 'flex', alignItems: 'center', gap: 8,
                }}>
                    <div style={{ width: 24, height: 1, background: '#1a3a4a' }} />
                    MOVE CURSOR TO REVEAL
                    <div style={{ width: 24, height: 1, background: '#1a3a4a' }} />
                </div>

                {/* TICKER */}
                <div style={{
                    borderTop: '1px solid #0e2a3a', padding: '12px 0',
                    overflow: 'hidden', backdropFilter: 'blur(2px)',
                    animation: 'fadeUp 0.9s 1.2s both ease-out',
                }}>
                    <div className="ticker-inner">
                        {[...Array(2)].map((_, rep) => (
                            <span key={rep} style={{ display: 'flex' }}>
                                {['STUDY', '·', 'FOCUS', '·', 'REVISION', '·', 'BREAK', '·', 'TRACK', '·', 'PLAN', '·', 'ACHIEVE', '·', 'ANALYZE', '·', 'SUCCEED', '·', 'IMPROVE', '·', 'GOALS', '·', 'PROGRESS', '·'].map((word, i) => (
                                    <span key={i} style={{
                                        padding: '0 18px',
                                        color: word === '·' ? '#0e2a3a' : '#1e3a4a',
                                        fontSize: 11, letterSpacing: 3,
                                        fontFamily: "'Orbitron',sans-serif",
                                        fontWeight: word === '·' ? 400 : 700,
                                    }}>{word}</span>
                                ))}
                            </span>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

// ─── CURSOR ──────────────────────────────────────────────────────────────────
function CursorFollower() {
    const ringRef = useRef(null);
    const dotRef = useRef(null);
    const pos = useRef({ x: 0, y: 0, px: 0, py: 0 });

    useEffect(() => {
        let id;
        const onMove = e => { pos.current.px = e.clientX; pos.current.py = e.clientY; };
        window.addEventListener('mousemove', onMove);
        const loop = () => {
            id = requestAnimationFrame(loop);
            const p = pos.current;
            p.x += (p.px - p.x) * 0.14;
            p.y += (p.py - p.y) * 0.14;
            if (ringRef.current) { ringRef.current.style.left = p.x + 'px'; ringRef.current.style.top = p.y + 'px'; }
            if (dotRef.current) { dotRef.current.style.left = p.px + 'px'; dotRef.current.style.top = p.py + 'px'; }
        };
        loop();
        return () => { cancelAnimationFrame(id); window.removeEventListener('mousemove', onMove); };
    }, []);

    return (
        <>
            <div ref={ringRef} className="sp-cursor" />
            <div ref={dotRef} className="sp-cursor-dot" />
        </>
    );
}