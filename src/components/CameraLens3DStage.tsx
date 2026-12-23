import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUpRight, Layers, Play, Scan, Aperture } from 'lucide-react';
import * as THREE from 'three';
import 'animejs/adapters/three';
import { animate, createTimeline, stagger, utils } from 'animejs';
import type { HomeData } from '../types';
import { categoryPath } from '../utils';

type LensMode = 'auto' | 'assembled' | 'blueprint' | 'exploded';

const STAGE_COPY = [
  {
    id: 'hero',
    code: '01 / OPTİK GİRİŞ',
    title: 'Fotoğrafçılık Tutkunuzun Profesyonel Adresi',
    body: 'Analog 35mm filmlerden full-frame aynasız gövdelere, DJI drone sistemlerinden stüdyo ışığına kadar Türkiye garantili fotoğraf ekipmanları.',
    ctaPrimary: { label: 'Mağazaya in', href: '#magaza' },
    ctaSecondary: { label: 'Tüm katalog', to: '/arama' },
  },
  {
    id: 'blueprint',
    code: '02 / MÜHENDİSLİK & YETKİ',
    title: '2004’ten beri Ankara merkez, Adana şube',
    body: 'Orfo Teknik Bilişim; Canon, Nikon, Sony, Fujifilm, DJI ve Kodak yetkili satıcısı olarak bireysel ve kurumsal ihtiyaçlara teknik destekle çözüm sunar.',
    metrics: [
      { value: '2004', label: 'Kuruluş yılı' },
      { value: '738', label: 'Katalog ürünü' },
      { value: '206', label: 'Kategori' },
      { value: '77', label: 'Marka' },
    ],
  },
  {
    id: 'exploded',
    code: '03 / KATMANLI KATALOG',
    title: 'Her optik katman, bir uzmanlık bölümü',
    body: 'Objektif grubundan 9 bıçaklı diyaframa, analog film gövdesinden metal bayonete kadar her fotoğraf disiplini tek çatı altında.',
    departments: [
      { label: 'Fotoğraf Makinesi', spec: '188 ürün', slug: 'fotograf-makineleri' },
      { label: 'Lens & Filtre', spec: '75 ürün', slug: 'lensler' },
      { label: 'Film & Analog', spec: '40 ürün', slug: 'film' },
      { label: 'Drone & Gimbal', spec: '57 ürün', slug: 'drone-1' },
      { label: 'Instax & Anlık', spec: '69 ürün', slug: 'instax-fotograf-makinesi' },
      { label: 'Işık, Ses & Tripod', spec: '87 ürün', slug: 'isik-1' },
    ],
  },
  {
    id: 'enter',
    code: '04 / NETLEME TAMAM',
    title: 'Kataloğu keşfetmeye hazır',
    body: '17:00’a kadar aynı gün kargo, 2.000 TL üzeri ücretsiz teslimat ve WhatsApp üzerinden doğrudan uzman desteği.',
    ctaPrimary: { label: 'Kataloğa başla', href: '#magaza' },
    ctaSecondary: { label: 'Kurumsal satış', to: '/kurumsal-satis' },
  },
];

function createBarrelTexture(label: string, accentHex = '#cf1e2f') {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#171716';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Fine brushed anodized grain
  for (let y = 0; y < canvas.height; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, y, canvas.width, 1);
  }

  // Calibrated tick marks
  for (let i = 0; i < 64; i++) {
    const x = (i / 64) * canvas.width;
    const major = i % 8 === 0;
    const medium = i % 4 === 0;
    ctx.fillStyle = major ? 'rgba(245,244,240,0.85)' : medium ? 'rgba(245,244,240,0.45)' : 'rgba(245,244,240,0.22)';
    ctx.fillRect(x, major ? 18 : 30, major ? 2.5 : 1.5, major ? 34 : 20);
  }

  // Engraved crisp label
  ctx.fillStyle = '#f2f0ea';
  ctx.font = '600 28px ui-monospace, SFMono-Regular, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, canvas.width * 0.25, 118);
  ctx.fillText(label, canvas.width * 0.75, 118);

  // Crimson index line
  ctx.fillStyle = accentHex;
  ctx.fillRect(canvas.width * 0.5 - 3, 12, 6, 46);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

function createFrontRingTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 1024);

  const cx = 512;
  const cy = 512;

  ctx.save();
  ctx.fillStyle = 'rgba(245,244,240,0.78)';
  ctx.font = '600 26px ui-monospace, SFMono-Regular, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const chars = 'ORFO OPTIK  ·  50MM  1:1.4  DG  ·  Ø67  ·  ANKARA  ·  '.split('');
  const radius = 432;
  chars.forEach((ch, idx) => {
    const angle = (idx / chars.length) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.translate(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  });

  // Outer fine reticle ring
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 468, 0, Math.PI * 2);
  ctx.stroke();

  // Spectral optical coating gauge segments (inspired by animejs hero ring)
  const arcs = [
    { start: -2.2, end: -1.1, color: '#cf1e2f' },
    { start: -0.95, end: -0.1, color: '#f5a524' },
    { start: 0.05, end: 1.05, color: '#2fd4a8' },
    { start: 1.2, end: 2.35, color: '#3b82f6' },
    { start: 2.5, end: 3.9, color: '#cf1e2f' },
  ];
  ctx.lineWidth = 7;
  for (const arc of arcs) {
    ctx.strokeStyle = arc.color;
    ctx.beginPath();
    ctx.arc(cx, cy, 488, arc.start, arc.end);
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

function buildCameraLensAssembly() {
  const root = new THREE.Group();
  root.name = 'Camera lens';
  const disposables: Array<{ dispose: () => void }> = [];
  const wireframeMeshes: THREE.LineSegments[] = [];
  const solidMaterials: THREE.Material[] = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const trackMat = <T extends THREE.Material>(m: T): T => {
    solidMaterials.push(m);
    disposables.push(m);
    return m;
  };

  const addEdgeOverlay = (mesh: THREE.Mesh, threshold = 24) => {
    const edges = track(new THREE.EdgesGeometry(mesh.geometry, threshold));
    const lineMat = track(
      new THREE.LineBasicMaterial({
        color: 0xe6e3da,
        transparent: true,
        opacity: 0,
      }),
    );
    const lines = new THREE.LineSegments(edges, lineMat);
    lines.renderOrder = 2;
    mesh.add(lines);
    wireframeMeshes.push(lines);
  };

  // Materials
  const anodizedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1a18,
      metalness: 0.78,
      roughness: 0.34,
    }),
  );
  const rubberGripMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x121211,
      metalness: 0.15,
      roughness: 0.86,
    }),
  );
  const crimsonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcf1e2f,
      metalness: 0.42,
      roughness: 0.28,
      emissive: 0x3b0509,
      emissiveIntensity: 0.55,
    }),
  );
  const steelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbcbab2,
      metalness: 0.94,
      roughness: 0.2,
    }),
  );
  const brassPinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4a64a,
      metalness: 0.9,
      roughness: 0.25,
    }),
  );
  const glassFrontMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x182530,
      metalness: 0.18,
      roughness: 0.06,
      reflectivity: 1,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.56,
    }),
  );
  const glassElementMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x7cb5c9,
      metalness: 0.12,
      roughness: 0.08,
      clearcoat: 1,
      transparent: true,
      opacity: 0.34,
    }),
  );
  const irisBladeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x20201e,
      metalness: 0.72,
      roughness: 0.42,
      side: THREE.DoubleSide,
    }),
  );

  const focusTex = track(createBarrelTexture('0.45m   0.7m   1.2m   3m   ∞   50MM 1:1.4'));
  const focusLabelMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: focusTex,
      metalness: 0.55,
      roughness: 0.42,
    }),
  );

  const apertureTex = track(createBarrelTexture('f/1.4   2   2.8   4   5.6   8   11   16'));
  const apertureLabelMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: apertureTex,
      metalness: 0.55,
      roughness: 0.42,
    }),
  );

  const frontPlateTex = track(createFrontRingTexture());
  const frontPlateMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: frontPlateTex,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  // Helper to build a knurled cylinder ring
  const makeKnurledRing = (radius: number, length: number, ridgeCount: number, mat: THREE.Material) => {
    const g = new THREE.Group();
    const core = new THREE.Mesh(track(new THREE.CylinderGeometry(radius, radius, length, 64, 1, true)), mat);
    core.rotation.x = Math.PI / 2;
    addEdgeOverlay(core, 35);
    g.add(core);

    const ridgeGeo = track(new THREE.BoxGeometry(0.032, 0.048, length * 0.94));
    for (let i = 0; i < ridgeCount; i++) {
      const a = (i / ridgeCount) * Math.PI * 2;
      const ridge = new THREE.Mesh(ridgeGeo, mat);
      ridge.position.set(Math.cos(a) * (radius + 0.012), Math.sin(a) * (radius + 0.012), 0);
      ridge.rotation.z = a + Math.PI / 2;
      g.add(ridge);
    }
    return g;
  };

  // Helper for hollow machined bezel
  const makeBezel = (outer: number, inner: number, length: number, mat: THREE.Material) => {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, outer, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, inner, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const geo = track(
      new THREE.ExtrudeGeometry(shape, {
        depth: length,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: 0.025,
        bevelThickness: 0.025,
        curveSegments: 64,
      }),
    );
    geo.translate(0, 0, -length / 2);
    const mesh = new THREE.Mesh(geo, mat);
    addEdgeOverlay(mesh, 28);
    return mesh;
  };

  // GROUP 1: Front Filter Thread & Spectral Coating Gauge Ring
  const frontFilter = new THREE.Group();
  frontFilter.name = 'Front filter ring';
  frontFilter.add(makeBezel(1.52, 1.24, 0.36, anodizedMat));
  const frontRedRing = new THREE.Mesh(track(new THREE.TorusGeometry(1.525, 0.032, 16, 80)), crimsonMat);
  frontRedRing.position.z = 0.06;
  frontFilter.add(frontRedRing);
  const frontPlate = new THREE.Mesh(track(new THREE.PlaneGeometry(3.48, 3.48)), frontPlateMat);
  frontPlate.name = 'Optical coating gauge';
  frontPlate.position.z = 0.21;
  frontFilter.add(frontPlate);
  root.add(frontFilter);

  // GROUP 2: Front Convex Optical Glass Group
  const frontGlass = new THREE.Group();
  frontGlass.name = 'Front glass group';
  const frontDomeGeo = track(new THREE.SphereGeometry(1.38, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.36));
  frontDomeGeo.rotateX(Math.PI / 2);
  frontDomeGeo.scale(1, 1, 0.52);
  const frontDome = new THREE.Mesh(frontDomeGeo, glassFrontMat);
  frontDome.position.z = -0.34;
  addEdgeOverlay(frontDome, 18);
  frontGlass.add(frontDome);
  frontGlass.add(makeBezel(1.36, 1.18, 0.14, anodizedMat));
  root.add(frontGlass);

  // GROUP 3: 9-Blade Mechanical Iris Diaphragm
  const apertureGroup = new THREE.Group();
  apertureGroup.name = 'Iris diaphragm';
  apertureGroup.add(makeBezel(1.32, 1.02, 0.16, anodizedMat));
  const irisPivotGroup = new THREE.Group();
  const irisBlades: THREE.Group[] = [];
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.quadraticCurveTo(0.45, 0.22, 0.92, 0.08);
  bladeShape.lineTo(0.84, -0.34);
  bladeShape.quadraticCurveTo(0.32, -0.18, 0, 0);
  const bladeGeo = track(new THREE.ShapeGeometry(bladeShape));
  for (let i = 0; i < 9; i++) {
    const carrier = new THREE.Group();
    const angle = (i / 9) * Math.PI * 2;
    carrier.position.set(Math.cos(angle) * 0.96, Math.sin(angle) * 0.96, 0);
    carrier.userData.baseAngle = angle + Math.PI * 0.82;
    carrier.rotation.z = carrier.userData.baseAngle;
    const blade = new THREE.Mesh(bladeGeo, irisBladeMat);
    addEdgeOverlay(blade, 15);
    carrier.add(blade);
    irisBlades.push(carrier);
    irisPivotGroup.add(carrier);
  }
  apertureGroup.add(irisPivotGroup);
  root.add(apertureGroup);

  // GROUP 4: Knurled Focus Barrel
  const focusBarrel = new THREE.Group();
  focusBarrel.name = 'Focus barrel';
  const focusBody = new THREE.Mesh(track(new THREE.CylinderGeometry(1.48, 1.46, 0.96, 64, 1, true)), focusLabelMat);
  focusBody.rotation.x = Math.PI / 2;
  addEdgeOverlay(focusBody, 35);
  focusBarrel.add(focusBody);
  const focusGrip = makeKnurledRing(1.5, 0.56, 72, rubberGripMat);
  focusGrip.position.z = 0.06;
  focusBarrel.add(focusGrip);
  root.add(focusBarrel);

  // GROUP 5: Internal Cemented Doublet Glass Group
  const middleOptics = new THREE.Group();
  middleOptics.name = 'Middle doublet';
  middleOptics.add(makeBezel(1.34, 0.96, 0.34, steelMat));
  const midLensGeo = track(new THREE.SphereGeometry(0.95, 40, 20));
  midLensGeo.scale(1, 1, 0.24);
  const midLens = new THREE.Mesh(midLensGeo, glassElementMat);
  addEdgeOverlay(midLens, 16);
  middleOptics.add(midLens);
  root.add(middleOptics);

  // GROUP 6: Aperture Control Ring & Housing
  const apertureRing = new THREE.Group();
  apertureRing.name = 'Aperture ring';
  const apBody = new THREE.Mesh(track(new THREE.CylinderGeometry(1.44, 1.4, 0.68, 64, 1, true)), apertureLabelMat);
  apBody.rotation.x = Math.PI / 2;
  addEdgeOverlay(apBody, 35);
  apertureRing.add(apBody);
  const apKnurl = makeKnurledRing(1.45, 0.26, 60, anodizedMat);
  apKnurl.position.z = -0.14;
  apertureRing.add(apKnurl);
  root.add(apertureRing);

  // GROUP 7: Rear Optical Group
  const rearOptics = new THREE.Group();
  rearOptics.name = 'Rear optical group';
  rearOptics.add(makeBezel(1.24, 0.78, 0.32, anodizedMat));
  const rearGlassGeo = track(new THREE.SphereGeometry(0.76, 36, 18));
  rearGlassGeo.scale(1, 1, 0.28);
  const rearGlass = new THREE.Mesh(rearGlassGeo, glassElementMat);
  addEdgeOverlay(rearGlass, 18);
  rearOptics.add(rearGlass);
  root.add(rearOptics);

  // GROUP 8: Machined Stainless Bayonet Mount & Contact Pins
  const mountFlange = new THREE.Group();
  mountFlange.name = 'Bayonet mount';
  mountFlange.add(makeBezel(1.38, 0.92, 0.24, steelMat));
  const mountDot = new THREE.Mesh(track(new THREE.SphereGeometry(0.055, 16, 16)), crimsonMat);
  mountDot.position.set(0, 1.38, 0.06);
  mountFlange.add(mountDot);
  // Gold electronic mount pins
  for (let i = 0; i < 8; i++) {
    const a = -0.9 + (i / 7) * 1.8 - Math.PI / 2;
    const pin = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.032, 0.08, 12)), brassPinMat);
    pin.rotation.x = Math.PI / 2;
    pin.position.set(Math.cos(a) * 1.02, Math.sin(a) * 1.02, -0.12);
    mountFlange.add(pin);
  }
  root.add(mountFlange);

  const layers = [
    { group: frontFilter, assembledZ: 1.56, explodedZ: 3.15 },
    { group: frontGlass, assembledZ: 1.24, explodedZ: 2.25 },
    { group: apertureGroup, assembledZ: 0.78, explodedZ: 1.3 },
    { group: focusBarrel, assembledZ: 0.44, explodedZ: 0.42 },
    { group: middleOptics, assembledZ: -0.02, explodedZ: -0.45 },
    { group: apertureRing, assembledZ: -0.48, explodedZ: -1.32 },
    { group: rearOptics, assembledZ: -0.88, explodedZ: -2.18 },
    { group: mountFlange, assembledZ: -1.24, explodedZ: -3.02 },
  ];

  // Start assembled
  for (const layer of layers) {
    layer.group.position.z = layer.assembledZ;
  }

  return {
    root,
    layers,
    irisBlades,
    frontPlate,
    focusBarrel,
    apertureRing,
    wireframeMeshes,
    solidMaterials,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

export function CameraLens3DStage({ home }: { home: HomeData }) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<LensMode>('auto');

  const [mode, setMode] = useState<LensMode>('auto');
  const [stageIdx, setStageIdx] = useState(0);
  const [webglReady, setWebglReady] = useState(true);
  const [irisLabel, setIrisLabel] = useState('f/1.4');

  const reducedMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  // Animate stage copy change cleanly with anime.js
  useEffect(() => {
    if (reducedMotion || !wrapperRef.current) return;
    const panel = wrapperRef.current.querySelector<HTMLElement>('.lens-stage-copy');
    if (!panel) return;
    const items = panel.querySelectorAll<HTMLElement>('[data-stage-item]');
    const anim = createTimeline({ id: 'Stage copy enter', defaults: { ease: 'out(4)' } });
    anim.add(items, {
      id: 'Copy items rise',
      opacity: { from: 0, to: 1 },
      y: { from: 14, to: 0 },
      duration: 460,
      delay: stagger(45),
    });
    anim.init();
    return () => {
      anim.pause();
    };
  }, [stageIdx, reducedMotion]);

  useEffect(() => {
    const host = canvasHostRef.current;
    const wrapper = wrapperRef.current;
    if (!host || !wrapper) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglReady(false);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0, 9.8);

    // Architectural studio three-point lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfffaf2, 2.2);
    keyLight.position.set(4.5, 5.2, 6.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc8dcf8, 1.5);
    rimLight.position.set(-5.2, 2.5, -4.0);
    scene.add(rimLight);

    const crimsonKick = new THREE.PointLight(0xcf1e2f, 2.4, 14);
    crimsonKick.position.set(2.4, -2.6, 3.2);
    scene.add(crimsonKick);

    const lens = buildCameraLensAssembly();
    scene.add(lens.root);

    // Expose editable lens rig parameters & timeline for @animatorkit/editor
    utils.set(lens.root, {
      id: 'Lens assembly rig',
      scale: 1,
    });
    const lensGaugeLoop = animate(lens.frontPlate, {
      id: 'Coating gauge spin',
      rotateZ: { from: 0, to: 360 },
      duration: 28000,
      ease: 'linear',
      loop: true,
    });
    const lensScrollTl = createTimeline({ id: 'Camera lens scroll', autoplay: false });
    lensScrollTl.label('Blueprint', 300);
    lensScrollTl.label('Explode', 620);
    lensScrollTl.label('Reassemble', 900);
    lensScrollTl.add(lens.layers[0].group, { id: 'Filter ring offset', z: { from: 1.56, to: 3.15 }, duration: 360, ease: 'inOut(2.5)' }, 'Blueprint');
    lensScrollTl.add(lens.layers[1].group, { id: 'Front glass offset', z: { from: 1.24, to: 2.25 }, duration: 360, ease: 'inOut(2.5)' }, 'Blueprint');
    lensScrollTl.add(lens.layers[2].group, { id: 'Iris group offset', z: { from: 0.78, to: 1.3 }, duration: 360, ease: 'inOut(2.5)' }, 'Blueprint');
    lensScrollTl.add(lens.layers[4].group, { id: 'Doublet offset', z: { from: -0.02, to: -0.45 }, duration: 360, ease: 'inOut(2.5)' }, 'Blueprint');
    lensScrollTl.add(lens.layers[5].group, { id: 'Aperture ring offset', z: { from: -0.48, to: -1.32 }, duration: 360, ease: 'inOut(2.5)' }, 'Blueprint');
    lensScrollTl.add(lens.layers[6].group, { id: 'Rear group offset', z: { from: -0.88, to: -2.18 }, duration: 360, ease: 'inOut(2.5)' }, 'Blueprint');
    lensScrollTl.add(lens.layers[7].group, { id: 'Bayonet offset', z: { from: -1.24, to: -3.02 }, duration: 360, ease: 'inOut(2.5)' }, 'Blueprint');
    lensScrollTl.init();

    const resize = () => {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();

    // Pointer tilt tracking
    let ptrX = 0;
    let ptrY = 0;
    const onPointer = (e: PointerEvent) => {
      ptrX = (e.clientX / window.innerWidth - 0.5) * 2;
      ptrY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('resize', resize);

    let scrollProgress = 0;
    let smoothProgress = 0;
    let currentExplode = 0;
    let currentWireframe = 0;
    let currentStage = 0;
    let rafId = 0;
    const startMs = performance.now();

    const updateScroll = () => {
      const rect = wrapper.getBoundingClientRect();
      const maxScroll = Math.max(1, wrapper.offsetHeight - window.innerHeight);
      const raw = Math.max(0, Math.min(1, -rect.top / maxScroll));
      scrollProgress = raw;
      const nextStage = raw < 0.25 ? 0 : raw < 0.52 ? 1 : raw < 0.82 ? 2 : 3;
      if (nextStage !== currentStage) {
        currentStage = nextStage;
        setStageIdx(nextStage);
        setIrisLabel(nextStage === 0 ? 'f/1.4' : nextStage === 1 ? 'f/2.8' : nextStage === 2 ? 'f/5.6' : 'f/2.0');
      }
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${raw})`;
      }
    };
    window.addEventListener('scroll', updateScroll, { passive: true });
    updateScroll();

    const renderLoop = () => {
      const elapsed = (performance.now() - startMs) / 1000;
      smoothProgress += (scrollProgress - smoothProgress) * (reducedMotion ? 1 : 0.08);
      const p = smoothProgress;
      const activeMode = modeRef.current;

      // Determine target explode (0..1) and wireframe blueprint (0..1)
      let targetExplode = 0;
      let targetWire = 0;
      let targetRotY = -0.22 + ptrX * 0.22;
      let targetRotX = 0.08 + ptrY * 0.16;
      const isWide = window.innerWidth > 960;
      let targetCamX = isWide ? -1.85 : 0;
      let targetCamZ = isWide ? 9.4 : 11.4;

      if (activeMode === 'exploded') {
        targetExplode = 1;
        targetWire = 0.3;
        targetRotY = -0.82 + ptrX * 0.26;
        targetRotX = 0.24 + ptrY * 0.14;
        targetCamX = isWide ? -2.1 : 0;
        targetCamZ = isWide ? 11.4 : 13.4;
      } else if (activeMode === 'blueprint') {
        targetExplode = 0.34;
        targetWire = 0.94;
        targetRotY = -1.02 + ptrX * 0.2;
        targetRotX = 0.18 + ptrY * 0.12;
        targetCamX = isWide ? -1.95 : 0;
        targetCamZ = isWide ? 10.2 : 12.2;
      } else if (activeMode === 'assembled') {
        targetExplode = 0;
        targetWire = 0;
        targetRotY = -0.18 + ptrX * 0.26;
        targetRotX = 0.08 + ptrY * 0.14;
        targetCamZ = isWide ? 9.2 : 11.2;
      } else {
        // Scroll-choreographed timeline mirroring the animejs video flow
        if (p < 0.26) {
          const t = p / 0.26;
          targetRotY = THREE.MathUtils.lerp(-0.18, -0.88, t) + ptrX * 0.2;
          targetRotX = THREE.MathUtils.lerp(0.06, 0.2, t) + ptrY * 0.12;
          targetExplode = 0;
          targetWire = t * 0.24;
          targetCamX = isWide ? THREE.MathUtils.lerp(-1.85, -2.0, t) : 0;
          targetCamZ = THREE.MathUtils.lerp(isWide ? 9.2 : 11.4, isWide ? 10.2 : 12.4, t);
        } else if (p < 0.54) {
          const t = (p - 0.26) / 0.28;
          targetRotY = THREE.MathUtils.lerp(-0.88, -1.14, t) + ptrX * 0.18;
          targetRotX = THREE.MathUtils.lerp(0.2, 0.26, t) + ptrY * 0.12;
          targetExplode = THREE.MathUtils.lerp(0.06, 0.5, t);
          targetWire = THREE.MathUtils.lerp(0.24, 0.94, Math.sin(t * Math.PI * 0.65));
          targetCamX = isWide ? -2.05 : 0;
          targetCamZ = isWide ? 10.8 : 12.8;
        } else if (p < 0.84) {
          const t = (p - 0.54) / 0.3;
          targetRotY = THREE.MathUtils.lerp(-1.14, -0.78, t) + ptrX * 0.2;
          targetRotX = THREE.MathUtils.lerp(0.26, 0.22, t) + ptrY * 0.12;
          targetExplode = Math.sin(t * Math.PI) * 0.5 + 0.5;
          targetWire = THREE.MathUtils.lerp(0.85, 0.2, t);
          targetCamX = isWide ? -2.25 : 0;
          targetCamZ = isWide ? 11.8 : 13.8;
        } else {
          const t = (p - 0.84) / 0.16;
          targetRotY = THREE.MathUtils.lerp(-0.78, -0.08, t) + ptrX * 0.16;
          targetRotX = THREE.MathUtils.lerp(0.22, 0.02, t) + ptrY * 0.08;
          targetExplode = THREE.MathUtils.lerp(0.4, 0, t);
          targetWire = THREE.MathUtils.lerp(0.2, 0, t);
          targetCamX = isWide ? THREE.MathUtils.lerp(-2.0, -1.75, t) : 0;
          targetCamZ = THREE.MathUtils.lerp(isWide ? 10.8 : 12.4, isWide ? 8.6 : 10.8, t);
        }
      }

      currentExplode += (targetExplode - currentExplode) * 0.09;
      currentWireframe += (targetWire - currentWireframe) * 0.08;

      lens.root.rotation.y += (targetRotY - lens.root.rotation.y) * 0.09;
      lens.root.rotation.x += (targetRotX - lens.root.rotation.x) * 0.09;
      lens.root.position.y = Math.sin(elapsed * 0.7) * 0.06;

      camera.position.x += (targetCamX - camera.position.x) * 0.07;
      camera.position.z += (targetCamZ - camera.position.z) * 0.08;
      camera.lookAt(targetCamX + (isWide ? 0.25 : 0), 0, 0);

      // Seek the Anime.js 3D exploded lens timeline in sync with scroll or manual mode
      const timelineTarget =
        activeMode === 'exploded'
          ? 660
          : activeMode === 'blueprint'
            ? 430
            : activeMode === 'assembled'
              ? 0
              : Math.max(0, Math.min(1, currentExplode)) * 360 + (currentExplode > 0.001 ? 300 : 0);
      lensScrollTl.seek(timelineTarget);

      // Focus and aperture barrels respond smoothly to scroll
      lens.focusBarrel.rotation.z = p * 2.2;
      lens.apertureRing.rotation.z = -p * 1.6;

      // Animate 9-blade iris diaphragm smoothly
      const irisDelta = Math.sin(elapsed * 0.85) * 0.1 + currentExplode * 0.22 - p * 0.14;
      for (const carrier of lens.irisBlades) {
        carrier.rotation.z = (carrier.userData.baseAngle || 0) + irisDelta;
      }

      // Update wireframe CAD overlay opacity
      for (const line of lens.wireframeMeshes) {
        const mat = line.material as THREE.LineBasicMaterial;
        mat.opacity = currentWireframe * 0.65;
      }

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(renderLoop);
    };

    rafId = window.requestAnimationFrame(renderLoop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', updateScroll);
      lensGaugeLoop.revert();
      lensScrollTl.revert();
      lens.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [reducedMotion]);

  const currentCopy = STAGE_COPY[stageIdx] || STAGE_COPY[0];

  const triggerMode = (next: LensMode) => {
    setMode(next);
    if (!reducedMotion && wrapperRef.current) {
      const buttons = wrapperRef.current.querySelectorAll('.lens-mode-btn');
      animate(buttons, { id: 'Mode pill press', scale: { from: 0.96, to: 1 }, duration: 240, ease: 'out(4)' });
    }
  };

  return (
    <section ref={wrapperRef} className="lens-cinema-track" aria-label={home.tagline}>
      <div className="lens-cinema-sticky">
        {/* Background subtle drafting grid fading cleanly inside dark stage */}
        <div className="lens-blueprint-grid" aria-hidden="true" />

        {/* Real 3D Three.js Camera Lens Canvas */}
        <div ref={canvasHostRef} className="lens-canvas-host" aria-hidden="true" />

        {!webglReady && (
          <div className="lens-fallback-notice">
            <Aperture size={48} strokeWidth={1.2} />
            <span>Orfo Teknik · 50mm f/1.4</span>
          </div>
        )}

        {/* Foreground Editorial Copy Overlay (Left Column) */}
        <div className="lens-stage-overlay">
          <div className="lens-stage-copy" key={currentCopy.id}>
            <span className="lens-stage-kicker" data-stage-item>
              <span className="optical-dot" aria-hidden="true" />
              {currentCopy.code}
            </span>
            <h1 data-stage-item>{currentCopy.title}</h1>
            <p className="lens-stage-body" data-stage-item>{currentCopy.body}</p>

            {'ctaPrimary' in currentCopy && currentCopy.ctaPrimary && (
              <div className="lens-stage-actions" data-stage-item>
                <a href={currentCopy.ctaPrimary.href} className="btn-crimson" data-af-target="control">
                  <span>{currentCopy.ctaPrimary.label}</span>
                  <ArrowDown size={15} strokeWidth={1.75} />
                </a>
                {currentCopy.ctaSecondary && (
                  <Link to={currentCopy.ctaSecondary.to} className="btn-ghost-dark" data-af-target="control">
                    {currentCopy.ctaSecondary.label}
                  </Link>
                )}
              </div>
            )}

            {'metrics' in currentCopy && currentCopy.metrics && (
              <div className="lens-stage-metrics" data-stage-item>
                {currentCopy.metrics.map((m) => (
                  <div key={m.label}>
                    <strong>{m.value}</strong>
                    <span>{m.label}</span>
                  </div>
                ))}
              </div>
            )}

            {'departments' in currentCopy && currentCopy.departments && (
              <div className="lens-stage-depts" data-stage-item>
                {currentCopy.departments.map((d) => (
                  <Link key={d.slug} to={categoryPath(d.slug)} className="lens-dept-chip" data-af-target="control">
                    <div>
                      <strong>{d.label}</strong>
                      <span>{d.spec}</span>
                    </div>
                    <ArrowUpRight size={14} strokeWidth={1.6} />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Precision Control HUD */}
        <div className="lens-cinema-hud">
          <div className="lens-telemetry">
            <span>50mm · {irisLabel}</span>
            <span className="lens-tel-sep">|</span>
            <span>9 Bıçak</span>
            <span className="lens-tel-sep">|</span>
            <span>0.45m – ∞</span>
          </div>

          <div className="lens-mode-switch" role="group" aria-label="3D Lens görünüm modu">
            <button
              type="button"
              className={mode === 'auto' ? 'lens-mode-btn active' : 'lens-mode-btn'}
              onClick={() => triggerMode('auto')}
              data-af-target="control"
            >
              <Play size={13} strokeWidth={1.7} /><span>Kaydırmalı</span>
            </button>
            <button
              type="button"
              className={mode === 'assembled' ? 'lens-mode-btn active' : 'lens-mode-btn'}
              onClick={() => triggerMode('assembled')}
              data-af-target="control"
            >
              <Aperture size={13} strokeWidth={1.7} />
              <span>Gövde</span>
            </button>
            <button
              type="button"
              className={mode === 'blueprint' ? 'lens-mode-btn active' : 'lens-mode-btn'}
              onClick={() => triggerMode('blueprint')}
              data-af-target="control"
            >
              <Scan size={13} strokeWidth={1.7} />
              <span>Plan</span>
            </button>
            <button
              type="button"
              className={mode === 'exploded' ? 'lens-mode-btn active' : 'lens-mode-btn'}
              onClick={() => triggerMode('exploded')}
              data-af-target="control"
            >
              <Layers size={13} strokeWidth={1.7} />
              <span>Patlatılmış</span>
            </button>
          </div>

          <a href="#magaza" className="lens-skip-link" data-af-target="control">
            <span>Mağazaya atla</span>
            <ArrowDown size={14} strokeWidth={1.75} />
          </a>
        </div>

        <div className="lens-scroll-rail" aria-hidden="true">
          <div ref={progressBarRef} className="lens-scroll-rail-fill" />
        </div>
      </div>
    </section>
  );
}