// ───────────────────────── the look: surfaces, light and lens ─────────────────────────
// Every solid thing in the game is a physically based surface. Fine detail (grain, weave, grit, fur) comes from one
// generated texture array, projected along the three axes, so sculpted shapes need no unwrapping.
const PHONE0 = !!matchMedia?.('(pointer: coarse)').matches;
const LAY = { asphalt: 0, turf: 1, sand: 2, rock: 3, wood: 4, cloth: 5, paint: 6, fur: 7, bark: 8, noise: 9 }, DN = 512;
const LK = { dTex: { value: null }, farT: { value: null }, farM: { value: new Matrix4() }, farP: { value: new THREE.Vector2(0, 1 / 2048) }, sunV: { value: new V3(0, 1, 0) }, sunG: { value: new Color(1, .8, .5) }, haze: { value: 1 } };
const FSQ = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const m = new THREE.Mesh(g), s = new THREE.Scene(), c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); m.frustumCulled = false; s.add(m); return (r, mat, rt) => { m.material = mat; r.setRenderTarget(rt); r.render(s, c); }; })();
const fsMat = (uniforms, fragmentShader, o = {}) => new THREE.ShaderMaterial({ uniforms, toneMapped: false, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'precision highp float; varying vec2 u;\n' + fragmentShader, ...o });
const NOISE_GLSL = `float H(vec2 p, vec2 P){ p=mod(p,P); return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float N(vec2 p, vec2 P){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(H(i,P),H(i+vec2(1,0),P),f.x),mix(H(i+vec2(0,1),P),H(i+vec2(1,1),P),f.x),f.y); }
  float F(vec2 u, float P){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*N(u*P,vec2(P)); P*=2.; a*=.5; } return s*1.03; }
  vec3 V(vec2 p, float P){ vec2 i=floor(p), f=fract(p); vec3 o=vec3(9.,9.,0.); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 g=vec2(x,y), q=i+g; float a=H(q,vec2(P)), b=H(q+37.,vec2(P)); float d=length(g+vec2(a,b)*.86+.07-f); if(d<o.x){ o.y=o.x; o.x=d; o.z=H(q+71.,vec2(P)); } else if(d<o.y) o.y=d; } return o; }`;
