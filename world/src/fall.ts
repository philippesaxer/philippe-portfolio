import * as THREE from 'three';

// A separate scene keeps the journey responsive while the room is prepared.
export class FallScene {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(82, innerWidth / innerHeight, 0.06, 100);
  portal: THREE.ShaderMaterial;
  particles: THREE.LineSegments;
  orbit = new THREE.Group();
  ribbons = new THREE.Group();
  fragments = new THREE.Group();
  tunnelMaterial: THREE.ShaderMaterial;
  preview = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: true });
  previewCamera = new THREE.PerspectiveCamera(65, 1, 0.08, 80);
  previewReady = false;

  constructor() {
    this.scene.background = new THREE.Color(0x0a1c13);
    this.scene.fog = new THREE.FogExp2(0x0a1c13, 0.022);
    this.camera.up.set(0, 0, -1);
    this.previewCamera.position.set(-2.2, 2.6, 3.8);
    this.previewCamera.lookAt(0, 1.6, -4.0);
    this.scene.add(new THREE.HemisphereLight(0xc6e8c4, 0x0c1d13, 1.5));
    const light = new THREE.PointLight(0xa3e6a3, 75, 28, 2);
    light.position.set(0, 4, 0);
    this.scene.add(light);

    // Flowing light on the curved walls gives the journey depth at every angle.
    this.tunnelMaterial = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      vertexShader:
        'varying vec3 vPosition; void main(){vPosition=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: [
        'varying vec3 vPosition;',
        'uniform float time;',
        'void main(){',
        '  float a=atan(vPosition.z,vPosition.x);',
        '  float flow=sin(a*3.0-vPosition.y*.10+time*.16)*.5+.5;',
        '  float beam=pow(max(0.0,cos(a*8.0+vPosition.y*.16+time*.12)),14.0);',
        '  vec3 col=mix(vec3(.008,.027,.016),vec3(.025,.095,.048),flow);',
        '  col+=vec3(.025,.08,.038)*beam;',
        '  gl_FragColor=vec4(col,1.0);',
        '  #include <colorspace_fragment>',
        '}',
      ].join('\n'),
      side: THREE.BackSide,
      toneMapped: false,
    });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(6.9, 5.4, 38, 96, 1, true), this.tunnelMaterial);
    shaft.position.y = 20;
    this.scene.add(shaft);

    // Curved filaments, segmented rings and floating facets move at different depths.
    this.scene.add(this.ribbons, this.fragments);
    const filamentMaterials = [
      new THREE.MeshBasicMaterial({
        color: 0xb4e0b1,
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
      new THREE.MeshBasicMaterial({
        color: 0xe4d2a4,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    ];
    for (let i = 0; i < 12; i++) {
      const points: THREE.Vector3[] = [];
      for (let j = 0; j <= 100; j++) {
        const y = 2 + j * 0.35,
          angle = (i * Math.PI * 2) / 12 + y * 0.07;
        const radius = 5.16 + (y / 38) * 1.48;
        points.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
      }
      const ribbon = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 150, i % 3 === 0 ? 0.035 : 0.018, 6, false),
        filamentMaterials[i % 3 === 0 ? 1 : 0],
      );
      this.ribbons.add(ribbon);
    }
    const instanceTransform = new THREE.Object3D();
    for (const y of [7, 15, 23, 31, 37]) {
      const radius = 5.22 + (y / 38) * 1.48;
      for (let variant = 0; variant < 2; variant++) {
        const geometry = new THREE.TorusGeometry(radius, 0.028, 6, 20, Math.PI / 13);
        const arc = new THREE.InstancedMesh(geometry, filamentMaterials[variant], variant === 1 ? 3 : 9);
        let count = 0;
        for (let i = 0; i < 12; i++) {
          if ((i % 4 === 0 ? 1 : 0) !== variant) continue;
          instanceTransform.position.set(0, y, 0);
          instanceTransform.rotation.set(Math.PI / 2, 0, (i * Math.PI) / 6);
          instanceTransform.scale.set(1, 1, 1);
          instanceTransform.updateMatrix();
          arc.setMatrixAt(count++, instanceTransform.matrix);
        }
        this.ribbons.add(arc);
      }
    }
    const facetGeometry = new THREE.OctahedronGeometry(1, 0);
    const facetMaterials = [
      new THREE.MeshStandardMaterial({
        color: 0x8fbd91,
        emissive: 0x315c3c,
        emissiveIntensity: 0.45,
        metalness: 0.35,
        roughness: 0.4,
      }),
      new THREE.MeshStandardMaterial({
        color: 0xd3c596,
        emissive: 0x56492c,
        emissiveIntensity: 0.32,
        metalness: 0.45,
        roughness: 0.4,
      }),
    ];
    let fieldSeed = 7341;
    const fieldRand = () => {
      fieldSeed = (fieldSeed * 16807) % 2147483647;
      return fieldSeed / 2147483647;
    };
    const facetMeshes = [
      new THREE.InstancedMesh(facetGeometry, facetMaterials[0], 48),
      new THREE.InstancedMesh(facetGeometry, facetMaterials[1], 12),
    ];
    const facetCounts = [0, 0];
    for (let i = 0; i < 60; i++) {
      const y = 2 + fieldRand() * 34,
        angle = fieldRand() * Math.PI * 2,
        radius = 4.7 + fieldRand() * 1.45;
      const scale = 0.06 + fieldRand() * 0.1,
        variant = i % 5 === 0 ? 1 : 0;
      instanceTransform.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      instanceTransform.scale.set(scale, scale * (2 + fieldRand() * 3), scale);
      instanceTransform.rotation.set(fieldRand(), fieldRand() * Math.PI, fieldRand() * 0.8);
      instanceTransform.updateMatrix();
      facetMeshes[variant].setMatrixAt(facetCounts[variant]++, instanceTransform.matrix);
    }
    this.fragments.add(...facetMeshes);
    const metal = new THREE.MeshStandardMaterial({ color: 0x859f83, metalness: 0.65, roughness: 0.35 });
    const luminous = new THREE.MeshBasicMaterial({
      color: 0xb9e2b0,
      transparent: true,
      opacity: 0.62,
      toneMapped: false,
    });
    for (let y = 3.6; y < 38; y += 4.2) {
      const radius = 5.4 + (y / 38) * 1.5;
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.035, 8, 80), metal);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = y;
      this.scene.add(hoop);
      const strip = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.12, 0.012, 6, 80), luminous);
      strip.rotation.x = Math.PI / 2;
      strip.position.y = y - 0.12;
      this.scene.add(strip);
    }

    // The portal reveals an actual view of the room once its assets are ready.
    this.portal = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 }, worldMap: { value: this.preview.texture }, worldReady: { value: 0 } },
      vertexShader:
        'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: [
        'varying vec2 vUv;',
        'uniform float time;',
        'uniform sampler2D worldMap;',
        'uniform float worldReady;',
        'void main(){',
        '  vec2 p=(vUv-.5)*2.0;',
        '  float r=length(p);',
        '  if(r>1.0)discard;',
        '  float a=atan(p.y,p.x);',
        '  float wave=sin(18.0*r-2.4*time+2.0*a)*.5+.5;',
        '  vec3 mist=mix(vec3(.035,.14,.08),vec3(.25,.48,.26),wave*.4+(1.0-r)*.35);',
        '  float edge=smoothstep(.80,.97,r);',
        '  vec2 uv=.5+(vUv-.5)*(.88+.012*sin(time*1.5+r*12.0));',
        '  vec3 world=texture2D(worldMap,uv).rgb;',
        '  vec3 col=mix(mist,world,worldReady*(1.0-edge)*.96);',
        '  col+=vec3(.28,.54,.26)*pow(max(0.0,1.0-abs(r-.93)*13.0),4.0)*step(.85,r);',
        '  gl_FragColor=vec4(col,1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}',
      ].join('\n'),
      side: THREE.DoubleSide,
    });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(4.05, 96), this.portal);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 1;
    this.scene.add(disc);
    const ringMaterials = [
      new THREE.MeshBasicMaterial({ color: 0xd4e9bc, toneMapped: false }),
      metal,
      new THREE.MeshBasicMaterial({ color: 0x8acb91, toneMapped: false }),
    ];
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(4.13 + i * 0.2, i === 0 ? 0.055 : 0.025, 10, 96),
        ringMaterials[i],
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.04 + i * 0.04;
      this.scene.add(ring);
    }

    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = glowCanvas.height = 256;
    const ctx = glowCanvas.getContext('2d')!;
    const gradient = ctx.createRadialGradient(128, 128, 35, 128, 128, 128);
    gradient.addColorStop(0, 'rgba(166,235,155,.45)');
    gradient.addColorStop(0.55, 'rgba(100,198,115,.17)');
    gradient.addColorStop(1, 'rgba(35,120,69,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
    const glowTexture = new THREE.CanvasTexture(glowCanvas);
    glowTexture.colorSpace = THREE.SRGBColorSpace;
    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.MeshBasicMaterial({
        map: glowTexture,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.9;
    this.scene.add(halo);

    this.orbit.position.y = 1.25;
    this.scene.add(this.orbit);
    const shardMaterial = new THREE.MeshStandardMaterial({ color: 0xb1c6a3, metalness: 0.55, roughness: 0.4 });
    for (let i = 0; i < 24; i++) {
      const angle = (i * Math.PI * 2) / 24;
      const shard = new THREE.Mesh(
        new THREE.BoxGeometry(i % 3 === 0 ? 0.18 : 0.08, 0.08, i % 3 === 0 ? 0.48 : 0.25),
        shardMaterial,
      );
      shard.position.set(Math.cos(angle) * 4.75, (i % 3) * 0.1, Math.sin(angle) * 4.75);
      shard.rotation.y = -angle;
      this.orbit.add(shard);
    }

    const linePositions: number[] = [];
    let seed = 4187;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < 160; i++) {
      const angle = rand() * Math.PI * 2,
        radius = 0.8 + rand() * 5.7,
        y = 2 + rand() * 34,
        length = 0.35 + rand() * 1.5;
      linePositions.push(
        Math.cos(angle) * radius,
        y,
        Math.sin(angle) * radius,
        Math.cos(angle) * radius,
        y + length,
        Math.sin(angle) * radius,
      );
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    this.particles = new THREE.LineSegments(
      geometry,
      new THREE.LineBasicMaterial({
        color: 0xc3e8be,
        transparent: true,
        opacity: 0.4,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.scene.add(this.particles);
  }

  render(renderer: THREE.WebGLRenderer, progress: number, time: number, roomScene: THREE.Scene, ready: boolean) {
    if (ready && !this.previewReady) {
      this.previewReady = true;
      const previousTarget = renderer.getRenderTarget();
      try {
        renderer.setRenderTarget(this.preview);
        renderer.render(roomScene, this.previewCamera);
        this.portal.uniforms.worldReady.value = 1;
      } catch (error) {
        console.warn('Die Portalvorschau konnte nicht erstellt werden.', error);
      } finally {
        renderer.setRenderTarget(previousTarget);
      }
    }
    const eased = Math.pow(progress, 1.65);
    this.camera.position.set(Math.sin(time * 0.7) * 0.12, 23 - 25 * eased, Math.cos(time * 0.6) * 0.1);
    this.camera.lookAt(0, this.camera.position.y - 10, 0);
    this.camera.rotateZ(Math.sin(time * 0.6) * 0.022);
    this.camera.fov = 82 + progress * 7;
    this.camera.updateProjectionMatrix();
    this.portal.uniforms.time.value = time;
    this.tunnelMaterial.uniforms.time.value = time;
    this.ribbons.rotation.y = time * 0.035;
    this.fragments.rotation.y = -time * 0.025;
    this.orbit.rotation.y = time * 0.06;
    this.particles.rotation.y = time * 0.06;
    this.particles.visible = progress < 0.9;
    renderer.render(this.scene, this.camera);
  }
  resize() {
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
  }
  dispose() {
    const materials = new Set<THREE.Material>(),
      geometries = new Set<THREE.BufferGeometry>();
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
        geometries.add(object.geometry);
        if (object instanceof THREE.InstancedMesh) object.dispose();
        const list = Array.isArray(object.material) ? object.material : [object.material];
        list.forEach((material) => materials.add(material));
      }
    });
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => {
      if (material instanceof THREE.MeshBasicMaterial) material.map?.dispose();
      material.dispose();
    });
    this.preview.dispose();
  }
}
