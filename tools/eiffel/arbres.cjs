// Photographie les arbres du kit (assets/monde/nature.glb) sous trois angles : game/eiffel/arbres.webp.
// Usage : servir game/ puis  node tools/eiffel/arbres.cjs http://localhost:8131/ sortie.png ; la conversion en webp se fait avec Pillow (exact=True).
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.setDefaultTimeout(110000);
  p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto(process.argv[2] + 'eiffel/'); await p.waitForFunction(() => window.__eiffel); await p.evaluate(() => { __eiffel.arret = true; });
  const url = await p.evaluate(async () => {
    const THREE = await import('../lib/three.module.js'), { GLTFLoader } = await import('../lib/addons/loaders/GLTFLoader.js'), C = 384, cols = ['chene1', 'chene2', 'chene3', 'peuplier'], elev = [6, 34, 72];
    const g = await new GLTFLoader().loadAsync('../assets/monde/nature.glb'), tl = new THREE.TextureLoader(), ft = await tl.loadAsync('../assets/monde/feuilles.webp'), et = await tl.loadAsync('../assets/monde/ecorce_c.webp'); for (const t of [ft, et]) { t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; } et.wrapS = et.wrapT = THREE.RepeatWrapping;
    const mats = { feuille: new THREE.MeshLambertMaterial({ map: ft, alphaTest: 0.4, side: THREE.DoubleSide, vertexColors: true }), ecorce: new THREE.MeshLambertMaterial({ map: et, color: 0xb09880, vertexColors: true }) };
    mats.feuille.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
    const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setSize(C * 4, C * 3, false); R.setClearColor(0, 0); R.autoClear = false; R.setScissorTest(true);
    const out = {}; cols.forEach((n, i) => { const o = g.scene.children.find((q) => q.name === n).clone(true); o.position.set(0, 0, 0); o.traverse((m) => { if (m.isMesh) m.material = mats[m.material.name]; }); const S = new THREE.Scene(); S.add(o, new THREE.HemisphereLight(0xffffff, 0x8a9070, 2.5)); const u = new THREE.DirectionalLight(0xffffff, 1.0); u.position.set(0.3, 1, 0.5); S.add(u);
      o.updateMatrixWorld(true); const B = new THREE.Box3().setFromObject(o), c = B.getCenter(new THREE.Vector3()), r = Math.max(B.max.x - B.min.x, B.max.z - B.min.z, B.max.y - B.min.y) / 2 * 1.04; out[n] = [r, c.y - r, B.max.y];
      elev.forEach((e, k) => { const a = e * Math.PI / 180, cam = new THREE.OrthographicCamera(-r, r, r, -r, 0.1, 100); cam.position.set(c.x, c.y + Math.sin(a) * 40, c.z + Math.cos(a) * 40); cam.lookAt(c); R.setViewport(i * C, (2 - k) * C, C, C); R.setScissor(i * C, (2 - k) * C, C, C); R.render(S, cam); }); });
    console.log(JSON.stringify(out)); window.__cotes = out; return R.domElement.toDataURL('image/png');
  });
  console.log(await p.evaluate(() => JSON.stringify(__cotes))); fs.writeFileSync(process.argv[3], Buffer.from(url.split(',')[1], 'base64')); await b.close();
})();