function bakeDetail(r) {
  const rt = new THREE.WebGLRenderTarget(DN, DN, { depthBuffer: false, generateMipmaps: false }), U = { L: { value: 0 } }, m = fsMat(U, `uniform float L; ${NOISE_GLSL}
    float crack(vec2 u, float n, float w, float k){ vec2 q=u*n+.55*vec2(F(u,8.),F(u+.37,8.)); vec3 c=V(q,n); return smoothstep(w,0.,c.y-c.x)*smoothstep(k,k+.25,N(u*6.,vec2(6.))); }
    // height, tint, roughness
    vec3 S(vec2 u){
      if(L<.5){ vec3 v=V(u*62.,62.), w=V(u*150.,150.); float c=crack(u,4.,.035,.42), t=F(u,4.); float h=.6*smoothstep(.62,.12,v.x)*(.35+.65*v.z)+.22*smoothstep(.6,.1,w.x)-c*1.1; return vec3(h, .5+(v.z-.5)*.5*smoothstep(.6,.3,v.x)+(t-.5)*.34-c*.42, .56-.3*smoothstep(.45,.1,v.x)*v.z+(t-.5)*.5); }
      if(L<1.5){ float a=N(vec2(u.x*150.,u.y*34.),vec2(150.,34.)), b=N(vec2(u.x*40.+3.,u.y*128.),vec2(40.,128.)), t=F(u,6.); return vec3(.45*max(a,b)+.7*t, .5+(max(a,b)-.62)*.75+(t-.5)*.6, .6); }
      if(L<2.5){ float w=F(u,4.), r=sin(6.2831853*(9.*u.y+1.6*w+.6*sin(6.2831853*u.x)))*.5+.5; float g=N(u*230.,vec2(230.)); vec3 p=V(u*26.,26.); float pe=step(.93,p.z)*smoothstep(.3,.12,p.x); return vec3(r*.55+g*.16+w*.7+pe*.4, .5+(g-.5)*.4+(r-.5)*.16+pe*.28, .6); }
      if(L<3.5){ float a=F(u,5.), b=1.-abs(2.*F(u+.31,7.)-1.), c=crack(u,5.,.06,.2); float st=N(vec2(u.x*3.,u.y*30.+a*6.),vec2(3.,30.)); return vec3(a*.9+b*.6+st*.22-c*.8, .5+(a-.5)*.7+(st-.5)*.22-c*.34+(N(u*190.,vec2(190.))-.5)*.24, .6+(b-.6)*.4); }
      if(L<4.5){ float w=F(u,3.), g=N(vec2(u.x*150.+w*9.,u.y*5.),vec2(150.,5.)), q=sin(6.2831853*(11.*u.x+2.4*w+.35*sin(6.2831853*u.y)))*.5+.5; float po=smoothstep(.72,.95,N(vec2(u.x*210.,u.y*14.),vec2(210.,14.))); return vec3(g*.4+q*.22-po*.45, .5+(g-.5)*.42+(q-.5)*.36-po*.3+(w-.5)*.36, .55+(g-.5)*.35+po*.2); }
      if(L<5.5){ vec2 p=u*64.; vec2 i=floor(p), f=fract(p)-.5; float ck=mod(i.x+i.y,2.); float a=(1.-4.*f.x*f.x)*(.62+.38*cos(3.14159*f.y)), b=(1.-4.*f.y*f.y)*(.62+.38*cos(3.14159*f.x)); float h=ck>.5?a:b; float n=H(ck>.5?vec2(i.x,3.):vec2(i.y,9.),vec2(64.)); float z=N(u*180.,vec2(180.)); return vec3(h*.8+z*.2, .5+(h-.55)*.42+(n-.5)*.2+(z-.5)*.2, .6); }
      if(L<6.5){ float t=F(u,4.), o=N(u*90.,vec2(90.)), s=N(vec2(u.x*7.,u.y*190.),vec2(7.,190.)), k=smoothstep(.8,.92,N(vec2(u.x*70.+t*5.,u.y*6.),vec2(70.,6.)))*smoothstep(.5,.7,t); return vec3(o*.1+t*.34-k*.25, .5+(t-.5)*.34-k*.2+(s-.5)*.06, .5+(t-.5)*.9+k*.3); }
      if(L<7.5){ float best=0., id=0.; vec2 p=u*70., i=floor(p), f=fract(p); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 g=vec2(x,y), q=i+g; float d=length(g+vec2(H(q,vec2(70.)),H(q+37.,vec2(70.)))-f), l=.45+.55*H(q+71.,vec2(70.)); float h=l*(1.-d*d*1.9); if(h>best){ best=h; id=H(q+13.,vec2(70.)); } } return vec3(best, id, F(u,6.)); }
      if(L<8.5){ float w=F(u,4.), a=1.-abs(2.*N(vec2(u.x*22.+w*4.,u.y*4.),vec2(22.,4.))-1.), b=N(vec2(u.x*70.+w*6.,u.y*16.),vec2(70.,16.)); return vec3(a*1.2+b*.4, .5+(a-.55)*.7+(b-.5)*.3, .7); }
      return vec3(0.); }
    void main(){ if(L>8.5){ vec3 w=V(u*6.,6.), w2=V(u*13.,13.); gl_FragColor=vec4(F(u,4.),F(u+.41,8.),N(u*24.,vec2(24.)),clamp(1.-(w.x*.65+w2.x*.35),0.,1.)); return; }
      float e=1./${DN}.; vec3 s=S(u); vec2 g=vec2(S(u+vec2(e,0.)).x-s.x,S(u+vec2(0.,e)).x-s.x)*(L>6.5&&L<7.5?2.2:4.); gl_FragColor=vec4(L>6.5&&L<7.5?vec2(g*.5+.5):clamp(g*.5+.5,0.,1.),clamp(s.y,0.,1.),clamp(L>6.5&&L<7.5?s.x:s.z,0.,1.)); }`);
  const D = new Uint8Array(DN * DN * 4 * 10), one = new Uint8Array(DN * DN * 4); for (let i = 0; i < 10; i++) { U.L.value = i; FSQ(r, m, rt); r.readRenderTargetPixels(rt, 0, 0, DN, DN, one); D.set(one, i * one.length); } r.setRenderTarget(null); rt.dispose(); m.dispose();
  const t = new THREE.DataArrayTexture(D, DN, DN, 10); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 6; t.needsUpdate = true; LK.dTex.value = t;
}
// l: layer, s: repeats per unit, b: bump, a: tint, r: roughness swing, g: base roughness
const KIND = {
  auto: { l: -1, s: .3, b: .5, a: .5, r: .3, g: .62 }, asphalt: { l: 0, s: .22, b: .62, a: .62, r: .5, g: .82 }, turf: { l: 1, s: .22, b: .8, a: .8, r: 0, g: .95 }, sand: { l: 2, s: .13, b: .7, a: .5, r: 0, g: .95 }, rock: { l: 3, s: .12, b: 1, a: .7, r: .3, g: .85 },
  wood: { l: 4, s: .28, b: .6, a: .75, r: .4, g: .6 }, cloth: { l: 5, s: .5, b: .85, a: .55, r: 0, g: .95 }, paint: { l: 6, s: .3, b: .3, a: .32, r: .25, g: .5 }, gloss: { l: 6, s: .2, b: .08, a: .1, r: .12, g: .16 }, bark: { l: 8, s: .4, b: 1, a: .9, r: 0, g: .92 }, metal: { l: 6, s: .3, b: .05, a: .1, r: .2, g: .26, m: .9 }, marble: { l: 6, s: .05, b: .05, a: .1, r: .16, g: .16 }, skin: { l: 3, s: .1, b: .35, a: .25, r: .1, g: .38 }, fluff: { l: 9, s: .1, b: 0, a: 0, r: 0, g: 1 }, trim: { l: -2, s: .9, b: .12, a: .12, r: .15, g: .36 }
};
function setKind(m, kind, ex) { const k = { ...KIND[kind], ...ex }, f = v => (+v).toFixed(4); Object.assign(m.defines ||= {}, { SURF: f(k.l), SSC: f(k.s), SBM: f(k.b), SAL: f(k.a), SRV: f(k.r) }); if (k.local) m.defines.SLOCAL = ''; m.userData.kind = kind; return m; }
const Mat = (o = {}, kind = 'auto', ex = {}) => { const k = { ...KIND[kind], ...ex }; return setKind(new THREE.MeshStandardMaterial({ roughness: k.g, metalness: k.m || 0, ...o }), kind, ex); };
const Shiny = ({ shininess = 60, specular, ...o } = {}, kind = 'gloss', ex) => Mat({ roughness: Math.sqrt(2 / (shininess + 2)) * 1.3, ...o }, kind, ex);
{ const P = THREE.MeshStandardMaterial.prototype, c = P.copy; P.copy = function (s) { c.call(this, s); this.defines = { ...s.defines }; return this; }; P.onBeforeCompile = function (sh) { surfPatch(sh); }; }
const SURF_V = `varying vec3 vSP; varying vec3 vSN;\n`, SURF_V2 = `
  #ifdef SLOCAL
    vSP = transformed; vSN = objectNormal;
  #else
    vec4 sW = vec4( transformed, 1. );
    #ifdef USE_INSTANCING
      sW = instanceMatrix * sW;
    #endif
    vSP = ( modelMatrix * sW ).xyz; vSN = inverseTransformDirection( transformedNormal, viewMatrix );
  #endif`;
