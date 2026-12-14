import {
  WebGLRenderer, Scene, OrthographicCamera, Mesh, PlaneGeometry, ShaderMaterial,
  Points, BufferGeometry, Float32BufferAttribute, AdditiveBlending, Vector3
} from 'three';

// Coordinates in the same 860 x 660 view as the orbital paths.
const radius = 236;
const atmosphere = new ShaderMaterial({
  depthWrite: false,
  vertexShader: `
    varying vec2 p;
    void main() {
      p = position.xy * vec2(430.,330.) / ${radius}.;
      gl_Position = vec4(position.xy,0.,1.);
    }`,
  fragmentShader: `
    varying vec2 p;
    float hash(vec2 cell) {
      vec3 a = fract(cell.xyx * vec3(.1031,.1030,.0973));
      a += dot(a,a.yzx + 33.33);
      return fract((a.x + a.y) * a.z);
    }
    void main() {
      float r = length(p);
      float dist = abs(r-1.);
      float sun = clamp(.5 + dot(p,vec2(-.36,.42)),0.,1.);
      float edge = 1.-smoothstep(.998,1.002,r);
      vec3 blue = vec3(.055,.32,1.);
      vec3 ice = vec3(.24,.98,1.);
      vec3 hue = mix(vec3(.32,.23,1.),blue,smoothstep(.0,.6,sun));
      vec3 rim = mix(hue,ice,sun);
      vec3 ocean = vec3(.005,.032,.097) + hue * (.087 + .6*sun*sun)*pow(min(r,1.),4.);
      vec3 glow = hue * (.24+.48*sun) * exp(-dist*6.) + rim * .5 * exp(-dist*31.);
      glow += (.54+sun) * rim * exp(-dist*146.);
      // Radial falloff avoids a rectangular canvas edge.
      float fade = 1.-smoothstep(1.09,1.39,r);
      vec2 cell = p*19.;
      vec2 key = floor(cell);
      float star = hash(key);
      float dust = length(fract(cell)-.15-.7*vec2(hash(key+17.),hash(key+3.)));
      float light = exp(-dust*38.)*step(.74,star)*star;
      glow += ice*light;
      float alpha = max(edge,fade * min(1.,.04+max(glow.r,max(glow.g,glow.b))*1.4));
      gl_FragColor = vec4(ocean*edge+glow*fade,alpha);
    }`
});

function surface() {
  const land = atob(LAND);
  const vertices = [], sizes = [];
  let index = 0;
  for (let row = 0; row < ROWS; row++) {
    const lat = ((row + .5) / ROWS - .5) * Math.PI;
    const width = Math.cos(lat);
    const count = Math.round(2 * ROWS * width);
    for (let col = 0; col < count; col++, index++) {
      const solid = land.charCodeAt(index >> 3) & (1 << (index%8));
      if (!solid && (row%2 || col%2)) continue;
      const lon = ((col + .5) / count - .5) * Math.PI * 2;
      vertices.push(width * Math.sin(lon), Math.sin(lat), width * Math.cos(lon));
      sizes.push(solid ? 1 : 0);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices,3));
  geometry.setAttribute('solid', new Float32BufferAttribute(sizes,1));
  const material = new ShaderMaterial({
    transparent:true, blending:AdditiveBlending, depthTest:false, depthWrite:false,
    uniforms: { pixels: { value:1 } },
    vertexShader:`
      attribute float solid;
      uniform float pixels;
      varying vec3 tint;
      void main() {
        vec3 n = mat3(modelMatrix) * position;
        gl_Position = vec4(n.xy*vec2(${radius}./430.,${radius}./330.),0.,1.);
        if (n.z < 0.) gl_Position.x = 2.;
        float s = clamp(.5+dot(n.xy,vec2(-.4,.51)),0.,1.);
        float rim = 1.-n.z;
        vec3 color = mix(vec3(.23,.41,1.),vec3(.18,1.,.92),s);
        tint = mix(vec3(.03,.24,.46),color*(.7+.26*s+.5*rim),solid);
        tint *= smoothstep(.0,.24,n.z);
        gl_PointSize = max(1.2, mix(1.65,3.55,solid)*pixels*(1.-.33*rim));
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main() {
        float d = length(gl_PointCoord-.5);
        gl_FragColor = vec4(tint,1.-smoothstep(.18,.5,d));
      }`
  });
  return new Points(geometry,material);
}

