import * as THREE from 'three';

// A separate 3D scene lets the fall begin while the room assets are loading.
export class FallScene {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(98, innerWidth / innerHeight, .06, 100);
  portal: THREE.ShaderMaterial;
  particles: THREE.LineSegments;
  constructor() {
    this.scene.background = new THREE.Color(0x07130d);
    this.scene.fog = new THREE.FogExp2(0x07130d,.027);
    this.camera.up.set(0,0,-1);
    this.scene.add(new THREE.HemisphereLight(0xa6e8bd,0x0c1710,1.1));
    const light = new THREE.PointLight(0x76f8ad,45,24,2);
    light.position.set(0,3,0);this.scene.add(light);
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(6.8,5.1,43,48,1,true),
      new THREE.MeshStandardMaterial({color:0x1b3429,metalness:.45,roughness:.7,side:THREE.BackSide})
    );
    shaft.position.y=22.5;this.scene.add(shaft);
    const metal = new THREE.MeshStandardMaterial({color:0x536e5b,metalness:.75,roughness:.35});
    const luminous = new THREE.MeshBasicMaterial({color:0x8fdca9,transparent:true,opacity:.75});
    for (let y=4.4;y<43;y+=4.4) {
      const radius=5.2+(y+4)/48*1.6;
      const hoop=new THREE.Mesh(new THREE.TorusGeometry(radius,.09,10,64),metal);
      hoop.rotation.x=Math.PI/2;hoop.position.y=y;this.scene.add(hoop);
      const strip=new THREE.Mesh(new THREE.TorusGeometry(radius-.12,.026,8,64),luminous);
      strip.rotation.x=Math.PI/2;strip.position.y=y-.1;this.scene.add(strip);
    }
    for(let i=0;i<14;i++){
      const angle=i*Math.PI*2/14;
      const rail=new THREE.Mesh(new THREE.BoxGeometry(.12,43,.12),metal);
      rail.position.set(Math.cos(angle)*6.25,22.5,Math.sin(angle)*6.25);
      rail.rotation.z=-Math.cos(angle)*.036;rail.rotation.x=Math.sin(angle)*.036;
      this.scene.add(rail);
    }
    this.portal = new THREE.ShaderMaterial({
      uniforms:{time:{value:0}},
      vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:'varying vec2 vUv;uniform float time;void main(){vec2 p=(vUv-.5)*2.0;float r=length(p);if(r>1.0)discard;float a=atan(p.y,p.x);float wave=sin(26.0*r-4.0*time+5.0*a)*.5+.5;float core=1.0-smoothstep(.05,1.0,r);vec3 col=mix(vec3(.025,.16,.11),vec3(.35,.95,.65),wave*.45+core*.55);col+=vec3(.25,.5,.35)*pow(1.0-r,2.0);gl_FragColor=vec4(col,1.0);}',
      side:THREE.DoubleSide
    });
    const disc=new THREE.Mesh(new THREE.CircleGeometry(3.0,96),this.portal);
    disc.rotation.x=-Math.PI/2;disc.position.y=1;this.scene.add(disc);
    for(let i=0;i<3;i++){
      const ring=new THREE.Mesh(new THREE.TorusGeometry(3.08+i*.23,.06,12,96),i===1?metal:luminous);
      ring.rotation.x=Math.PI/2;ring.position.y=1+i*.09;this.scene.add(ring);
    }
    const linePositions:number[]=[];
    let seed=4187;const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
    for(let i=0;i<300;i++){
      const angle=rand()*Math.PI*2,radius=.45+rand()*5.8,y=2+rand()*42,length=.7+rand()*3;
      linePositions.push(Math.cos(angle)*radius,y,Math.sin(angle)*radius,Math.cos(angle)*radius,y+length,Math.sin(angle)*radius);
    }
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(linePositions,3));
    this.particles=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:0xa2ffbe,transparent:true,opacity:.65,blending:THREE.AdditiveBlending,depthWrite:false}));
    this.scene.add(this.particles);
  }
  render(renderer:THREE.WebGLRenderer,progress:number,time:number) {
    const eased=Math.pow(progress,1.65);
    this.camera.position.set(Math.sin(time*.7)*.16,38-40*eased,Math.cos(time*.6)*.13);
    this.camera.lookAt(0,this.camera.position.y-10,0);
    this.camera.rotateZ(Math.sin(time*.8)*.045);
    this.camera.fov=98+progress*8;this.camera.updateProjectionMatrix();
    this.portal.uniforms.time.value=time;
    this.particles.rotation.y=time*.09;this.particles.visible=progress<.9;
    renderer.render(this.scene,this.camera);
  }
  resize(){this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix();}
}