const SURF_F = `varying vec3 vSP; varying vec3 vSN; uniform highp sampler2DArray dTex; uniform highp sampler2D farT; uniform mat4 farM; uniform vec2 farP; uniform vec3 sunV, sunG; uniform float haze;
  #ifdef SLOCAL
    uniform mat3 normalMatrix;
  #endif
  vec4 triD( float L, vec3 p, vec3 n, out vec3 g ) { vec3 w = abs( n ); w = w * w * w; w *= w; w /= w.x + w.y + w.z + 1e-5; vec4 a = texture( dTex, vec3( p.zy, L ) ), b = texture( dTex, vec3( p.xz, L ) ), c = texture( dTex, vec3( p.xy, L ) ); g = w.x * vec3( 0., a.y * 2. - 1., a.x * 2. - 1. ) + w.y * vec3( b.x * 2. - 1., 0., b.y * 2. - 1. ) + w.z * vec3( c.x * 2. - 1., c.y * 2. - 1., 0. ); return a * w.x + b * w.y + c * w.z; }
  // sun shadows for the whole map, used past the edge of the sharp ones near the camera
  float farShade( vec3 vp ) { if ( farP.x < .01 ) return 1.; vec3 w = cameraPosition + transpose( mat3( viewMatrix ) ) * vp; vec3 q = ( farM * vec4( w, 1. ) ).xyz; if ( q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1. ) return 1.; float s = 0.; for ( int i = 0; i < 5; i ++ ) { vec2 o = i == 0 ? vec2( 0. ) : i == 1 ? vec2( 1.1, .4 ) : i == 2 ? vec2( -.4, 1.1 ) : i == 3 ? vec2( -1.1, -.4 ) : vec2( .4, -1.1 ); s += step( q.z - .0022, texture2D( farT, q.xy + o * farP.y ).r ); } return mix( 1., s * .2, farP.x ); }
  vec3 sGv = vec3( 0. ); vec4 sD = vec4( .5 ); float sMetal = 0., sRub = 0.;\n`;