// Illustrative links, independent of the audience statistics.
function connections(pixels) {
  const coords = [
    [-122,38],[-100,20],[-74,41],[-77,-12],[-46,-23],[-58,-35],
    [-3,40],[18,60],[31,30],[3,6],[28,-26],[73,19],[139,36],
    [151,-34],[103,1],[116,40],[-21,64],[-123,49]
  ];
  const nodes = coords.map(([lon,lat]) =>
    new Vector3().setFromSphericalCoords(1,(90-lat)*Math.PI/180,lon*Math.PI/180));
  const positions = [], intensity = [];
  nodes.forEach(p => { positions.push(...p); intensity.push(1); });
  const routes = [[0,2],[1,2],[2,6],[1,3],[3,4],[4,5],[4,9],[6,7],[6,8],
    [7,16],[8,11],[9,10],[10,14],[11,15],[12,13],[12,17],[13,14],[14,15]];
  for (const [a,b] of routes) {
    for (let i=1; i<180; i++) {
      const t = i/180;
      const point = nodes[a].clone().lerp(nodes[b],t).normalize();
      positions.push(...point.multiplyScalar(1+.12*Math.sin(Math.PI*t)));
      intensity.push(0);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setAttribute('nodeLight',new Float32BufferAttribute(intensity,1));
  return new Points(geometry,new ShaderMaterial({
    uniforms:{pixels}, transparent:true, depthWrite:false, depthTest:false, blending:AdditiveBlending,
    vertexShader:`
      uniform float pixels;
      attribute float nodeLight;
      varying float point, fade;
      void main() {
        vec3 n = mat3(modelMatrix) * position;
        fade = smoothstep(-.05,.14,n.z);
        point = nodeLight;
        gl_Position = vec4(n.xy*vec2(${radius}./430.,${radius}./330.),0.,1.);
        gl_PointSize = mix(3.2,43.,point)*pixels;
      }`,
    fragmentShader:`
      varying float point, fade;
      void main() {
        float d = length(gl_PointCoord-.5);
        vec3 c = vec3(.12,.75,1.)*exp(-d*4.)*.34;
        if (point > .5) {
          c = vec3(.13,.74,1.)*exp(-d*8.) + vec3(1.,1.,.96)*(1.-smoothstep(.037,.095,d));
        }
        float opacity = min(1.,max(c.r,max(c.g,c.b)));
        gl_FragColor = vec4(c/max(.001,opacity),fade*opacity);
      }`
  }));
}

export function mount(world) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  const context = canvas.getContext('webgl2', { alpha:true, powerPreference:'low-power' });
  if (!context) return null;
  const renderer = new WebGLRenderer({canvas, context, alpha:true});
  const scene = new Scene();
  const camera = new OrthographicCamera(-1,1,1,-1,.1,10);
  camera.position.z = 3;
  const earth = surface();
  earth.add(connections(earth.material.uniforms.pixels));
  scene.add(new Mesh(new PlaneGeometry(2,2),atmosphere),earth);
  let yaw = .62, pitch = .29, drag, frame, last, playing = false;
  function draw() {
    earth.rotation.set(pitch,yaw,-.14,'ZXY');
    renderer.render(scene,camera);
  }
  function resize() {
    const width = Math.round(world.clientWidth * Math.min(2,Math.max(1.5,devicePixelRatio)));
    earth.material.uniforms.pixels.value = width/860;
    renderer.setSize(width,Math.round(width*660/860),false);
    draw();
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(80,now-last);
    if (dt < 32) return;
    last = now;
    if (drag) return;
    yaw -= dt * .000042;
    pitch += (.29 - pitch) * .001 * dt;
    draw();
  }
  function animate(on) {
    if (playing === on) return;
    playing = on;
    if (on) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else cancelAnimationFrame(frame);
  }
  world.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || !e.target.matches('canvas,.motion')) return;
    e.target.setPointerCapture(e.pointerId);
    drag = {x:e.clientX, y:e.clientY, start:yaw, pitch, id:e.pointerId};
  });
  world.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    yaw = drag.start + (e.clientX-drag.x)*5/world.clientWidth;
    if (e.pointerType === 'mouse') {
      pitch = Math.max(-.6,Math.min(.8,drag.pitch+(e.clientY-drag.y)*2/canvas.clientHeight));
    }
    draw();
  });
  world.addEventListener('lostpointercapture', () => { drag = null; });
  canvas.addEventListener('webglcontextlost', () => world.classList.remove('ready'));
  canvas.addEventListener('webglcontextrestored', () => { resize(); world.classList.add('ready'); });
  resize();
  world.prepend(canvas);
  new ResizeObserver(resize).observe(world);
  world.classList.add('ready');
  return { animate };
}
