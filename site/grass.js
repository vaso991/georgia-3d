import * as THREE from 'three';

// Reuse a single instanced patch around the viewer. Tufts stay fixed in world
// space when the patch moves, and the shader tapers them out at its edge.
export function grassPatch(scene,T,small,allow) {
  const radius=small?21:34, step=small ? .55 : .39;
  const positions=[], colors=[];
  for(let i=0;i<12;i++) {
    const angle=i*2.4, x=Math.sin(angle), z=Math.cos(angle);
    const d=.051*(i%5), h=.09+.024*(i%6);
    positions.push(x*d-.022*z,-.025,z*d+.022*x,x*d+.022*z,-.025,z*d-.022*x,
      x*(d+.08),h,z*(d+.08));
    colors.push(.065,.095,.025,.095,.13,.027,.29,.39,.11);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const mat=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,vertexColors:true,emissive:0x242c0d});
  mat.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float d=distance(cameraPosition,instanceMatrix[3].xyz);
      transformed.y*=1.-smoothstep(${radius-10}.0,${radius}.0,d);`);
  };
  const mesh=new THREE.InstancedMesh(geo,mat,(Math.ceil((radius+6)*2/step)+2)**2);
  mesh.receiveShadow=true;
  mesh.count=0;
  scene.add(mesh);
  const dummy=new THREE.Object3D(), color=new THREE.Color();
  let lastX,lastZ;
  return (camera,alt)=>{
    mesh.visible=alt<radius;
    if(!mesh.visible) return;
    const cx=Math.round(camera.x/5)*5, cz=Math.round(camera.z/5)*5;
    if(cx===lastX && cz===lastZ) return;
    lastX=cx; lastZ=cz;
    let count=0;
    const size=Math.ceil((radius+5)/step);
    for(let i=-size;i<=size;i++) for(let j=-size;j<=size;j++) {
      const a=Math.round(cx/step)+i, b=Math.round(cz/step)+j;
      let seed=Math.imul(a,73856093)^Math.imul(b,19349663);
      const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      const x=(a+rnd())*step,z=(b+rnd())*step;
      if((x-cx)**2+(z-cz)**2>(radius+5)**2 || !allow(x,z)) continue;
      dummy.position.set(x,T.at(x,z)-.015,z);
      dummy.rotation.y=rnd()*6.28;
      dummy.scale.set(1,.55+rnd()*.83,1);
      dummy.updateMatrix();
      mesh.setMatrixAt(count,dummy.matrix);
      mesh.setColorAt(count++,color.setRGB(.76+rnd()*.44,.72+rnd()*.36,.68));
    }
    mesh.count=count;
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true;
    mesh.computeBoundingSphere();
  };
}