const SURF_C = `
  { vec3 sn = dot( vSN, vSN ) > 1e-8 ? normalize( vSN ) : vec3( 0., 1., 0. ), g; float L = SURF; diffuseColor.rgb = max( diffuseColor.rgb, 0. );
    #ifdef USE_COLOR
    if ( L < 0. ) { vec3 c = sqrt( max( vColor.rgb, 0. ) ); float mx = max( c.r, max( c.g, c.b ) ), mn = min( c.r, min( c.g, c.b ) ), sa = ( mx - mn ) / max( mx, .01 ), hu = ( c.g - c.b ) / max( mx - mn, .01 );
      if ( L < -1.5 ) { L = 6.; sMetal = step( sa, .16 ) * step( .34, mx ) * step( mx, .94 ) * step( c.r, c.b + .004 ); sRub = step( mx, .24 ); }
      else L = ( c.r > c.g && c.g > c.b && hu > .16 && hu < .66 && sa > .3 && sa < .84 && mx < .93 ) ? 4. : ( sa < .3 && mx > .45 && mx < .9 ) ? 3. : 6.; }
    #else
    if ( L < 0. ) L = 6.;
    #endif
    float am = 1., bm = SBM; vec3 sp = vSP * SSC; if ( SURF < 0. && SURF > -1.5 ) { if ( L == 4. ) { am = 1.3; bm *= 1.2; } else if ( L == 3. ) { sp *= .55; bm *= 1.5; } else { am = .6; bm *= .45; } }
    sD = triD( L, sp, sn, g );
    float mac = mix( texture( dTex, vec3( vec2( vSP.x + vSP.z, vSP.y ) * .011, 9. ) ).r, texture( dTex, vec3( vSP.xz * .011, 9. ) ).r, smoothstep( .3, .7, abs( sn.y ) ) );
    diffuseColor.rgb *= max( 0., 1. + ( sD.b - .5 ) * SAL * 1.7 * am ) * ( 1. + ( mac - .5 ) * .5 * min( 1., SAL * 2. ) );
    g -= sn * dot( g, sn );
    #ifdef SLOCAL
      sGv = normalMatrix * g * bm;
    #else
      sGv = mat3( viewMatrix ) * g * bm;
    #endif
  }`;
const FOG_F = `
  #ifdef USE_FOG
    { float fs = max( vFogDepth - fogNear * .3, 0. ) / ( fogFar - fogNear * .3 ); float ff = 1. - exp( -1.5 * haze * fs * ( .35 + fs * 1.6 ) ); float sg = pow( max( dot( normalize( -vViewPosition ), sunV ), 0. ), 6. ); gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor + sunG * sg * .55, ff ); }
  #endif
  { vec3 q = gl_FragColor.rgb; float t = q.r + q.g + q.b; gl_FragColor.rgb = t >= 0. && t < 400. ? max( q, 0. ) : t >= 400. ? vec3( 60. ) : vec3( 0. ); } // one bad pixel must never reach the lens`;
function surfPatch(sh, o = {}) { // o.v / o.c / o.n / o.e: extra vertex, colour, normal and light code
  Object.assign(sh.uniforms, LK); if (sh.defines && !('SURF' in sh.defines)) Object.assign(sh.defines, { SURF: '6.', SSC: '.3', SBM: '.1', SAL: '.1', SRV: '.1' });
  sh.vertexShader = SURF_V + (o.vp || '') + '\n' + sh.vertexShader.replace('#include <begin_vertex>', o.v || '#include <begin_vertex>').replace('#include <project_vertex>', '#include <project_vertex>' + SURF_V2);
  const lights = THREE.ShaderChunk.lights_fragment_begin.replace('vDirectionalShadowCoord[ i ] ) : 1.0;', 'vDirectionalShadowCoord[ i ] ) : 1.0;\n { vec3 nq = vDirectionalShadowCoord[ i ].xyz; vec2 ne = abs( nq.xy - .5 ); float fe = smoothstep( .44, .495, max( ne.x, ne.y ) ); if ( fe > 0. && receiveShadow ) directLight.color *= mix( 1., farShade( -vViewPosition ), fe ); }');
  sh.fragmentShader = SURF_F + (o.fp || '') + '\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + SURF_C + (o.c || ''))
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp( roughnessFactor + ( sD.a - .5 ) * SRV - sMetal * .12 + sRub * .34, .04, 1. );' + (o.r || '')).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = max( metalnessFactor, sMetal * .92 );')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if ( dot( vNormal, vNormal ) < 1e-8 ) normal = normalize( vViewPosition ); normal = normalize( normal - sGv + vec3( 0., 0., 1e-5 ) );' + (o.n || '')).replace('#include <lights_fragment_begin>', lights).replace('#include <opaque_fragment>', (o.e || '') + '\n#include <opaque_fragment>').replace('#include <fog_fragment>', FOG_F);
}
const patchWith = (m, o, key) => { m.onBeforeCompile = sh => surfPatch(sh, typeof o === 'function' ? o(sh) : o); m.customProgramCacheKey = () => key; return m; };

// ───────── film: tone curve shared by the lens and by icons drawn straight to the page
const TONE = `vec3 film( vec3 c ) { c = mat3( .59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777 ) * c; vec3 a = c * ( c + .0245786 ) - .000090537, b = c * ( .983729 * c + .4329510 ) + .238081; c = mat3( 1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602 ) * ( a / b ); return clamp( c, 0., 1. ); }
  vec3 grade( vec3 c ) { float l = dot( c, vec3( .2126, .7152, .0722 ) ); c = mix( vec3( l ), c, 1.16 ); return clamp( c, 0., 1. ); }`;
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', TONE + 'vec3 CustomToneMapping( vec3 color ) { return grade( film( color * toneMappingExposure * 1.5 ) ); }');

// ───────── lens: scene → contact shadow, sun shafts, glow → film
const POST = { ok: false, w: 0, h: 0, cfg: {} };
const canHdr = gl => { // try the real thing: some phones list the extension but refuse the buffer
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return false;
  const f = gl.createFramebuffer(), b = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), gl.RGBA16F, 4, 4); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, b);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.getError(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindRenderbuffer(gl.RENDERBUFFER, null); gl.deleteFramebuffer(f); gl.deleteRenderbuffer(b); return ok;
};
function initPost(r) {
  const gl = r.getContext(); POST.hdr = canHdr(gl); r.resetState(); POST.ok = true; const v = x => ({ value: x }), P = POST;
  P.aoU = { tD: v(null), iP: v(new Matrix4()), px: v(new THREE.Vector2()), pj: v(1) };
  P.ao = fsMat(P.aoU, `uniform highp sampler2D tD; uniform mat4 iP; uniform vec2 px; uniform float pj;
    vec3 vp(vec2 q){ float d=texture2D(tD,q).r; vec4 p=iP*vec4(vec3(q,d)*2.-1.,1.); return p.xyz/p.w; }
    void main(){ float d=texture2D(tD,u).r; if(d>.99999){ gl_FragColor=vec4(1.,1.,0.,1.); return; } vec3 P=vp(u); vec3 r=vp(u+vec2(px.x,0.))-P, l=P-vp(u-vec2(px.x,0.)), t=vp(u+vec2(0.,px.y))-P, b=P-vp(u-vec2(0.,px.y)); vec3 dx=abs(r.z)<abs(l.z)?r:l, dy=abs(t.z)<abs(b.z)?t:b, n=normalize(cross(dx,dy));
      float z=-P.z, R=clamp(z*.075,.9,9.), rs=min(R*pj/z,.16); vec2 g=mod(floor(gl_FragCoord.xy),4.); float ns=fract((g.x*4.+g.y*7.+mod(g.x*g.y,3.)*2.)/16.+.03), a=0.; for(int i=0;i<10;i++){ float k=(float(i)+ns+.15)/10.2, an=float(i)*2.39996+ns*6.2831853; vec3 s=vp(u+vec2(cos(an)*px.x/px.y,sin(an))*k*rs)-P; float L=length(s)+1e-4; a+=max(dot(s,n)/L-.08-.0011*z,0.)*max(1.-L/(R*1.25),0.); }
      gl_FragColor=vec4(mix(clamp(1.-a*.27,0.,1.),1.,smoothstep(130.,320.,z)),z/600.,0.,1.); }`);
  P.blurU = { t: v(null), px: v(new THREE.Vector2()) }; P.blur = fsMat(P.blurU, `uniform sampler2D t; uniform vec2 px; void main(){ vec2 c=texture2D(t,u).rg; float s=0.,w=0.; for(int y=-2;y<2;y++) for(int x=-2;x<2;x++){ vec2 q=texture2D(t,u+vec2(x,y)*px).rg; float k=max(0.,1.-abs(q.g-c.g)/(c.g*.05+.0002))+.001; s+=q.r*k; w+=k; } gl_FragColor=vec4(s/w,c.g,0.,1.); }`);
  P.dnU = { t: v(null), px: v(new THREE.Vector2()), k: v(0) }; P.dn = fsMat(P.dnU, `uniform sampler2D t; uniform vec2 px; uniform float k; vec3 f(vec2 o){ vec3 c=min(texture2D(t,u+o*px).rgb,vec3(24.)); if(!(c.r+c.g+c.b>=0.)) return vec3(0.); if(k>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(k,k*2.6,l)/(1.+l*.12); } return c; } void main(){ gl_FragColor=vec4((f(vec2(-1.,-1.))+f(vec2(1.,-1.))+f(vec2(-1.,1.))+f(vec2(1.,1.)))*.25,1.); }`);
  P.upU = { t: v(null), px: v(new THREE.Vector2()), k: v(1) }; P.up = fsMat(P.upU, `uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec3 c=texture2D(t,u).rgb*4.; c+=(texture2D(t,u+px*vec2(1.,0.)).rgb+texture2D(t,u-px*vec2(1.,0.)).rgb+texture2D(t,u+px*vec2(0.,1.)).rgb+texture2D(t,u-px*vec2(0.,1.)).rgb)*2.; c+=texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+px*vec2(1.,-1.)).rgb+texture2D(t,u-px*vec2(1.,-1.)).rgb; gl_FragColor=vec4(c/16.*k,1.); }`, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
  P.shU = { tD: v(null), s: v(new V3()), as: v(1) }; P.sh = fsMat(P.shU, `uniform highp sampler2D tD; uniform vec3 s; uniform float as; void main(){ vec2 d=(s.xy-u)*.9/22.; float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5), a=0., w=1.; vec2 q=u+d*n; for(int i=0;i<22;i++){ a+=step(.99999,texture2D(tD,q).r)*w*smoothstep(.75,.0,length((q-s.xy)*vec2(as,1.))); w*=.95; q+=d; } gl_FragColor=vec4(vec3(a/14.*s.z),1.); }`);
  P.fU = { t: v(null), tA: v(null), tB: v(null), tS: v(null), px: v(new THREE.Vector2()), k: v(new THREE.Vector4()), ex: v(1), sc: v(new Color()), z: v(0), tint: v(new Color(1, 1, 1)), as: v(1) };
  P.fin = fsMat(P.fU, `uniform sampler2D t,tA,tB,tS; uniform vec2 px; uniform vec4 k; uniform float ex,z,as; uniform vec3 sc,tint; ${TONE}
    vec3 lg(vec3 c){ return c/(1.+max(c.r,max(c.g,c.b))); }
    void main(){ vec3 c=texture2D(t,u).rgb; if(z>.01){ vec2 d=(u-vec2(.5,.45)); float m=dot(d,d); d*=-z*m*.16; for(int i=1;i<6;i++) c+=texture2D(t,u+d*float(i)).rgb; c/=6.; }
      vec3 b=(lg(texture2D(t,u+vec2(px.x,0.)).rgb)+lg(texture2D(t,u-vec2(px.x,0.)).rgb)+lg(texture2D(t,u+vec2(0.,px.y)).rgb)+lg(texture2D(t,u-vec2(0.,px.y)).rgb))*.25, l=lg(c); l=max(l+(l-b)*k.w,0.); c=l/max(1.-max(l.r,max(l.g,l.b)),.03);
      float ao=mix(1.,texture2D(tA,u).r,k.x); c*=mix(vec3(1.),vec3(ao)+(1.-ao)*vec3(.10,.07,.13),1.); c+=texture2D(tB,u).rgb*k.y; c+=texture2D(tS,u).r*sc*k.z; c*=tint;
      vec2 q=(u-.5)*vec2(mix(1.,as,.35),1.); c*=1.-.42*smoothstep(.12,.62,dot(q,q)); c=grade(film(c*ex*1.5)); c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; gl_FragColor=vec4(c,1.); }`);
  const W1 = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); W1.needsUpdate = true; P.white = W1; P.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); P.black.needsUpdate = true;
}
function sizePost(w, h, cfg) { // cfg: { ms, ao, bloom, shafts }
  const P = POST; if (!P.hdr) cfg = { ...cfg, ao: 0, bloom: 0, shafts: 0 }; w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); if (P.w === w && P.h === h && P.cfg.ms === cfg.ms) { P.cfg = cfg; return; } for (const t of P.all || []) { t.depthTexture?.dispose(); t.dispose(); } P.w = w; P.h = h; P.cfg = cfg; P.all = [];
  const rt = (a, b, o = {}) => { const t = new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false, ...o }); P.all.push(t); return t; };
  P.main = rt(w, h, { depthBuffer: true, samples: cfg.ms, ...P.hdr ? {} : { type: THREE.UnsignedByteType, colorSpace: THREE.SRGBColorSpace } }); P.main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); P.a0 = rt(w / 2, h / 2, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); P.a1 = rt(w / 2, h / 2); P.s0 = rt(w / 4, h / 4); P.b = []; for (let i = 1; i < 7; i++) P.b.push(rt(w >> i, h >> i));
}
function shoot(r, sc, cm, cfg, o) { // draw one view and develop it. o: { exposure, sun, zoom, tint, bloom }
  const P = POST; if (!P.hdr) cfg = P.cfg; r.setRenderTarget(P.main); r.render(sc, cm); const F = P.fU;
  F.tA.value = P.white; F.tB.value = F.tS.value = P.black; F.k.value.set(0, 0, 0, cfg.sharp ?? .35);
  if (cfg.ao) { P.aoU.tD.value = P.main.depthTexture; P.aoU.iP.value.copy(cm.projectionMatrixInverse); P.aoU.px.value.set(1 / P.w, 1 / P.h); P.aoU.pj.value = cm.projectionMatrix.elements[5] * .5; FSQ(r, P.ao, P.a0); P.blurU.t.value = P.a0.texture; P.blurU.px.value.set(1 / P.a0.width, 1 / P.a0.height); FSQ(r, P.blur, P.a1); F.tA.value = P.a1.texture; F.k.value.x = 1; }
  if (cfg.bloom) { let s = P.main.texture, sw = P.w, sh = P.h; P.b.forEach((b, i) => { P.dnU.t.value = s; P.dnU.px.value.set(.5 / sw * (i ? 1 : 1), .5 / sh); P.dnU.k.value = i ? 0 : 1.15; FSQ(r, P.dn, b); s = b.texture; sw = b.width; sh = b.height; }); const ac = r.autoClear; r.autoClear = false; for (let i = P.b.length - 1; i > 0; i--) { P.upU.t.value = P.b[i].texture; P.upU.px.value.set(1 / P.b[i].width, 1 / P.b[i].height); P.upU.k.value = .85; FSQ(r, P.up, P.b[i - 1]); } r.autoClear = ac; F.tB.value = P.b[0].texture; F.k.value.y = (o.bloom ?? 1) * .085; }
  if (cfg.shafts && o.sun) { const q = _shV.copy(o.sun).multiplyScalar(1000).add(cm.position).project(cm), fr = _shF.set(0, 0, -1).applyQuaternion(cm.quaternion).dot(o.sun); if (fr > .15) { const e = Math.max(Math.abs(q.x), Math.abs(q.y)), f = clamp(1.7 - e) * sstep(.15, .5, fr); if (f > .01) { P.shU.tD.value = P.main.depthTexture; P.shU.s.value.set(q.x * .5 + .5, q.y * .5 + .5, f); P.shU.as.value = P.w / P.h; FSQ(r, P.sh, P.s0); F.tS.value = P.s0.texture; F.sc.value.copy(o.sunC); F.k.value.z = (o.shaft ?? 1) * .42; } } }
  F.t.value = P.main.texture; F.px.value.set(1 / P.w, 1 / P.h); F.ex.value = o.exposure ?? 1; F.z.value = o.zoom || 0; F.tint.value.copy(o.tint || _white); F.as.value = P.w / P.h; FSQ(r, P.fin, null);
}
const _shV = new V3(), _shF = new V3(), _white = new Color(1, 1, 1);

// ───────── one big shadow map of everything that never moves, drawn when a map loads
function bakeFar(r, root, sunDir, box, size = 2048) {
  LK.farT.value?.dispose?.(); if (LK.farRT) { LK.farRT.dispose(); LK.farRT = null; } LK.farP.value.x = 0; if (!box) return;
  const c = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 3000), mid = new V3((box[0] + box[1]) / 2, 0, (box[2] + box[3]) / 2); c.position.copy(mid).addScaledVector(sunDir, 1200); c.lookAt(mid); c.updateMatrixWorld(); const inv = c.matrixWorldInverse, q = new V3(); let a = 1e9, b = -1e9, d = 1e9, e = -1e9, n = 1e9, f = -1e9;
  for (const x of [box[0], box[1]]) for (const y of [box[4], box[5]]) for (const z of [box[2], box[3]]) { q.set(x, y, z).applyMatrix4(inv); a = Math.min(a, q.x); b = Math.max(b, q.x); d = Math.min(d, q.y); e = Math.max(e, q.y); n = Math.min(n, -q.z); f = Math.max(f, -q.z); } Object.assign(c, { left: a, right: b, bottom: d, top: e, near: Math.max(.5, n - 5), far: f + 5 }); c.updateProjectionMatrix();
  const rt = new THREE.WebGLRenderTarget(size, size, { generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); rt.depthTexture = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); const plain = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), cut = new Map(), hid = [], sw = [];
  root.traverse(o => { if (!o.isMesh) return; const m = o.material; if (!o.castShadow || o.userData.live || !o.visible) { hid.push([o, o.visible]); o.material = NODRAW; sw.push([o, m]); return; } sw.push([o, m]); if (m.alphaTest > 0 && m.map) { if (!cut.has(m)) cut.set(m, new THREE.MeshBasicMaterial({ map: m.map, alphaTest: m.alphaTest, side: THREE.DoubleSide })); o.material = cut.get(m); } else o.material = plain; });
  const par = root.parent, sc = new THREE.Scene(); sc.add(root); const au = r.shadowMap.enabled; r.shadowMap.enabled = false; r.setRenderTarget(rt); r.render(sc, c); r.setRenderTarget(null); r.shadowMap.enabled = au; if (par) par.add(root); else sc.remove(root); for (const [o, m] of sw) o.material = m; plain.dispose(); for (const m of cut.values()) m.dispose();
  LK.farRT = rt; LK.farT.value = rt.depthTexture; LK.farM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(inv); LK.farP.value.set(1, 1 / size);
}
const NODRAW = new THREE.MeshBasicMaterial({ visible: false });
