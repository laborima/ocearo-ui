(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,67225,a=>{"use strict";var b=a.i(43476),c=a.i(71645),d=a.i(82897),e=a.i(60099),f=a.i(44909),g=a.i(90072),h=a.i(22831),i=a.i(93346),j=a.i(66799),k=a.i(85709),l=a.i(78461),m=a.i(9617);let n=new g.p$({transparent:!0,opacity:0,depthWrite:!1,colorWrite:!1,side:g.Vs}),o=({y:a=-.3})=>{let{t:d}=(0,h.f)(),{placingWaypoint:e}=(0,c.useSyncExternalStore)(m.l,m.q,m.q),f=(0,k.$)("navigation.position"),{heading:g}=(0,l.U)(),o=(0,c.useRef)(!1),p=i.f;return e&&Number.isFinite(f?.latitude)?(0,b.jsx)("group",{rotation:[0,g,0],position:[0,a,0],children:(0,b.jsx)("mesh",{rotation:[-Math.PI/2,0,0],material:n,onClick:async a=>{if(o.current||a.delta>8)return;a.stopPropagation();let b=a.object.worldToLocal(a.point.clone()),c=b.x/p,e=b.y/p,g=f.latitude,h=g+e/6371e3*180/Math.PI,i=f.longitude+c/(6371e3*Math.cos(g*Math.PI/180))*180/Math.PI,k=new Date,l=`WPT ${String(k.getHours()).padStart(2,"0")}:${String(k.getMinutes()).padStart(2,"0")}`;o.current=!0;try{let a=j.f.generateUUID();try{await j.f.saveWaypoint(a,j.f.createWaypointFeature(i,h,l,d("waypointPicker.description"))),await j.f.setDestinationWaypoint(a)}catch(a){if(404!==a.status)throw a;await j.f.setDestinationPosition(h,i)}(0,m.k)(!1),(0,m.S)(d("waypointPicker.set",{name:l,distance:(Math.hypot(c,e)/1852).toFixed(2)}))}catch(a){(0,m.S)(d("waypointPicker.failed",{error:a.message}))}finally{o.current=!1}},children:(0,b.jsx)("planeGeometry",{args:[2e4,2e4]})})}):null};var p=a.i(66326),q=a.i(98903),r=a.i(38408),s=a.i(83646),t=a.i(54008),u=a.i(58567),v=a.i(14421),w=a.i(95430);let x=6371e3,y=Math.PI/180,z=(a,b,c)=>Math.min(c,Math.max(b,a)),A=(a,b,c)=>{var d;let e;return(e=z((Math.log(a)-(d=Math.log(b)))/(Math.log(c)-d),0,1))*e*(3-2*e)},B=a=>((a+180)%360+360)%360-180,C=(a,b,c=x)=>{let d=Math.cos(a*y)*c;return[d*Math.cos(b*y),d*Math.sin(b*y),Math.sin(a*y)*c]},D=(a,b)=>{let c=Math.sin(a*y),d=Math.cos(a*y),e=Math.sin(b*y),f=Math.cos(b*y);return{east:[-e,f,0],north:[-c*f,-c*e,d],up:[d*f,d*e,c]}},E=(a,b)=>2*x*Math.asin(Math.min(1,Math.sqrt(Math.sin((b.lat-a.lat)*y/2)**2+Math.cos(a.lat*y)*Math.cos(b.lat*y)*Math.sin((b.lon-a.lon)*y/2)**2))),F=({lat:a,lon:b},c,d)=>({lat:z(a+d/x/y,-84,84),lon:B(b+c/(x*Math.max(.1,Math.cos(a*y)))/y)}),G=(a,b,c)=>({lat:a.lat+(b.lat-a.lat)*c,lon:B(a.lon+B(b.lon-a.lon)*c)}),H=(a,b)=>a/2**b*360-180,I=(a,b)=>Math.atan(Math.sinh(Math.PI*(1-2*a/2**b)))/y,J=(a,b,c)=>({tilt:b*(1-A(a,6e3,25e5)),azimuth:c*(1-A(a,2e4,15e5))}),K=(a,b,c,d)=>{let{east:e,north:f,up:g}=D(a.lat,a.lon),h=C(a.lat,a.lon),i=Math.sin(d),j=Math.cos(d),k=e.map((a,b)=>a*i+f[b]*j),l=e.map((a,b)=>a*j-f[b]*i),m=Math.sin(c),n=Math.cos(c),o=g.map((a,b)=>a*n-k[b]*m),p=g.map((a,b)=>a*m+k[b]*n);return{position:h.map((a,c)=>a+o[c]*b),right:l,top:p,back:o}},L=`
    uniform vec3 uCenter;
    varying vec2 vUv;
    varying vec3 vNormalE;
    varying vec3 vView;
    void main() {
        vUv = uv;
        vNormalE = normalize(uCenter + position);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        // The normal in view space: the tile's matrix only scales uniformly
        vView = vec3(dot(normalize(mat3(modelViewMatrix) * vNormalE), normalize(-mv.xyz)), 0.0, 0.0);
        gl_Position = projectionMatrix * mv;
    }
`,M=`
    uniform sampler2D uMap;
    uniform float uOpacity;
    uniform float uSpace;
    uniform float uRed;
    uniform float uGain;
    uniform vec3 uSun;
    uniform vec3 uHaze;
    varying vec2 vUv;
    varying vec3 vNormalE;
    varying vec3 vView;
    void main() {
        vec3 c = texture2D(uMap, vUv).rgb * uGain;
        // Day and night, only once the Earth reads as a globe: close to the
        // boat a chart in the shade would only be harder to read
        float day = smoothstep(-0.12, 0.22, dot(normalize(vNormalE), uSun));
        c *= mix(1.0, mix(0.2, 1.12, day), uSpace);
        // Air, thicker towards the limb
        float rim = pow(1.0 - clamp(vView.x, 0.0, 1.0), 3.0);
        c = mix(c, uHaze * mix(0.35, 1.0, day), rim * 0.7 * uSpace);
        // Night vision theme: red only
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(c, vec3(1.0, 0.2, 0.13) * l * 0.9, uRed);
        gl_FragColor = vec4(c, uOpacity);
        #include <colorspace_fragment>
    }
`;class N{constructor({load:a,minZoom:b,maxZoom:c,detail:d=1.4,keep:e=220,parallel:f=6,renderOrder:h=0,uniforms:i,onLoad:j}){Object.assign(this,{load:a,minZoom:b,maxZoom:c,detail:d,keep:e,parallel:f,renderOrder:h,uniforms:i,onLoad:j}),this.root=new g.C9,this.root.matrixAutoUpdate=!1,this.tiles=new Map,this.shown=[],this.wanted=[],this.active=0,this.frame=0,this.disposed=!1,this.fetchZoom=c,this.sphere=new g.L0,this.frustum=new g.eW,this.matrix=new g.nd}tile(a,b,c){let d=`${a}/${b}/${c}`,e=this.tiles.get(d);if(!e){let{center:f,radius:h,size:i}=((a,b,c)=>{let d=H(b,a),e=H(b+1,a),f=0===c?90:I(c,a),g=c===2**a-1?-90:I(c+1,a),h=C(I(c+.5,a),(d+e)/2),i=0;for(let a of[f,(f+g)/2,g,f>0&&g<0?0:f])for(let b of[d,(d+e)/2,e]){let c=C(a,b);i=Math.max(i,Math.hypot(c[0]-h[0],c[1]-h[1],c[2]-h[2]))}return{center:h,radius:i,size:2*Math.PI*x/2**a*Math.max(.09,Math.cos(I(c+.5,a)*y))}})(a,b,c);e={key:d,z:a,x:b,y:c,center:f,centerV:new g.cE(...f),radius:h,size:i,state:"idle",mesh:null,used:0,retryAt:0,px:0},this.tiles.set(d,e)}return e}visible(a){return this.sphere.center.copy(a.centerV),this.sphere.radius=1.1*a.radius,this.frustum.intersectsSphere(this.sphere)&&((a,b,c)=>{let d=Math.hypot(...a);if(d<=x||c>=x)return!0;let e=Math.hypot(...b);return Math.acos(z((a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/(d*e),-1,1))<Math.acos(x/d)+Math.asin(Math.min(1,c/x))})(this.camera,a.center,a.radius)}want(a){a.used=this.frame,("idle"===a.state||"failed"===a.state&&performance.now()>a.retryAt)&&this.wanted.push(a)}visit(a,b){let c=Math.hypot(this.camera[0]-a.center[0],this.camera[1]-a.center[1],this.camera[2]-a.center[2]);if(a.px=a.size*this.pxFactor/Math.max(c-.7*a.radius,.05*a.size),this.want(a),a.z<Math.min(this.maxZoom,this.fetchZoom)&&a.px>256*this.detail){let c=[];for(let b=0;b<4;b++){let d=this.tile(a.z+1,2*a.x+(1&b),2*a.y+(b>>1));this.visible(d)&&c.push(d)}if(c.length&&b&&c.every(a=>"ready"===a.state))return void c.forEach(a=>this.visit(a,!0));c.forEach(a=>this.visit(a,!1))}b&&"ready"===a.state&&this.next.push(a)}update(a,b,c){this.frame++,this.camera=a,this.pxFactor=c,this.frustum.setFromProjectionMatrix(b),this.wanted.length=0,this.next=[];let d=2**this.minZoom;for(let a=0;a<d;a++)for(let b=0;b<d;b++){let c=this.tile(this.minZoom,a,b);this.visible(c)&&this.visit(c,!0)}this.shown.forEach(a=>{a.mesh&&(a.mesh.visible=!1)}),this.next.forEach(a=>{a.mesh.visible=!0}),this.shown=this.next,this.paused||this.pump(),this.frame%30==0&&this.evict()}place(a){for(let b of this.shown)b.mesh.matrixWorld.multiplyMatrices(a,this.matrix.makeTranslation(b.centerV))}preload(){let a=2**this.minZoom;for(let b=0;b<a;b++)for(let c=0;c<a;c++){let a=this.tile(this.minZoom,b,c);"idle"===a.state&&this.fetch(a)}}pump(){for(let a of(this.wanted.sort((a,b)=>a.z-b.z||b.px-a.px),this.wanted)){if(this.active>=this.parallel)break;this.fetch(a)}}async fetch(a){a.state="loading",this.active++;let b=null;try{var c;let d;b=await (c=this.load(a.z,a.x,a.y,()=>{a.mesh&&(a.mesh.material.uniforms.uMap.value.needsUpdate=!0,this.onLoad?.())}),Promise.race([c,new Promise((a,b)=>{d=setTimeout(()=>b(Error("Tile timeout")),2e4)})]).finally(()=>clearTimeout(d)))}catch{}if(this.active--,!this.disposed){if(!b){a.state="failed",a.retryAt=performance.now()+3e4;return}a.mesh=this.build(a,b),a.state="ready",this.onLoad?.()}}build(a,b){let{positions:c,uvs:d,index:e}=((a,b,c,d)=>{let e=a<4?24:a<7?12:6,f=e+3,g=2**a,h=new Float32Array(f*f*3),i=new Float32Array(f*f*2),j=x*Math.min(.02,.06/2**a);for(let k=0;k<f;k++)for(let l=0;l<f;l++){let m=z((l-1)/e,0,1),n=z((k-1)/e,0,1),o=0===l||0===k||l===f-1||k===f-1,p=0===k&&0===c?90:k===f-1&&c===g-1?-90:null,q=C(p??I(c+n,a),H(b+m,a),x-(o&&null===p?j:0)),r=k*f+l;h.set([q[0]-d[0],q[1]-d[1],q[2]-d[2]],3*r),i.set([m,n],2*r)}let k=new Uint16Array((f-1)*(f-1)*6),l=0;for(let a=0;a<f-1;a++)for(let b=0;b<f-1;b++){let c=a*f+b;k.set([c,c+f,c+1,c+1,c+f,c+f+1],l),l+=6}return{positions:h,uvs:i,index:k}})(a.z,a.x,a.y,a.center),f=new g.ld;f.setAttribute("position",new g.f5(c,3)),f.setAttribute("uv",new g.f5(d,2)),f.setIndex(new g.f5(e,1));let h=new g.Sk(b);h.flipY=!1,h.colorSpace=g.nj,h.minFilter=g.Q4,h.anisotropy=4,h.needsUpdate=!0;let i=new g.Zg({uniforms:{...this.uniforms,uMap:{value:h},uCenter:{value:a.centerV}},vertexShader:L,fragmentShader:M,transparent:!0,precision:"highp"}),j=new g.kE(f,i);return j.matrixAutoUpdate=!1,j.matrixWorldAutoUpdate=!1,j.frustumCulled=!1,j.visible=!1,j.renderOrder=this.renderOrder,this.root.add(j),j}release(a){a.mesh&&(this.root.remove(a.mesh),a.mesh.geometry.dispose(),a.mesh.material.uniforms.uMap.value.image?.close?.(),a.mesh.material.uniforms.uMap.value.dispose(),a.mesh.material.dispose(),a.mesh=null)}evict(){let a=[...this.tiles.values()].filter(a=>"ready"===a.state);for(let b of(a.sort((a,b)=>a.used-b.used),a.slice(0,Math.max(0,a.length-this.keep)))){if(b.used===this.frame)break;this.release(b),this.tiles.delete(b.key)}if(this.tiles.size>4e3)for(let[a,b]of this.tiles)"idle"===b.state&&b.used<this.frame-60&&this.tiles.delete(a)}dispose(){this.disposed=!0,this.tiles.forEach(a=>this.release(a)),this.tiles.clear()}}var O=a.i(67561),P=a.i(77291),Q=a.i(39271),R=a.i(62588),S=a.i(30997),T=a.i(46991),U=a.i(34297),V=a.i(8066),W=a.i(98392);let X=!1,Y=a=>-5+10*a,Z=Array.from({length:49},(a,b)=>{let c=b/48;return c*c*(3-2*c)*.3+.7*c}),$=()=>X?Z.filter((a,b)=>b%6==0):Z,_=({beam:a,draft:b,freeboard:c,entry:d=.3,run:e=.15,transom:f=.85,bowRise:g=.25,deadrise:h=.15,bilge:i=.25,flare:j=.15})=>{let k=b=>Math.max(.015,a/2*Math.sin(Math.min(b/d,1)*Math.PI/2)**1.4*(b>1-e?1-(1-f)*((b-(1-e))/e)**1.6:1)),l=a=>c+g*Math.max(0,1-a/.4)**2,m=a=>{let c=k(a),d=b*Math.min(1,.2+a/.1)*(a>.85?1-.3*(a-.85)/.15:1),e=l(a),f=Math.min(i,.8*d,.55*c),g=c-f,m=[[0,-d],[.5*g,-d+d*h*.35],[g,-d+d*h*.6]],n=-d+d*h*.6+f;for(let a of[.25,.5,.75,1]){let b=-Math.PI/2+a*Math.PI/2;m.push([g+f*Math.cos(b),n+f*Math.sin(b)])}let o=j*c*Math.max(0,1-a/.35);return m.push([c+.4*o,(n+e)/2],[c+o,e]),m},n=(0,V.i)((0,V.B)($().map(a=>({z:Y(a),pts:m(a)})))),o=(0,V.i)((0,V.B)($().map(a=>{let b=m(a)[m(a).length-1][0];return{z:Y(a),pts:[[0,l(a)+.015],[.6*b,l(a)+.01],[b,l(a)]]}}),!0)),p=m(1),q=(0,V.E)([...p.slice().reverse().map(([a,b])=>[-a,b]),...p.slice(1)],Y(1)),r=(a,b)=>{let c=m(a);for(let a=1;a<c.length;a++)if(b<=c[a][1]){let[d,e]=c[a-1],[f,g]=c[a];return d+(f-d)*(0,V.Y)((b-e)/(g-e||1))}return c[c.length-1][0]},s=(0,V.i)((0,V.B)($().slice(1).map(a=>({z:Y(a),pts:[[r(a,-.02)+.006,-.02],[r(a,.06)+.006,.06]]}))));return{body:(0,V.F)([n,o,q]),dark:s,deckAt:l,beamAt:k,sideX:r,flareAt:a=>j*Math.max(0,1-a/.35)}},aa=(a,b,c,[d,e,f],h=.06)=>{let i=X?new g.kG(a,b,c):new U.f(a,b,c,2,Math.max(.001,.99*Math.min(h,a/2,b/2,c/2)));return i.translate(d,e+b/2,f),i},ab=(a,b,[c,d,e],f=.12)=>aa(a+.02,f,b+.02,[c,d,e],.02),ac=(a,b,c=0)=>{let d=new g.Ow(a.map(([a,b])=>new g.wq(-a,b))),e=new g.Jy(d,{depth:b,bevelEnabled:!X,bevelThickness:.03,bevelSize:.03,bevelSegments:2});return e.rotateY(Math.PI/2),e.translate(c-b/2,0,0),e},ad=(a,b,[c,d,e],f=16,h=a)=>{let i=new g.o1(h,a,b,X?4:f);return i.translate(c,d+b/2,e),i},ae=([a,b,c],d=.6)=>[ad(.03,d,[a,b,c],8,.022),aa(.34,.03,.05,[a,b+.7*d,c],.01),aa(.26,.035,.07,[a,b+d+.02,c],.015)],af=([a,b,c],d=1)=>[ad(.07,.35,[a,b,c],12,.06),aa(.14,.1,.16,[a,b+.35,c],.03),(0,V.m)([a,b+.4,c],[a+.55*d,b+.75,c+.25],.025,.018,8)],ag=([a,b,c],d=.32,e=.07,f=0)=>{let h=new g.aQ(e,d,4,10);return h.rotateX(Math.PI/2+f),h.translate(a,b,c),h},ah=([a,b,c],d,e=.32,f=.07)=>{let g=Math.sign(a)||1;return[ag([a,b,c],e,f),(0,V.m)([a-g*f*1.2,b-f,c-.35*e],[a+g*f*.4,d,c-.35*e],.012,.012,6),(0,V.m)([a-g*f*1.2,b-f,c+.35*e],[a+g*f*.4,d,c+.35*e],.012,.012,6)]},ai=(a,b,c,d=.12)=>(0,V.i)((0,V.B)(Array.from({length:17},(e,f)=>{let g=b+f/16*(c-b),h=a.beamAt(g)*(1+.3*a.flareAt(g)),i=a.deckAt(g);return{z:Y(g),pts:[[h-.035,i],[h-.035,i+d],[h,i+d],[h,i]]}}))),aj=(a,b,c,d,e=.09)=>{let f=[];for(let h=0;h<=16;h++){let i=c+h/16*(d-c);f.push(new g.cE(a.sideX(i,b)+.6*e,b,Y(i)))}let h=f.map(a=>new g.cE(-a.x,a.y,a.z)),i=0===c?[...h.reverse(),...f.slice(1)]:[...f,...h.reverse().slice(1)];return new g.Dn(new g.$7(i),64,e,8,!1)},ak=(a,b,c,d,e)=>(0,V.i)((0,V.B)(Array.from({length:13},(f,g)=>{let h=b+g/12*(c-b);return{z:Y(h),pts:[[a.sideX(h,d)+.01,d],[a.sideX(h,e)+.01,e]]}}))),al=(a,b,c)=>new g.cE(a,b,c),am=(a,b,c,d={})=>{let e=(0,W.f)({tack:a,head:b,clew:c,camber:.07,draft:.4,twist:.08,leeward:1,rows:X?3:8,cols:X?2:6,...d});return e.deleteAttribute("uv"),e},an=({beam:a,mast:b,mizzen:c=0,roof:d=.35,saloon:e=!1,freeboard:f=.55,overhang:g=0})=>{let h=_({beam:a,draft:.25,freeboard:f,entry:.5,run:.28,transom:.86,bowRise:.1,deadrise:.55,bilge:.25,flare:.1}),i=h.deckAt(.5),j=.62*a,k=[h.body,ac([[-2.3,0],[-1.6,d],[1.2,d],[1.35,0]],j).translate(0,i,0),(0,V.D)({y:-.15,lead:-.85,chord:.8},{y:-1.55,lead:-.6,chord:.55},.12),aa(.26,.24,1.1,[0,-1.8,-.35],.11),(0,V.D)({y:0,lead:3.85,chord:.4},{y:-1,lead:3.95,chord:.28},.11)],l=[h.dark,ac([[-2.1,.35*d],[-1.68,.82*d],[1,.82*d],[1.05,.35*d]],j+.03).translate(0,i,0),ak(h,.3,.62,.55*f,.72*f),ac([[1.2,0],[1.4,.9*d],[1.9,.95*d],[2,0]],.85*j).translate(0,i,0)];e&&(k.push(ac([[-.9,0],[-.4,.42],[1.1,.42],[1.2,0]],.9*j).translate(0,i+d,0)),l.push(ac([[-.78,.08],[-.45,.34],[1,.34],[1.05,.08]],.9*j+.03).translate(0,i+d,0)));let m=i+b;return k.push(ad(.07,b,[0,i,-.9],10,.045)),k.push((0,V.m)([0,i+1,-.9],[0,i+1,2.7],.06)),k.push(am(al(0,i+1.1,-.9+.08),al(0,m-.3,-.9+.08),al(0,i+1.15,2.6),{headWidth:.4})),k.push(am(al(0,i+.15,-4.9-g),al(0,m-.12*b,-.9-.05),al(0,i+.6,-.9+1.4))),k.push((0,V.m)([0,i+.1,-4.95-g],[0,m-.12*b,-.9],.012)),k.push((0,V.m)([0,m,-.9],[0,i+.1,4.9],.012)),c&&(k.push(ad(.055,c,[0,i,3.2],10,.035)),k.push(am(al(0,i+.8,3.2+.06),al(0,i+c-.2,3.2+.06),al(0,i+.85,4.9)))),{body:k,dark:l}},ao={30:()=>{let a=_({beam:2.8,draft:.6,freeboard:.62,entry:.42,run:.2,transom:.82,bowRise:.5,deadrise:.35,bilge:.35,flare:.25}),b=a.deckAt(.45),c=new g.o1(.32,.32,1.2,18);return c.rotateZ(Math.PI/2),c.translate(0,b+.42,2.3),{body:[a.body,ai(a,.12,1,.16),aa(1.8,.45,1.9,[0,b,-1],.06),ac([[-1.85,0],[-1.65,.5],[-.45,.52],[-.4,0]],1.5).translate(0,b+.45,0),...ae([.35,b+.97,-1],.35),ad(.05,1.7,[0,b+.97,-.5],10,.035),(0,V.m)([0,b+1.4,-.5],[0,b+.55,1.5],.03,.025,8),(0,V.m)([.7,b+.3,-.3],[.45,b+2.3,-.4],.03,.025,8),(0,V.m)([-.7,b+.3,-.3],[-.45,b+2.3,-.4],.03,.025,8),c,aa(.25,.42,.25,[-.75,b,2.3],.04),aa(.25,.42,.25,[.75,b,2.3],.04),(0,V.m)([-1.05,b,4.2],[-.95,b+1.35,4.2],.06),(0,V.m)([1.05,b,4.2],[.95,b+1.35,4.2],.06),(0,V.m)([-.95,b+1.35,4.2],[.95,b+1.35,4.2],.06),ad(.12,.22,[-.65,b+.97,-.3],10)],dark:[a.dark,ac([[-1.75,.18],[-1.66,.42],[-.5,.44],[-.47,.18]],1.52).translate(0,b+.45,0),ak(a,.05,.95,a.deckAt(.5)-.12,a.deckAt(.5)-.06)]}},31:()=>{let a=_({beam:3.5,draft:.75,freeboard:.65,entry:.5,run:.25,transom:.78,bowRise:.35,deadrise:.3,bilge:.5,flare:.15}),b=a.deckAt(.45),c=(0,V.F)([aj(a,a.deckAt(.1)-.15,0,.22,.13),aj(a,b-.12,.88,1,.1)]);return{body:[a.body,aa(2.4,.65,3,[0,b,-.3],.1),aa(1.9,.8,1.5,[0,b+.65,-.6],.1),ad(.05,1,[0,b+1.45,-.2]),aa(.8,.45,.5,[0,b,3.4],.08),ad(.12,.5,[0,b,2.5]),c,...ae([0,b+1.45,-.2],.55),...((a,b)=>{let c=[];for(let d=0;d<6;d++){let e=.28+d/5*.57;for(let d of[-1,1]){let f=new g.fa(.09,.035,6,12);f.rotateY(Math.PI/2),f.translate(d*(a.sideX(e,b)+.03),b,Y(e)),c.push(f)}}return c})(a,b-.12),ai(a,.18,1,.14)],dark:[a.dark,ab(1.9,1.5,[0,b+1.05,-.6],.35),ab(2.4,3,[0,b+.3,-.3],.08)]}},35:()=>{let a=_({beam:1.3,draft:.35,freeboard:.6,entry:.42,run:.12,transom:.92,bowRise:.22,deadrise:.3,bilge:.15,flare:.3}),b=a.deckAt(.5),c=new g.e0(.24,1.4,4);return c.rotateY(Math.PI/4),c.translate(0,b+1.5,.2),{body:[a.body,ac([[-1.7,0],[-1.15,.82],[1.5,.82],[2.6,0]],1.05).translate(0,b,0),c,ad(.24,.2,[0,b,-2.75],12,.18),(0,V.m)([0,b+.12,-2.75],[0,b+.18,-3.7],.035),aa(1,.1,1.3,[0,b,3.7],.04),new g.Gu(.16,14,10).translate(0,b+2.25,.2),aa(.5,.08,.4,[0,b,-2.1],.02),aa(.4,.45,.5,[0,b+.82,.9],.04),ad(.12,.2,[.4,b+.82,1.4],10)],dark:[a.dark,ac([[-1.42,.55],[-1.24,.72],[-.3,.72],[-.3,.55]],1.07).translate(0,b,0)]}},37:()=>{let a=_({beam:3.1,draft:.38,freeboard:.85,entry:.45,run:.1,transom:.95,bowRise:.28,deadrise:.8,bilge:.14,flare:.3}),b=a.deckAt(.5);return{body:[a.body,ac([[-1.9,0],[-.5,.72],[2.7,.75],[2.85,0]],2.5).translate(0,b,0),ac([[.1,0],[.45,.32],[2.2,.32],[2.3,0]],2).translate(0,b+.75,0),(0,V.m)([-.9,b+1.07,1.7],[0,b+1.6,1.8],.05),(0,V.m)([.9,b+1.07,1.7],[0,b+1.6,1.8],.05),aa(2.6,.06,.5,[0,.12,4.85],.02),aa(.6,.04,.25,[0,b+1.62,1.8],.02)],dark:[a.dark,ak(a,.3,.62,.42,.55),ac([[.14,.1],[.38,.3],[.7,.3],[.7,.1]],2.03).translate(0,b+.75,0),ac([[-1.55,.2],[-.62,.66],[2.4,.68],[2.5,.2]],2.53).translate(0,b,0)]}},40:()=>{let a=_({beam:.72,draft:.3,freeboard:.75,entry:.55,run:.08,transom:.92,bowRise:.08,deadrise:.6,bilge:.1,flare:.05}),b=a=>(0,V.F)([a.clone().translate(-1.25,0,0),a.clone().translate(1.25,0,0)]);return{body:[b(a.body),aa(3.2,.25,8.4,[0,.55,.5],.08),ac([[-3.6,0],[-2.2,.85],[4.2,.85],[4.45,0]],2.9).translate(0,.8,0),ac([[-1.6,0],[-1.1,.35],[.4,.35],[.5,0]],1.5).translate(0,1.65,0),...ae([0,2,-.2],.4)],dark:[b(a.dark),ac([[-3.2,.35],[-2.35,.75],[4,.75],[4,.35]],2.93).translate(0,.8,0),ac([[-1.45,.12],[-1.15,.3],[.3,.3],[.3,.12]],1.53).translate(0,1.65,0)]}},50:()=>{let a=_({beam:3,draft:.45,freeboard:.8,entry:.45,run:.12,transom:.9,bowRise:.32,deadrise:.7,bilge:.18,flare:.3}),b=a.deckAt(.5);return{body:[a.body,ac([[-1.2,0],[-.75,1],[1.65,1],[1.8,0]],2.1).translate(0,b,0),ad(.05,1.1,[0,b+1,.7]),aa(1,.1,.14,[0,b+1.9,.7],.03),aa(.3,.035,.07,[0,b+1.2,.2],.015)],dark:[a.dark,ak(a,.1,.95,a.deckAt(.5)-.14,a.deckAt(.5)-.02),ac([[-.95,.55],[-.8,.9],[1.55,.92],[1.6,.55]],2.13).translate(0,b,0)]}},60:()=>{let a=_({beam:1.5,draft:.3,freeboard:.7,entry:.3,run:.1,transom:.9,bowRise:.12,deadrise:.05,bilge:.15,flare:.22}),b=a.deckAt(.5),c=[a.body,ai(a,0,.18,.1)],d=[a.dark,ak(a,.12,.92,.38,.43),ak(a,.15,.9,.53,.58)],e=b;[[-3,4.75,1.48,.3,.25],[-2.75,4.45,1.46,.28,.3],[-2.45,3.9,1.44,.28,.32],[-2.15,3.2,1.36,.26,.3],[-1.6,2.4,1.1,.22,.25]].forEach(([a,b,f,g,h],i)=>{if(c.push(ac([[a+h,0],[a+.35*h,.35*g],[a,.75*g],[a+.04,g],[b,g],[b,0]],f).translate(0,e,0)),d.push(ac([[a+.55*h-.01,.25*g],[a-.012,.7*g],[b-.12,.7*g],[b-.12,.25*g]],f+.024).translate(0,e,0)),2===i)for(let a of[-1,1])for(let b=0;b<4;b++)c.push(...ah([a*(f/2+.07),e+.1,-.9+.8*b],e+g+.02,.36,.07));3===i&&(c.push(aa(1.6,.06,.32,[0,e+g-.06,a+.25],.02)),d.push(aa(1.38,.08,.06,[0,e+.55*g,a-.01],.01))),e+=g});let f=ac([[1.7,0],[1.95,.55],[2.5,.55],[2.4,0]],.42);for(let[g,h,i]of(f.translate(0,e-.22,0),c.push(f),d.push(ac([[1.92,.47],[1.96,.56],[2.51,.56],[2.49,.47]],.44).translate(0,e-.22,0)),c.push(...ae([0,e,-1],.45)),c.push(ad(.02,.35,[0,a.deckAt(.02),-4.6],8)),[[4.75,1.48,b+.3],[4.45,1.46,b+.58],[3.9,1.44,b+.86]]))c.push(aa(h,.05,.02,[0,i+.05,g-.01],.005));return{body:c,dark:d}},70:()=>{let a=_({beam:1.5,draft:.45,freeboard:.55,entry:.22,run:.14,transom:.82,bowRise:.18,deadrise:0,bilge:.12,flare:.12}),b=a.deckAt(.5),c=[a.body];for(let d=0;d<7;d++){let e=-3.45+.93*d,f=(e+5)/10,g=Math.min(1.36,2*a.beamAt(f)-.12),h=[2,3,4,4,4,4,3][d],i=Math.max(2,Math.round(g/.27));for(let a=0;a<i;a++){let f=h-((a+d)%3==0),j=-g/2+g/i*(a+.5);c.push(aa(g/i-.025,.12*f,.84,[j,b,e],.015))}}return c.push(aa(1.4,1.05,.62,[0,b,3.55],.06)),c.push(aa(1.62,.1,.36,[0,b+1.05,3.4],.03)),c.push(aa(.34,.42,.3,[0,b+1,3.72],.08)),c.push(aa(1,.16,.55,[0,a.deckAt(.03)-.02,-4.4],.05)),c.push(...ae([0,b+1.15,3.4],.45)),c.push(ad(.025,.55,[0,a.deckAt(.03)+.14,-4.3],8)),c.push(...af([.55,b+.5,-1.2],1),...af([-.55,b+.5,1.6],-1)),c.push(...ah([.78,b+.5,3.6],b+.66),...ah([-.78,b+.5,3.6],b+.66)),{body:c,dark:[a.dark,ak(a,.05,.95,.42,.47),ab(1.64,.38,[0,b+1.06,3.4],.07),ab(1.4,.62,[0,b+.9,3.55]),ab(1.4,.62,[0,b+.62,3.55],.06),ab(1.4,.62,[0,b+.38,3.55],.06),aa(.36,.08,.32,[0,b+1.38,3.72],.04)]}},80:()=>{let a=_({beam:1.7,draft:.5,freeboard:.42,entry:.24,run:.12,transom:.84,bowRise:.14,deadrise:0,bilge:.12,flare:.1}),b=a.deckAt(.5),c=[a.body,aa(.9,.12,6.4,[0,b,-.7],.04),aa(1.5,1,.85,[0,b,3.65],.08),aa(1.72,.08,.35,[0,b+1,3.5],.03),aa(.4,.42,.32,[0,b+.95,3.85],.08),aa(.9,.14,.6,[0,a.deckAt(.03)-.02,-4.35],.05),ad(.035,.7,[0,b+.12,-.6]),(0,V.m)([0,b+.8,-.6],[.6,b+.55,-.2],.025)];for(let a of[-.25,0,.25])c.push((0,V.m)([a,b+.17,-3.8],[a,b+.17,2.9],.03,.03,8));for(let a=0;a<6;a++)c.push(aa(.06,.06,.06,[.42,b+.12,-3.5+1.2*a],.02));c.push(aa(.12,.05,6.6,[-.45,b+.3,-.6],.02));for(let a=0;a<7;a++)c.push(ad(.012,.18,[-.45,b+.12,-3.6+1.1*a],6));for(let d of(c.push(...ae([0,b+1.08,3.6],.5)),c.push(...af([.6,b+.12,-.2],1)),c.push(aa(.24,.05,.42,[0,b+.18,4.35],.02)),c.push(ag([0,b+.32,4.36],.28,.075,-.3)),[-4,4.2]))for(let b of[-1,1])c.push(ad(.05,.08,[.45*b,a.deckAt((d+5)/10),d],10));return{body:c,dark:[a.dark,ak(a,.05,.95,.32,.37),ab(1.74,.37,[0,b+1,3.5],.06),ab(1.5,.85,[0,b+.85,3.65]),ab(1.5,.85,[0,b+.58,3.65],.06),ab(1.5,.85,[0,b+.34,3.65],.06),aa(.42,.08,.34,[0,b+1.33,3.85],.04)]}},"36s":()=>an({beam:3,mast:12.5,roof:.3}),"36m":()=>an({beam:3.3,mast:13.8,roof:.36}),"36k":()=>an({beam:2.9,mast:12,mizzen:8,roof:.3,saloon:!0,freeboard:.5,overhang:.4}),"36y":()=>an({beam:2.4,mast:14.5,roof:.28,saloon:!0,freeboard:.5}),"36c":()=>{let a=_({beam:1.25,draft:.2,freeboard:.72,entry:.5,run:.1,transom:.92,bowRise:.08,deadrise:.6,bilge:.25,flare:.05}),b=a=>(0,V.F)([a.clone().translate(-2,0,0),a.clone().translate(2,0,0)]),c=[b(a.body),aa(3.6,.3,6.5,[0,.47,1.4],.1),ac([[-1.8,0],[-1,.65],[2.4,.68],[2.4,0]],3.4).translate(0,.77,0),aa(3.4,.06,1.6,[0,1.45,3.2],.03),...[-1,1].flatMap(a=>[4,2.5].map(b=>ad(.035,.68,[1.6*a,.77,b],8))),(0,V.m)([-2,.72,-3.6],[2,.72,-3.6],.07),ad(.08,15,[0,.77,-1.7],10,.05),(0,V.m)([0,1.72,-1.7],[0,1.72,2.6],.06),am(al(0,1.82,-1.62),al(0,15.42,-1.62),al(0,.72+1.15,2.5),{headWidth:.6}),am(al(0,.82,-3.6),al(0,13.72,-1.75),al(0,1.42,-.6))],d=[b(a.dark),ac([[-1.6,.18],[-1.05,.58],[2.2,.6],[2.25,.18]],3.43).translate(0,.77,0)];for(let b of[-1,1])d.push(ak(a,.3,.7,.42,.55).translate(2*b,0,0));return{body:c,dark:d}}},ap=new Map;Object.keys(ao);let aq={normal:new g.aV({color:9080983,roughness:.5,metalness:.05,side:g.Vs}),alert:new g.aV({color:0xd2504f,roughness:.6,metalness:0,side:g.Vs,transparent:!0,opacity:.88}),selected:new g.aV({color:638975,roughness:.5,metalness:.05,side:g.Vs}),yields:new g.aV({color:9406153,roughness:.6,metalness:0,side:g.Vs,transparent:!0,opacity:.88}),close:new g.aV({color:0xd9a066,roughness:.6,metalness:0,side:g.Vs,transparent:!0,opacity:.88})},ar=new g.aV({color:2501683,roughness:.6,metalness:0});function as({code:a,scaleFactor:c,beamRatio:d}){let e=(a=>{if(!ap.has(a)){let b=ao[a]||ao[70],c=b(),d=(0,V.F)(c.body),e=(0,V.F)(c.dark);c.body[0].computeBoundingBox();let f=c.body[0].boundingBox;ap.set(a,{body:d,dark:e,light:(a=>{X=!0;try{return(0,V.F)(a().body.filter((a,b)=>{if(0===b)return!0;a.computeBoundingBox();let c=a.boundingBox.getSize(new g.cE);return Math.max(c.x,c.y,c.z)>=.5}))}finally{X=!1}})(b),beamRatio:(0,V.Y)((f.max.x-f.min.x)/10)||.25})}return ap.get(a)})(a),f=d?d/e.beamRatio:1;return(0,b.jsxs)("group",{scale:[c*f,c,c],children:[(0,b.jsx)("mesh",{geometry:e.body,material:aq.normal,userData:{full:e.body,light:e.light}}),(0,b.jsx)("mesh",{geometry:e.dark,material:ar,userData:{fixed:!0,detail:!0}})]})}let at=a=>Math.max(a||10,4)*i.f,au=new g.p$({visible:!1}),av=({name:a,sog:d,rank:e,color:f=null})=>{let g=(0,c.useRef)(null);return(0,S.f)(g),(0,b.jsxs)("div",{ref:g,"data-rank":e,className:"whitespace-nowrap px-1.5 py-px rounded-md text-caption tabular-nums",style:{color:"#fff",background:f?`color-mix(in srgb, ${f} 80%, transparent)`:"rgba(10, 16, 22, 0.66)"},children:[(0,b.jsx)("span",{className:"font-semibold",children:a}),d>.2&&(0,b.jsxs)("span",{className:"opacity-75",children:[" ",(0,T.d)(d)," ",(0,T.x)()]})]})},aw=({boatData:a,onClick:c,label:d=null,ref:f})=>{let{length:g,beam:h}=a,i=((a,b,c)=>{let d=Number(a);if(30===d)return 30;if(d>=31&&d<=32)return 31;if(d>=33&&d<=35)return 35;if(36===d)return b>0&&c>0&&c/b>.38?"36c":!(b>0)||b<9?"36s":b<15?"36m":b<24?"36k":"36y";if(37===d)return 37;if(d>=40&&d<=49)return 40;if(d>=50&&d<=59)return 50;if(d>=60&&d<=69)return 60;if(d>=70&&d<=79)return 70;if(d>=80&&d<=89)return 80;if(Number.isFinite(b)&&b>0){if(b<20)return 37;if(b<60)return 50}return 70})(a.shipType,g,h),j=at(g)/10,k=g>0&&h>0?h/g:null,l=Math.max(1.2*at(g),4);return(0,b.jsxs)("group",{ref:f,onClick:b=>{b.stopPropagation(),c&&c(a.mmsi)},children:[(0,b.jsx)(as,{code:i,scaleFactor:j,beamRatio:k>=.08&&k<=.6?k:null}),(0,b.jsx)("mesh",{position:[0,l/4,0],material:au,userData:{fixed:!0},children:(0,b.jsx)("boxGeometry",{args:[l,l/2,l]})}),null!==d&&a.name&&(0,b.jsx)(e.f,{position:[0,.9*at(g),0],center:!0,zIndexRange:[12,6],style:{pointerEvents:"none"},children:(0,b.jsx)(av,{name:a.name,sog:a.sog,rank:d})})]})};var ax=a.i(78869),ay=a.i(36524),az=a.i(79593);let aA=(a,{lat:b,lon:c},d,e,f=e)=>{let{east:g,north:h,up:i}=D(b,c),j=C(b,c,x),k=Math.sin(d),l=Math.cos(d);return a.set((g[0]*l-h[0]*k)*e,(g[0]*k+h[0]*l)*f,i[0]*e,j[0],(g[1]*l-h[1]*k)*e,(g[1]*k+h[1]*l)*f,i[1]*e,j[1],(g[2]*l-h[2]*k)*e,(g[2]*k+h[2]*l)*f,i[2]*e,j[2],0,0,0,1)},aB=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],aC=a=>{let b=Math.hypot(...a)||1;return a.map(a=>a/b)},aD=(a,b,c,d,e)=>a.set(b[0],c[0],d[0],e[0],b[1],c[1],d[1],e[1],b[2],c[2],d[2],e[2],0,0,0,1),aE=(a,{lat:b,lon:c},d,e,{right:f,top:g,back:h})=>{let{east:i,north:j}=D(b,c),k=i.map((a,b)=>a*Math.sin(d)+j[b]*Math.cos(d)),l=Math.atan2(aB(k,f),aB(k,g)),m=f.map((a,b)=>(a*Math.sin(l)+g[b]*Math.cos(l))*e);return aD(a,f.map((a,b)=>(a*Math.cos(l)-g[b]*Math.sin(l))*e),m,h.map(a=>a*e),C(b,c))},aF=({sog:a,course:b})=>a>.25&&Number.isFinite(b),aG={giveWay:{color:"vesselDanger",size:32,tap:34,rank:5},yields:{color:"vesselYields",size:32,tap:34,rank:4},selected:{color:"route",size:30,tap:30,rank:3},close:{color:"vesselClose",size:26,tap:30,rank:2},underWay:{color:"vessel",size:26,tap:30,rank:1},still:{color:"vessel",size:10,tap:20,rank:0}},aH=(a,b,c)=>aG["giveWay"===b||"yields"===b?b:c?"selected":!aF(a)?"still":"close"===b?"close":"underWay"],aI=[[8e3,6],[25e3,12],[7e4,30],[1/0,60]],aJ=new g.nd,aK=new g.cE,aL=new g.Es,aM=(a,b,c,d)=>{let e=new g.p$({transparent:!0,depthTest:!1,depthWrite:!1,fog:!1,precision:"highp",side:g.Vs}),f=new g.YJ(a,e,b);return f.instanceMatrix.setUsage(g.DT),f.instanceColor=new g.VZ(new Float32Array(3*b).fill(1),3),f.count=0,f.matrixAutoUpdate=!1,f.matrixWorldAutoUpdate=!1,f.frustumCulled=!1,f.renderOrder=c,d.add(f),f},aN=(a,b,c)=>F(a,b.east*c,b.north*c),aO=({root:a,arrow:d,order:f,frameRef:h,pickRef:i,selection:j})=>{let{scene:k,id:l}=(0,s.f)(),{states:m}=(0,O.w)(),n=(0,Q.useReplay)().active,{targetsRef:o,motionRef:p}=(0,R.S)(),{statuses:q}=(0,P.f)(),r=(0,ax.L)(),t=(0,ay.f)("vesselNames"),u=(0,ay.f)("timesAhead"),v=m.ais&&!n,w=j?.kind==="ais"?j.mmsi:null,x=(0,c.useMemo)(()=>{let b,c,e,h,i;return b=new g.CQ(1,1),c=new g.x5(.5,20),h=Object.values(e={lines:aM(b,320,f,a),rings:aM(new g.qZ(.36,.5,32),24,f,a),dots:aM(c,400,f+.1,a),arrows:aM(d,400,f+.2,a)}),i=[0,0,0],{...e,add:(a,b)=>{if(!(a.count>=a.instanceMatrix.count)){for(let a=0;a<3;a++)aJ.elements[12+a]-=i[a];a.setMatrixAt(a.count,aJ),a.setColorAt(a.count,aL.set(b)),a.count+=1}},start:a=>{i=a,h.forEach(a=>{a.count=0})},end:()=>h.forEach(a=>{a.instanceMatrix.needsUpdate=!0,a.instanceColor.needsUpdate=!0}),place:(a,b)=>{aJ.makeTranslation(...i).premultiply(a),h.forEach(a=>{a.matrixWorld.copy(aJ),a.material.opacity=b,a.visible=b>0&&a.count>0})},dispose:()=>h.forEach(b=>{a.remove(b),b.geometry!==d&&b.geometry.dispose(),b.material.dispose(),b.dispose()})}},[a,d,f]);(0,c.useEffect)(()=>()=>x.dispose(),[x]);let[y,z]=(0,c.useState)([]),A=(0,c.useRef)({}),B=(0,c.useRef)([]),D=(0,c.useRef)({at:0});return((0,c.useEffect)(()=>{D.current={at:0}},[x,q,w,v,k,t,u]),(0,c.useEffect)(()=>{let a="night"===l?"#1a0503":"#0d1620",b=a=>"vessel"===a.color&&"night"!==l?"#e3e8ec":k[a.color];return h.current=c=>{let d=D.current,e=performance.now();for(let f in(e-d.at>250||Math.abs(c.range/d.range-1)>.01||E(c.focus,d.focus)>.02*c.range)&&(Object.assign(d,{at:e,range:c.range,focus:c.focus}),(({boat:c,range:d,metresPerPx:e,over:f,pose:g})=>{let h,i=(h=d,aI.find(([a])=>h<=a)[1]),j=p.current,l={east:j.vx,north:j.vy},m=(a,b,c,d)=>{var f,h,i,j,k;let l,m,n,o,p,q,r;f=aJ,h=a,i=b,j=c*e(G(a,b,.5)),k=g.position,l=C(h.lat,h.lon),n=(m=C(i.lat,i.lon)).map((a,b)=>a-l[b]),o=l.map((a,b)=>(a+m[b])/2),p=aC(k.map((a,b)=>a-o[b])),aD(f,aC((q=n,r=p,[q[1]*r[2]-q[2]*r[1],q[2]*r[0]-q[0]*r[2],q[0]*r[1]-q[1]*r[0]])).map(a=>a*j),n,p,o),x.add(x.lines,d)},n=(a,b,c)=>{aA(aJ,a,0,b*e(a)),x.add(x.rings,c)},r=(a,b,c,d,f)=>{aE(aJ,b,c,d*e(b),g),x.add(a,f)},s=(b,c,d,e)=>{m(b,c,d+2,a),m(b,c,d,e)};x.start(C(c.lat,c.lon));let y=[];if(v){for(let a in o.current){let b=o.current[a];if(y.length>=200||!Number.isFinite(b.latitude)||(0,az.isDistressBeacon)(b))continue;let c={lat:b.latitude,lon:b.longitude};if(!f(c))continue;let d=q[a];y.push({mmsi:a,target:b,position:c,status:d,look:aH(b,d,a===w)})}y.sort((a,b)=>a.look.rank-b.look.rank)}let A=Math.hypot(l.east,l.north)>.25;for(let{position:b,look:d}of(v&&A&&s(c,aN(c,l,60*i),2.5,k.route),y))d.size<20&&r(x.dots,b,0,d.size+6,a);for(let{mmsi:d,target:e,position:f,status:g,look:h}of y){let j=b(h),o=aF(e),p=("giveWay"===g||"yields"===g)&&e.tcpaSeconds>0,q=o?{east:e.sog*Math.sin(e.course),north:e.sog*Math.cos(e.course)}:{east:0,north:0};if(o&&s(f,aN(f,q,p?Math.max(60*i,e.tcpaSeconds):60*i),p?4:2.5,j),p){let a=aN(f,q,e.tcpaSeconds),b=aN(c,l,e.tcpaSeconds);s(c,b,4,j),m(a,b,2,j),n(a,34,j),n(b,34,j)}d===w&&n(f,60,k.route);let t=e.heading??e.course,u=h.size<20||!Number.isFinite(t)?x.dots:x.arrows,v=u===x.dots?Math.min(h.size,16):h.size;h.size>=20&&r(u,f,t??0,v+6,a),r(u,f,t??0,v,j)}x.end(),B.current=y;let E=y.filter(({look:a,target:b,mmsi:c})=>a.rank>=3||t&&(aF(b)||c===w)).sort((a,b)=>(b.look.rank>=3)-(a.look.rank>=3)||a.target.distanceMeters-b.target.distanceMeters).slice(0,10).map(({mmsi:a,target:b,look:c})=>({key:a,name:b.name,sog:b.sog,color:c.rank>=4?k[c.color]:null}));v&&A&&u&&E.push({key:"ahead",name:`${i} min`,color:null}),z(a=>JSON.stringify(a)===JSON.stringify(E)?a:E),D.current.ahead=aN(c,l,60*i)})(c)),x.place(c.worldFromEcef,c.opacity),A.current){let a=A.current[f],b=o.current[f],e="ahead"===f?d.ahead:b&&{lat:b.latitude,lon:b.longitude};a&&e&&a.position.set(...C(e.lat,e.lon)).applyMatrix4(c.worldFromEcef)}},i.current=(a,b,{projection:c,width:d,height:e})=>((a,b,c)=>{let d=null,e=1/0;for(let f of a){let a=Math.hypot(f.x-b,f.y-c),g=a/f.look.tap-.05*f.look.rank;a<=f.look.tap&&g<e&&(d=f,e=g)}return d})(B.current.map(a=>(aK.set(...C(a.position.lat,a.position.lon)).applyMatrix4(c),{mmsi:a.mmsi,look:a.look,x:(aK.x+1)/2*d,y:(1-aK.y)/2*e})),a,b)?.mmsi??null,()=>{h.current=null,i.current=null}},[x,k,l,v,w,q,t,u,o,p,h,i]),r)?y.map(({key:a,name:c,sog:d,color:f},g)=>(0,b.jsx)("group",{ref:b=>{b?A.current[a]=b:delete A.current[a]},children:(0,b.jsx)(e.f,{center:!0,wrapperClass:"globe-label",zIndexRange:[12,6],style:{pointerEvents:"none"},children:(0,b.jsx)("div",{style:{marginTop:"ahead"===a?0:-52},children:(0,b.jsx)(av,{name:c,sog:d,rank:"ahead"===a?90:g,color:f})})})},a)):null};var aP=a.i(44729),aQ=a.i(3666),aR=a.i(3950),aS=a.i(34186);let aT=({lat:a,lon:b})=>({south:Math.max(-84,Math.min(68,Math.round(a)-8)),west:Math.round(b)-12.5,spanLat:16,spanLon:25}),aU={url:null,at:0,field:null},aV=(a,b,c,d,e)=>b+.5*e*(c-a+e*(2*a-5*b+4*c-d+e*(3*(b-c)+d-a))),aW=(a,b,c,d)=>{let e=((d-a.west)%360+360)%360/2.5,f=(c-a.south)/2;if(e>10||f<0||f>8)return null;let g=Math.min(9,Math.floor(e)),h=Math.min(7,Math.floor(f)),i=(a,c)=>b[11*Math.min(8,Math.max(0,c))+Math.min(10,Math.max(0,a))],j=a=>aV(i(g-1,a),i(g,a),i(g+1,a),i(g+2,a),e-g);return aV(j(h-1),j(h),j(h+1),j(h+2),f-h)},aX={precision:"highp",transparent:!0,depthTest:!1,depthWrite:!1,fog:!1,side:g.Vs},aY=`
    uniform vec3 uOrigin;       // of the mesh, Earth-centred, metres
    uniform vec3 uCamera;       // Earth-centred, metres
    float facing(vec3 p) {
        vec3 n = normalize(uOrigin + p);
        return smoothstep(0.0, 0.12, dot(n, normalize(uCamera - uOrigin - p)));
    }
`,aZ=`
    ${aY}
    varying vec2 vUv; varying float vFacing;
    void main() { vUv = uv; vFacing = facing(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,a$=`
    uniform sampler2D uField;   // wind speed (m/s), rain (mm/h)
    uniform sampler2D uMap;
    uniform sampler2D uNoise;
    uniform float uWind; uniform float uRain; uniform float uOpacity; uniform float uTime; uniform float uNight;
    varying vec2 vUv; varying float vFacing;
    void main() {
        vec2 f = texture2D(uField, vUv).rg;
        vec2 e = smoothstep(vec2(0.0), vec2(0.12), vUv) * smoothstep(vec2(0.0), vec2(0.12), 1.0 - vUv);
        float edge = e.x * e.y * vFacing;
        vec3 c = texture2D(uMap, vec2(clamp(f.r / 25.0, 0.0, 1.0), 0.5)).rgb;
        float a = uWind * mix(0.2, 0.46, smoothstep(2.0, 14.0, f.r));
        // Rain in cells rather than in squares of the forecast grid
        float n = texture2D(uNoise, vUv * 5.0 + vec2(uTime * 0.002, 0.0)).r * 0.6 + texture2D(uNoise, vUv * 17.0 - vec2(0.0, uTime * 0.004)).r * 0.4;
        float mm = f.g * mix(0.6, 1.5, smoothstep(0.2, 0.75, n));
        float wet = smoothstep(0.08, 0.9, mm);
        vec3 rain = mix(vec3(0.45, 0.78, 1.0), vec3(0.10, 0.38, 0.95), smoothstep(0.3, 2.5, mm));
        rain = mix(rain, vec3(0.62, 0.20, 0.85), smoothstep(2.5, 8.0, mm));
        float ar = uRain * wet * mix(0.4, 0.85, smoothstep(0.3, 4.0, mm));
        c = mix(c, rain, ar / max(a + ar - a * ar, 1e-3));
        a = a + ar - a * ar;
        c = mix(c, vec3(dot(c, vec3(0.5, 0.4, 0.1)), 0.05, 0.03), uNight);
        gl_FragColor = vec4(c, a * edge * uOpacity);
        #include <colorspace_fragment>
    }`,a_=`
    ${aY}
    attribute vec3 aAlong; attribute float aSide; attribute float aT; attribute float aPhase; attribute float aSpeed;
    uniform vec2 uPixel; uniform float uWidth;
    varying float vT; varying float vPhase; varying float vSpeed; varying float vFacing; varying float vSide;
    void main() {
        vec4 a = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec4 b = projectionMatrix * modelViewMatrix * vec4(position + aAlong, 1.0);
        vec2 d = (b.xy / b.w - a.xy / a.w) / uPixel;
        d = length(d) > 1e-6 ? normalize(d) : vec2(1.0, 0.0);
        a.xy += vec2(-d.y, d.x) * uPixel * aSide * uWidth * a.w;
        gl_Position = a;
        vT = aT; vPhase = aPhase; vSpeed = aSpeed; vSide = aSide; vFacing = facing(position);
    }`,a0=`
    uniform vec3 uColor; uniform float uOpacity; uniform float uTime; uniform float uPulse;
    varying float vT; varying float vPhase; varying float vSpeed; varying float vFacing; varying float vSide;
    void main() {
        // A gust runs along each thread, faster in stronger wind
        float x = fract(vT - uTime * (0.12 + vSpeed * 0.035) + vPhase);
        float run = smoothstep(0.25, 0.92, x) * (1.0 - smoothstep(0.95, 1.0, x));
        float ends = smoothstep(0.0, 0.2, vT) * (1.0 - smoothstep(0.8, 1.0, vT));
        float a = mix(1.0, (0.22 + 0.78 * run) * ends * smoothstep(0.5, 4.0, vSpeed), uPulse);
        a *= (1.0 - smoothstep(0.55, 1.0, abs(vSide))) * vFacing * uOpacity;
        gl_FragColor = vec4(uColor, a);
        #include <colorspace_fragment>
    }`,a1=(a,b,c)=>{let d=b.reduce((a,b)=>a+b.length,0),e={position:new Float32Array(6*d),aAlong:new Float32Array(6*d),aSide:new Float32Array(2*d),aT:new Float32Array(2*d),aPhase:new Float32Array(2*d),aSpeed:new Float32Array(2*d)},f=[],h=0;b.forEach((a,b)=>{let d=a.map(a=>C(a.lat,a.lon)),g=.618034*b%1;a.forEach((b,i)=>{let j=d[Math.max(0,i-1)],k=d[Math.min(a.length-1,i+1)],l=Math.hypot(k[0]-j[0],k[1]-j[1],k[2]-j[2])||1,m=Math.max(l,50)/l;for(let f=0;f<2;f++,h++){for(let a=0;a<3;a++)e.position[3*h+a]=d[i][a]-c[a],e.aAlong[3*h+a]=(k[a]-j[a])*m;e.aSide[h]=f?1:-1,e.aT[h]=i/Math.max(1,a.length-1),e.aPhase[h]=g,e.aSpeed[h]=b.speed??0}i&&f.push(h-4,h-3,h-2,h-2,h-3,h-1)})}),Object.entries(e).forEach(([b,c])=>a.setAttribute(b,new g.f5(c,c.length===6*d?3:1))),a.setIndex(f)};class a2{constructor({root:a,order:b,night:c,pi:d}){this.pi=d,this.field=null,this.built=null,this.shown={wind:0,rain:0,voyages:0};let e={uOrigin:{value:new g.cE},uCamera:{value:new g.cE},uOpacity:{value:0},uTime:{value:0}},f=a=>({...Object.fromEntries(Object.entries(e).map(([a,b])=>[a,{value:b.value.clone?.()??b.value}])),...a}),h=new Uint8Array(256);for(let a=0;a<64;a++)h.set([...(0,aQ.u)(a/63*25).map(Math.round),255],4*a);this.map=new g.U7(h,64,1),this.map.colorSpace=g.nj,this.map.magFilter=this.map.minFilter=g.VV,this.map.needsUpdate=!0;this.texture=new g.U7(new Uint16Array(11956),61,49,g.W1,g.HN),this.texture.magFilter=this.texture.minFilter=g.VV,this.wash=new g.kE(new g.ld,new g.Zg({uniforms:f({uField:{value:this.texture},uMap:{value:this.map},uNoise:{value:(0,aP.N)()},uWind:{value:0},uRain:{value:0},uNight:{value:+!!c}}),vertexShader:aZ,fragmentShader:a$,...aX}));let i=(a,b,c)=>new g.kE(new g.ld,new g.Zg({uniforms:f({uColor:{value:new g.Es(a)},uPixel:{value:new g.wq},uWidth:{value:b},uPulse:{value:c}}),vertexShader:a_,fragmentShader:a0,...aX}));this.threads=i(c?"#ffb09c":"#ffffff",2.2,1),this.voyages=i(c?"#ff8a5c":"#ffb43c",2.6,0),this.parts=[this.wash,this.threads,this.voyages],this.parts.forEach((c,d)=>{c.matrixAutoUpdate=!1,c.matrixWorldAutoUpdate=!1,c.frustumCulled=!1,c.visible=!1,c.renderOrder=b+.1*d,a.add(c)})}setForecast(a,b){if(this.field=a,this.hour=Math.min(b,(a?.hours??1)-1),this.built=null,!a)return;let{width:c,height:d,data:e}=this.texture.image,f=g.km.toHalfFloat,h=(b,c,d)=>aW(a,b[this.hour],c,d)??0;for(let b=0;b<d;b++)for(let d=0;d<c;d++){let g=a.south+b/6*2,i=a.west+2.5*Math.min(d/6,10-1e-6),j=(b*c+d)*4;e[j]=f(Math.hypot(h(a.u,g,i),h(a.v,g,i))),e[j+1]=f(Math.max(0,h(a.rain,g,i)))}this.texture.needsUpdate=!0;let i=`${a.south},${a.west}`;if(this.washKey===i)return;this.washKey=i;let j=C(a.south+a.spanLat/2,a.west+a.spanLon/2),k=[],l=[],m=[];for(let b=0;b<=36;b++)for(let c=0;c<=48;c++){let d=C(a.south+b/36*a.spanLat,a.west+c/48*a.spanLon);if(k.push(d[0]-j[0],d[1]-j[1],d[2]-j[2]),l.push(c/48,b/36),c&&b){let a=49*b+c;m.push(a-48-2,a-48-1,a,a-48-2,a,a-1)}}let n=this.wash.geometry;n.setAttribute("position",new g.ki(k,3)),n.setAttribute("uv",new g.ki(l,2)),n.setIndex(m),this.wash.userData.origin=j}setVoyages(a){let b=a.filter(a=>a.length>1);if(this.voyages.userData.origin=null,!b.length)return;let c=C(b[0][0].lat,b[0][0].lon);a1(this.voyages.geometry,b,c),this.voyages.userData.origin=c}buildThreads(a,b){let{field:c}=this,d=Math.min(1.15*b,.5*c.spanLat*111e3),[e,f]=this.pi?[12,8]:[18,12],g=[];for(let b=0;b<f;b++)for(let h=0;h<e;h++){let i=Math.abs(43758.5453*Math.sin(127.1*h+311.7*b))%1,j=Math.abs(43758.5453*Math.sin(269.5*h+183.3*b))%1,k=F(a,((h+i)/e*2-1)*d*1.5,((b+j)/f*2-1)*d),l=[];for(let a=0;a<16;a++){let a=aW(c,c.u[this.hour],k.lat,k.lon),b=aW(c,c.v[this.hour],k.lat,k.lon);if(null===a||null===b)break;let e=Math.hypot(a,b);l.push({...k,speed:e});let f=.022*d*(.4+Math.min(1,e/12))/Math.max(e,.1);k=F(k,a*f,b*f)}l.length>3&&g.push(l)}let h=C(a.lat,a.lon);this.threads.userData.origin=g.length?h:null,g.length&&a1(this.threads.geometry,g,h),this.built={focus:{...a},range:b,at:performance.now()}}update({worldFromEcef:a,camera:b,focus:c,range:d,opacity:e,layers:f,width:g,height:h,time:i,delta:j}){let k=this.shown;for(let a in k){let b=+!!f[a];k[a]+=Math.max(-(3*j),Math.min(3*j,b-k[a]))}let{built:l}=this;this.field&&k.wind>0&&(!l||performance.now()-l.at>250&&(Math.abs(Math.log(d/l.range))>.35||E(c,l.focus)>.3*l.range))&&(this.buildThreads(c,d),this.fresh=0),this.fresh=Math.min(1,(this.fresh??0)+3*j);let m=[this.field?Math.max(k.wind,k.rain):0,this.field?k.wind*this.fresh*.75*(1-A(d,25e5,6e6)):0,k.voyages];return this.parts.forEach((c,d)=>{let{origin:f}=c.userData;if(c.visible=!!f&&m[d]*e>.01,!c.visible)return;c.matrixWorld.copy(a).multiply(a3.makeTranslation(...f));let j=c.material.uniforms;j.uOrigin.value.set(...f),j.uCamera.value.set(...b),j.uOpacity.value=e*(d?m[d]:1),j.uTime.value=i,d&&j.uPixel.value.set(2/g,2/h)}),this.wash.material.uniforms.uWind.value=k.wind,this.wash.material.uniforms.uRain.value=k.rain,this.threads.visible||k.wind%1>0||k.rain%1>0||k.voyages%1>0}dispose(){this.map.dispose(),this.texture.dispose(),this.parts.forEach(a=>{a.geometry.dispose(),a.material.dispose()})}}let a3=new g.nd;var a4=a.i(88608),a5=a.i(92205),a6=a.i(19408);let a7=Math.hypot(5,20),a8=Math.atan2(20,5),a9=["navigation.position","navigation.course.nextPoint","navigation.courseGreatCircle.nextPoint.position","environment.wind.speedTrue","environment.wind.directionTrue"],ba=new g.nd,bb=new g.nd,bc=new g.nd,bd=new g.cE,be=new g.as,bf=(a,b)=>({transparent:!0,depthTest:!1,depthWrite:!1,fog:!1,precision:"highp",...b,userData:{order:a}}),bg=`
    uniform vec3 uSky; uniform vec3 uSpaceColor; uniform float uOpacity; uniform float uSpace;
    varying vec2 vP;
    void main() {
        vec3 c = mix(uSky, uSpaceColor * (1.0 - 0.35 * length(vP) * 0.7), uSpace);
        gl_FragColor = vec4(c, uOpacity);
        #include <colorspace_fragment>
    }`,bh=`
    attribute float aSize; varying float vA;
    void main() {
        vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0);
        gl_Position = vec4(p.xy, p.w, p.w);
        gl_PointSize = aSize; vA = aSize;
    }`,bi=`
    uniform float uOpacity; uniform vec3 uColor; varying float vA;
    void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(uColor, smoothstep(1.0, 0.2, r) * uOpacity * clamp(vA * 0.28, 0.2, 1.0));
        #include <colorspace_fragment>
    }`,bj=`
    uniform vec3 uHaze; uniform float uOpacity; uniform vec3 uCenterV; uniform float uR; uniform vec3 uSunV;
    varying vec3 vMV;
    void main() {
        vec3 d = normalize(vMV);
        vec3 closest = d * dot(uCenterV, d);
        vec3 out_ = closest - uCenterV;
        float h = length(out_) / uR - 1.0;
        float day = smoothstep(-0.35, 0.35, dot(normalize(out_), uSunV));
        float glow = exp(-max(h, 0.0) * 34.0) * mix(0.18, 0.95, day);
        gl_FragColor = vec4(uHaze, glow * uOpacity * smoothstep(0.15, 0.08, h));
        #include <colorspace_fragment>
    }`,bk=({localRef:a,y:d=-3.2,far:e=6e3,selection:f=null,onSelect:h})=>{let{scene:j,id:n}=(0,s.f)(),{heading:o}=(0,l.U)(),p=(0,k.K)(a9),H=(0,c.useRef)(null),I=(0,c.useRef)(null),L=(0,c.useRef)(new g.nd),M=(0,r.f)(),{gl:O,camera:P,invalidate:Q}=M,[R]=(0,c.useState)(t.u),S=p["navigation.position"],T=p["navigation.course.nextPoint"]?.position??p["navigation.courseGreatCircle.nextPoint.position"],U=i.f,V=(0,c.useRef)({});(0,c.useEffect)(()=>{V.current={boat:Number.isFinite(S?.latitude)&&Number.isFinite(S?.longitude)?{lat:S.latitude,lon:S.longitude}:V.current.boat,next:Number.isFinite(T?.latitude)?{lat:T.latitude,lon:T.longitude}:null,heading:o,tws:p["environment.wind.speedTrue"],twd:p["environment.wind.directionTrue"]}},[S,T,o,p]);let W=(0,c.useMemo)(()=>(({dark:a,scene:b,themeId:c,pi:d,phone:e,invalidate:f})=>{let h,i=new g.C9;i.visible=!1;let j="night"===c,k=new g.Es(j?"#7a2015":"#7db8f0"),l={uSpace:{value:0},uRed:{value:+!!j},uSun:{value:new g.cE(1,0,0)},uHaze:{value:k}},m=new g.kE(new g.CQ(2,2),new g.Zg({uniforms:{uSky:{value:new g.Es(b.skyHorizon)},uSpaceColor:{value:new g.Es(j?"#0a0302":"#05080e")},uOpacity:{value:0},uSpace:l.uSpace},vertexShader:"varying vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, 1.0, 1.0); }",fragmentShader:bg,...bf()})),n=new g.sy((a=>{let b=7,c=()=>(b=16807*b%0x7fffffff)/0x7fffffff,d=new Float32Array(3*a),e=new Float32Array(a);for(let b=0;b<a;b++){let a=2*c()-1,f=c()*Math.PI*2,g=Math.sqrt(1-a*a);d.set([g*Math.cos(f),g*Math.sin(f),a],3*b),e[b]=1.2+2.6*c()**6}let f=new g.ld;return f.setAttribute("position",new g.f5(d,3)),f.setAttribute("aSize",new g.f5(e,1)),f})(d?500:1400),new g.Zg({uniforms:{uOpacity:{value:0},uColor:{value:new g.Es(j?"#ff7a63":"#dfe9f5")}},vertexShader:bh,fragmentShader:bi,...bf()})),o=new g.kE(new g.Gu(1.16*x,48,32),new g.Zg({uniforms:{uHaze:{value:k},uOpacity:{value:0},uCenterV:{value:new g.cE},uR:{value:1},uSunV:{value:new g.cE}},vertexShader:"varying vec3 vMV; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vMV = mv.xyz; gl_Position = projectionMatrix * mv; }",fragmentShader:bj,...bf(void 0,{side:g.tw,blending:g.tq})})),p=(a,b,c,h,j)=>{let k=new N({load:a,...b,renderOrder:c,onLoad:f,detail:d?2:e?1.7:1.3,keep:d||e?90:220,parallel:d?4:8,uniforms:{...l,uOpacity:h,uGain:{value:j}}}),m=new g.kE(new g.CQ(1e-6,1e-6),new g.p$(bf()));return m.material.colorWrite=!1,m.renderOrder=c-.5,m.frustumCulled=!1,m.onBeforeRender=a=>{a.state.buffers.depth.setMask(!0),a.clearDepth()},i.add(m,k.root),k.reset=m,k},q={value:0},r={value:0},s=p(a6.A,{minZoom:a6.$,maxZoom:a6.Y},43,q,1.5),t=p((0,a6.L)(a,2*!!e),{minZoom:a6.z,maxZoom:a6.N},45,r,a?1.1:1),u=((h=new g.Ow).moveTo(0,.62),h.lineTo(.42,-.5),h.lineTo(0,-.26),h.lineTo(-.42,-.5),h.closePath(),new g.pY(h)),v=(a,b=1)=>new g.p$({color:a,opacity:b,side:g.Vs,...bf()}),w=new g.kE(new g.x5(1,40),v(b.route,.25)),y=new g.kE(new g.qZ(.93,1,48),v(b.route)),z=new g.kE(u,v("#ffffff")),A=new g.kE(new g.qZ(.55,.95,32),v(b.target)),B=new g.kE(new g.ld,v(b.route,.9)),C=(a,b)=>{a.matrixAutoUpdate=!1,a.matrixWorldAutoUpdate=!1,a.frustumCulled=!1,a.renderOrder=b,i.add(a)};C(m,40),C(n,41),C(o,42),C(B,47),C(A,48),C(w,49),C(y,49),C(z,50);let D=new a2({root:i,order:46,night:j,pi:d});return{root:i,shared:l,sky:m,stars:n,air:o,satellite:s,chart:t,satelliteOpacity:q,chartOpacity:r,halo:w,ring:y,own:z,goal:A,arrow:u,route:B,weather:D,dispose:()=>{D.dispose(),s.dispose(),t.dispose(),i.traverse(a=>{a.geometry?.dispose(),a.material?.dispose()})}}})({dark:"day"!==n,scene:j,themeId:n,pi:"pi"===(0,u.Z)().id,phone:R,invalidate:Q}),[n,j,R,Q]);(0,c.useEffect)(()=>()=>W.dispose(),[W]),(0,c.useEffect)(()=>{let a=setTimeout(()=>W.satellite.preload(),5e3);return()=>clearTimeout(a)},[W]);let X=(0,ax.L)(),Y=(0,ax.Y)(),Z=(0,c.useSyncExternalStore)(a4.D,a4.G,()=>0),[$,_]=(0,c.useState)(null),[aa,ab]=(0,c.useState)(null),ac=X&&(Y.wind||Y.rain);(0,c.useEffect)(()=>{if(!ac||!V.current.boat)return;let a=!1,b=null,c=()=>(async a=>{var b;let c,d,e,f=aT(a),g=(a=>{let b=[],c=[];for(let d=0;d<9;d++)for(let e=0;e<11;e++)b.push((a.south+2*d).toFixed(1)),c.push((((a.west+2.5*e+180)%360+360)%360-180).toFixed(1));return`https://api.open-meteo.com/v1/forecast?latitude=${b.join(",")}&longitude=${c.join(",")}&hourly=wind_speed_10m,wind_direction_10m,precipitation&wind_speed_unit=ms&forecast_hours=48&timezone=GMT`})(f);if(aU.url===g&&Date.now()-aU.at<36e5)return(0,aS.f)(aU.field);let h=await (0,aR.t)(g,{kind:"forecast"});if(!h.ok)throw Error(`Open-Meteo ${h.status}`);let i=(b=await h.json(),c=b[0]?.hourly?.time?.length??0,d=a=>Array.from({length:c},(c,d)=>Float32Array.from(b,b=>a(b.hourly,d))),e=(a,b)=>(a.wind_direction_10m[b]??0)*Math.PI/180,{...f,hours:c,start:Date.parse(`${b[0]?.hourly?.time?.[0]}Z`),u:d((a,b)=>-(a.wind_speed_10m[b]??0)*Math.sin(e(a,b))),v:d((a,b)=>-(a.wind_speed_10m[b]??0)*Math.cos(e(a,b))),rain:d((a,b)=>a.precipitation[b]??0)});if(!i.hours)throw Error("Open-Meteo: empty forecast");let j=(0,aS.f)(i);return aU={url:g,at:Date.now(),field:j},j})(V.current.boat).then(b=>{a||(_(b),(0,m.u)(!0))}).catch(()=>{if(a)return;(0,m.u)(!1);let{boat:d,tws:e,twd:f}=V.current;_(a=>{let b;return a&&!a.own?a:Number.isFinite(e)&&Number.isFinite(f)?(b=a=>[new Float32Array(99).fill(a)],{...aT(d),hours:1,own:!0,u:b(-e*Math.sin(f)),v:b(-e*Math.cos(f)),rain:b(0)}):null}),clearTimeout(b),b=setTimeout(c,18e4)});c();let d=setInterval(c,6e5);return()=>{a=!0,clearInterval(d),clearTimeout(b)}},[ac]),(0,c.useEffect)(()=>{if(!X||!Y.voyages)return;let a=!1;return(async()=>{let b=[];for(let c of(await (0,a5.i)()).voyages){if(a)return;c.distanceM<300||b.push(await (0,a5.E)(c,400))}a||ab(b)})().catch(()=>{}),()=>{a=!0}},[X,Y.voyages]),(0,c.useEffect)(()=>{W.weather.setForecast($,Z),Q()},[W,$,Z,Q]),(0,c.useEffect)(()=>{W.weather.setVoyages(aa??[]),Q()},[W,aa,Q]),(0,c.useEffect)(()=>{if(!X||!$||$.own||!V.current.boat||(0,a4.f)().wind)return;let a=((a,{lat:b,lon:c})=>a.u.map((d,e)=>Math.hypot(aW(a,d,b,c)??0,aW(a,a.v[e],b,c)??0)))($,V.current.boat),b={start:$.start,values:a,top:Math.max(...a)};return(0,a4.T)("wind",b),()=>{(0,a4.f)().wind===b&&(0,a4.T)("wind",null)}},[X,$]);let ad=(0,c.useRef)({active:!1,focus:null,range:0,goal:0,tilt:0,azimuth:0,spin:null,flight:null,routeKey:"",sunAt:0});(0,c.useEffect)(()=>{let a=O.domElement,b=new Map,c=0,d=0,e=null,f=ad.current,g=g=>{f.active&&(b.set(g.pointerId,{x:g.clientX,y:g.clientY}),e=1===b.size?{x:g.clientX,y:g.clientY,at:performance.now()}:null,a.setPointerCapture?.(g.pointerId),f.spin=null,f.flight=null,f.goal=f.range,d=performance.now(),c=0)},i=e=>{let g=b.get(e.pointerId);if(!f.active||!g)return;let h=(e.clientX-g.x)/Math.max(1,b.size),i=(e.clientY-g.y)/Math.max(1,b.size);g.x=e.clientX,g.y=e.clientY;let{azimuth:j}=J(f.range,f.tilt,f.azimuth),k=2*f.range*Math.tan(P.fov*Math.PI/360)/a.clientHeight,l=-h*k,m=i*k,n=l*Math.cos(j)+m*Math.sin(j),o=-l*Math.sin(j)+m*Math.cos(j);f.focus=F(f.focus,n,o);let p=performance.now(),q=Math.max(.008,(p-d)/1e3);if(d=p,f.spin=1===b.size?{east:n/q,north:o/q,at:p}:null,2===b.size){let[a,d]=[...b.values()],e=Math.hypot(a.x-d.x,a.y-d.y);c&&(f.goal=z(f.goal*c/Math.max(e,1),2632,22e6)),c=e}Q()},j=d=>{if(b.delete(d.pointerId)&&e&&"pointerup"===d.type&&f.active&&performance.now()-e.at<700&&8>Math.hypot(d.clientX-e.x,d.clientY-e.y)){let{left:b,top:c,width:e,height:f}=a.getBoundingClientRect(),g=I.current?.(d.clientX-b,d.clientY-c,{projection:L.current,width:e,height:f});g&&h?.(a=>a?.kind==="ais"&&a.mmsi===g?null:{kind:"ais",mmsi:g})}e=null,c=0,f.spin&&performance.now()-f.spin.at>80&&(f.spin=null)},k=a=>{if(!f.active)return;a.preventDefault(),f.flight=null;let b=1===a.deltaMode?33*a.deltaY:a.deltaY;f.goal=z(f.goal*Math.exp(.0018*z(b,-300,300)),2632,22e6),Q()};return a.addEventListener("pointerdown",g),a.addEventListener("pointermove",i),a.addEventListener("pointerup",j),a.addEventListener("pointercancel",j),a.addEventListener("wheel",k,{passive:!1}),()=>{a.removeEventListener("pointerdown",g),a.removeEventListener("pointermove",i),a.removeEventListener("pointerup",j),a.removeEventListener("pointercancel",j),a.removeEventListener("wheel",k)}},[O,P,Q,h]);let ae=(0,c.useRef)(null);(0,c.useEffect)(()=>{ae.current=a=>{let b=ad.current,{boat:c}=V.current;if(!c||b.active)return!1;let d=a?.target??bd.set(0,0,0),e=P.position.clone().sub(d),f=Math.max(e.length()/U,1),g=V.current.heading,h=a=>({e:a.x*Math.cos(g)-a.z*Math.sin(g),n:-(a.x*Math.sin(g)+a.z*Math.cos(g))}),i=h(e),j=h(d);return b.active=!0,b.focus=F(c,j.e/U,j.n/U),b.range=f,b.goal=f,b.tilt=Math.acos(z(e.y/e.length(),-1,1)),b.azimuth=Math.atan2(-i.e,-i.n),b.spin=null,a&&(a.enabled=!1),!0}},[P,U]),(0,c.useEffect)(()=>(0,m.n)(({type:a,factor:b})=>{let c=ad.current,{boat:d}=V.current;if(!d)return;let e=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,f=(a,b)=>{c.flight={t:0,duration:e?.01:2.6,from:c.range,to:a,start:c.focus,focus:b},c.spin=null};if("globe"===a){if(!c.active&&!ae.current(M.get().controls))return;f(105e5,c.focus)}else"boat"===a&&c.active?(c.azimuth=V.current.heading,c.tilt=a8,f(a7/U,d)):"zoom"===a&&c.active&&(c.flight=null,c.goal=z(c.goal*b,2632,22e6));Q()}),[Q,M,U]),(0,c.useEffect)(()=>()=>(0,m.f)({active:!1,range:0,satellite:!1}),[]);let af=(0,c.useMemo)(()=>new g.nd,[]),ag=(0,c.useMemo)(()=>new g.nd,[]);return(0,q.f)((b,c)=>{let f=ad.current,{boat:h,heading:i}=V.current,{controls:j}=b,k=Math.min(c,.1);if(!h)return;if(f.globe!==W&&Object.assign(f,{globe:W,routeKey:"",sunAt:0}),!f.active){let a=j?.target;if((a?P.position.distanceTo(a):P.position.length())/U<3500||!ae.current?.(j))return}let l=!1;if(f.flight){let a=f.flight;a.t=Math.min(1,a.t+k/a.duration);let b=a.t*a.t*(3-2*a.t);f.range=Math.exp(Math.log(a.from)+(Math.log(a.to)-Math.log(a.from))*b),f.focus=G(a.start,a.focus,z(2*b,0,1)**2*(3-2*z(2*b,0,1))),f.goal=f.range,a.t>=1&&(f.flight=null),l=!0}else{if(f.spin&&performance.now()-f.spin.at>16){f.focus=F(f.focus,f.spin.east*k,f.spin.north*k);let a=Math.exp(-(3.2*k));f.spin.east*=a,f.spin.north*=a,Math.hypot(f.spin.east,f.spin.north)<.002*f.range&&(f.spin=null),l=!0}let a=E(f.focus,h)<Math.max(.6*f.range,3e3);a&&f.goal<.999*f.range&&f.range<4e5&&(f.focus=G(f.focus,h,1-Math.exp(-(5*k)))),a||(f.goal=Math.max(f.goal,1500));let b=f.range;f.range*=Math.exp(Math.log(f.goal/f.range)*(1-Math.exp(-(9*k)))),l=l||Math.abs(b/f.range-1)>1e-4}let n=E(f.focus,h)<Math.max(.6*f.range,3e3),{tilt:o,azimuth:p}=J(f.range,f.tilt,f.azimuth);if(((a,b,c,d,e)=>{let{east:f,north:g,up:h}=D(b.lat,b.lon),i=C(b.lat,b.lon);return bb.set(f[0],f[1],f[2],0,h[0],h[1],h[2],0,-g[0],-g[1],-g[2],0,0,0,0,1),a.makeTranslation(0,e,0).multiply(bc.makeRotationY(c)).multiply(bb).multiply(bc.makeScale(d,d,d)).multiply(bc.makeTranslation(-i[0],-i[1],-i[2]))})(af,h,i,U,d),f.range<3290&&n&&f.goal<=1.001*f.range&&!f.flight){f.active=!1,W.root.visible=!1,a.current&&(a.current.visible=!0);let b=K(h,f.range,o,p);P.position.set(...b.position).applyMatrix4(af),P.position.y-=d,P.far=e,P.updateProjectionMatrix(),j&&(j.enabled=!0,j.target.set(0,0,0),j.update()),(0,m.f)({active:!1,range:0,satellite:!1}),f.range*U<1.5*a7&&(0,m.r)();return}let q=K(f.focus,f.range,o,p);P.position.set(...q.position).applyMatrix4(af),bc.makeBasis(new g.cE(...q.right),new g.cE(...q.top),new g.cE(...q.back)),bc.premultiply(ba.copy(af).setPosition(0,0,0)),P.quaternion.copy(be.setFromRotationMatrix(bc.scale(bd.setScalar(1/U))));let r=Math.hypot(...q.position)-x,s=Math.sqrt(2*x*r+r*r);P.near=Math.max(5,f.range*U*.05),P.far=Math.max(6e3,(1.25*s+f.range)*U),P.updateProjectionMatrix(),P.updateMatrixWorld();let t=A(f.range,3500,9e3),u=A(f.range,25e4,35e5),I=1-A(f.range,7e5,26e5);if(W.root.visible=!0,a.current&&(a.current.visible=t<1),W.shared.uSpace.value=u,W.sky.material.uniforms.uOpacity.value=t,W.stars.material.uniforms.uOpacity.value=u,W.stars.visible=u>.01,W.air.visible=u>.01,W.air.material.uniforms.uOpacity.value=u,W.satelliteOpacity.value=t,W.chartOpacity.value=t*I,W.chart.root.visible=I>.01,W.chart.reset.visible=I>.01,b.clock.elapsedTime-f.sunAt>30||!f.sunAt){f.sunAt=b.clock.elapsedTime||.001;let a=(0,v.X)(0,0,(0,w.$)());if(a){let b=a.elevation*Math.PI/180,c=a.azimuth*Math.PI/180;W.shared.uSun.value.set(Math.sin(b),Math.cos(b)*Math.sin(c),Math.cos(b)*Math.cos(c))}}ag.copy(af).invert(),ba.multiplyMatrices(P.projectionMatrix,P.matrixWorldInverse).multiply(af);let M=b.size.height*Math.min(b.viewport.dpr,1.5)/(2*Math.tan(P.fov*Math.PI/360)),N=R&&f.flight;W.satellite.fetchZoom=N||t*I>=1?a6.B:a6.Y,W.satellite.update(q.position,ba,M),W.satellite.place(af),I>.01&&(W.chart.paused=N,W.chart.update(q.position,ba,M),W.chart.place(af)),W.stars.matrixWorld.copy(af),W.air.matrixWorld.copy(af);let O=W.air.material.uniforms;O.uCenterV.value.set(0,0,0).applyMatrix4(af).applyMatrix4(P.matrixWorldInverse),O.uR.value=x*U,O.uSunV.value.copy(W.shared.uSun.value).transformDirection(af).transformDirection(P.matrixWorldInverse),W.weather.update({worldFromEcef:af,camera:q.position,focus:f.focus,range:f.range,opacity:t,layers:Y,width:b.size.width,height:b.size.height,time:b.clock.elapsedTime,delta:k})&&(l=!0);let S=a=>{let c=C(a.lat,a.lon),d=q.position;return 2*Math.hypot(c[0]-d[0],c[1]-d[1],c[2]-d[2])*Math.tan(P.fov*Math.PI/360)/b.size.height},T=a=>{let b=C(a.lat,a.lon);return b[0]*q.position[0]+b[1]*q.position[1]+b[2]*q.position[2]>x*x},X=(a,b,c,d)=>{a.visible=T(b),a.matrixWorld.multiplyMatrices(af,aA(bb,b,c,d*S(b))),a.material.opacity=(a.userData.opacity??=a.material.opacity)*t};X(W.halo,h,0,20),X(W.ring,h,0,20),X(W.own,h,i,24),W.own.matrixWorld.multiplyMatrices(af,aE(bb,h,i,26*S(h),q));let{next:Z}=V.current;if(W.route.visible=!!Z,W.goal.visible=!!Z,Z){X(W.goal,Z,0,11);let a=3*S(f.focus),b=`${Math.round(5*Math.log(a))}|${Z.lat},${Z.lon}|${h.lat.toFixed(3)},${h.lon.toFixed(3)}`;if(b!==f.routeKey){var $,_;let c,d,e,i,j,k;f.routeKey=b,W.route.userData.origin=($=W.route.geometry,c=C(h.lat,h.lon,1),d=C(Z.lat,Z.lon,1),_=(e=E(h,Z)/x)<1e-9?[h,Z]:Array.from({length:65},(a,b)=>{let f=b/64,g=Math.sin((1-f)*e)/Math.sin(e),h=Math.sin(f*e)/Math.sin(e),i=c.map((a,b)=>a*g+d[b]*h);return{lat:Math.atan2(i[2],Math.hypot(i[0],i[1]))/y,lon:Math.atan2(i[1],i[0])/y}}),i=C(_[0].lat,_[0].lon),j=new Float32Array(6*_.length),k=[],_.forEach((b,c)=>{let d=_[Math.max(0,c-1)],e=_[Math.min(_.length-1,c+1)],{east:f,north:g}=D(b.lat,b.lon),h=B(e.lon-d.lon)*Math.cos(b.lat*Math.PI/180),l=e.lat-d.lat,m=Math.hypot(h,l)||1,n=C(b.lat,b.lon);for(let b=0;b<2;b++){let d=(b?.5:-.5)*a;for(let a=0;a<3;a++)j[6*c+3*b+a]=n[a]-i[a]+(f[a]*l-g[a]*h)/m*d}c&&k.push(2*c-2,2*c-1,2*c,2*c,2*c-1,2*c+1)}),$.setAttribute("position",new g.f5(j,3)),$.setIndex(k),i)}W.route.matrixWorld.multiplyMatrices(af,bb.makeTranslation(...W.route.userData.origin)),W.route.visible=T(h)&&T(Z)}H.current?.({worldFromEcef:af,boat:h,pose:q,focus:f.focus,range:f.range,metresPerPx:S,over:T,opacity:(1-A(f.range,15e4,6e5))*Math.min(1,4*t)}),L.current.copy(ba);let aa=(0,m.Y)();(!aa.active||Math.abs(Math.log(f.range/(aa.range||1)))>.03||aa.satellite!==I<.5)&&(!aa.active||b.clock.elapsedTime-(f.hudAt||0)>.15)&&(f.hudAt=b.clock.elapsedTime,(0,m.f)({active:!0,range:f.range,satellite:I<.5})),l&&Q()}),(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("primitive",{object:W.root}),(0,b.jsx)(aO,{root:W.root,arrow:W.arrow,order:48,frameRef:H,pickRef:I,selection:f})]})};var bl=a.i(48823),bm=a.i(19419),bn=g,bo=a.i(8560);class bp extends bn.kE{constructor(a,b={}){super(a),this.isWater=!0;let c=this,d=void 0!==b.textureWidth?b.textureWidth:512,e=void 0!==b.textureHeight?b.textureHeight:512,f=void 0!==b.clipBias?b.clipBias:0,g=void 0!==b.alpha?b.alpha:1,h=void 0!==b.time?b.time:0,i=void 0!==b.waterNormals?b.waterNormals:null,j=void 0!==b.sunDirection?b.sunDirection:new bn.cE(.70707,.70707,0),k=new bn.Es(void 0!==b.sunColor?b.sunColor:0xffffff),l=new bn.Es(void 0!==b.waterColor?b.waterColor:8355711),m=void 0!==b.eye?b.eye:new bn.cE(0,0,0),n=void 0!==b.distortionScale?b.distortionScale:20,o=void 0!==b.side?b.side:bn.de,p=void 0!==b.fog&&b.fog,q=new bn._m,r=new bn.cE,s=new bn.cE,t=new bn.cE,u=new bn.nd,v=new bn.cE(0,0,-1),w=new bn.$i,x=new bn.cE,y=new bn.cE,z=new bn.$i,A=new bn.nd,B=new bn.zm,C=new bn.qL(d,e,{type:bn.HN}),D={name:"MirrorShader",uniforms:bn.SP.merge([bo.O.fog,bo.O.lights,{normalSampler:{value:null},mirrorSampler:{value:null},alpha:{value:1},time:{value:0},size:{value:1},distortionScale:{value:20},textureMatrix:{value:new bn.nd},sunColor:{value:new bn.Es(8355711)},sunDirection:{value:new bn.cE(.70707,.70707,0)},eye:{value:new bn.cE},waterColor:{value:new bn.Es(5592405)}}]),vertexShader:`
				uniform mat4 textureMatrix;

				varying vec4 mirrorCoord;
				varying vec4 worldPosition;

				#include <common>
				#include <fog_pars_vertex>
				#include <shadowmap_pars_vertex>
				#include <logdepthbuf_pars_vertex>

				void main() {
					mirrorCoord = modelMatrix * vec4( position, 1.0 );
					worldPosition = mirrorCoord.xyzw;
					mirrorCoord = textureMatrix * mirrorCoord;
					vec4 mvPosition =  modelViewMatrix * vec4( position, 1.0 );
					gl_Position = projectionMatrix * mvPosition;

				#include <beginnormal_vertex>
				#include <defaultnormal_vertex>
				#include <logdepthbuf_vertex>
				#include <fog_vertex>
				#include <shadowmap_vertex>
			}`,fragmentShader:`
				uniform sampler2D mirrorSampler;
				uniform float alpha;
				uniform float time;
				uniform float size;
				uniform float distortionScale;
				uniform sampler2D normalSampler;
				uniform vec3 sunColor;
				uniform vec3 sunDirection;
				uniform vec3 eye;
				uniform vec3 waterColor;

				varying vec4 mirrorCoord;
				varying vec4 worldPosition;

				vec4 getNoise( vec2 uv ) {
					vec2 uv0 = uv * ( 1.0 / 103.0 ) + time * vec2( 1.0 / 17.0, 1.0 / 29.0 );
					vec2 uv1 = uv * ( 1.0 / 107.0 ) - time * vec2( - 1.0 / 19.0, 1.0 / 31.0 );
					vec2 uv2 = uv * vec2( 1.0 / 8907.0, 1.0 / 9803.0 ) + time * vec2( 1.0 / 101.0, 1.0 / 97.0 );
					vec2 uv3 = uv * vec2( 1.0 / 1091.0, 1.0 / 1027.0 ) - time * vec2( 1.0 / 109.0, - 1.0 / 113.0 );
					vec4 noise = texture2D( normalSampler, uv0 ) +
						texture2D( normalSampler, uv1 ) +
						texture2D( normalSampler, uv2 ) +
						texture2D( normalSampler, uv3 );
					return noise * 0.5 - 1.0;
				}

				void sunLight( const vec3 surfaceNormal, const vec3 eyeDirection, float shiny, float spec, float diffuse, inout vec3 diffuseColor, inout vec3 specularColor ) {
					vec3 reflection = reflect( - sunDirection, surfaceNormal );
					float direction = max( 0.0, dot( eyeDirection, reflection ) );
					specularColor += pow( direction, shiny ) * sunColor * spec;
					diffuseColor += max( dot( sunDirection, surfaceNormal ), 0.0 ) * sunColor * diffuse;
				}

				#include <common>
				#include <packing>
				#include <bsdfs>
				#include <fog_pars_fragment>
				#include <logdepthbuf_pars_fragment>
				#include <lights_pars_begin>
				#include <shadowmap_pars_fragment>
				#include <shadowmask_pars_fragment>

				void main() {

					#include <logdepthbuf_fragment>
					vec4 noise = getNoise( worldPosition.xz * size );
					vec3 surfaceNormal = normalize( noise.xzy * vec3( 1.5, 1.0, 1.5 ) );

					vec3 diffuseLight = vec3(0.0);
					vec3 specularLight = vec3(0.0);

					vec3 worldToEye = eye - worldPosition.xyz;
					float invDistance = inversesqrt( dot( worldToEye, worldToEye ) );
					vec3 eyeDirection = worldToEye * invDistance;
					sunLight( surfaceNormal, eyeDirection, 100.0, 2.0, 0.5, diffuseLight, specularLight );

					vec2 viewRight = vec2( viewMatrix[ 0 ][ 0 ], viewMatrix[ 2 ][ 0 ] );
					vec2 normalTilt = vec2(
						surfaceNormal.x * viewRight.x + surfaceNormal.z * viewRight.y,
						surfaceNormal.z * viewRight.x - surfaceNormal.x * viewRight.y
					);
					vec2 distortion = - normalTilt * ( 0.001 + invDistance ) * distortionScale;
					vec3 reflectionSample = vec3( texture2D( mirrorSampler, mirrorCoord.xy / mirrorCoord.w + distortion ) );

					float theta = max( dot( eyeDirection, surfaceNormal ), 0.0 );
					float oneMinusTheta = 1.0 - theta;
					float oneMinusTheta2 = oneMinusTheta * oneMinusTheta;
					float reflectance = 0.02 + 0.98 * ( oneMinusTheta2 * oneMinusTheta2 * oneMinusTheta );
					vec3 scatter = theta * waterColor;
					float shadowMask = getShadowMask();
					vec3 albedo = mix( ( diffuseLight * 0.3 + scatter ) * shadowMask, reflectionSample + specularLight * shadowMask, reflectance );
					vec3 outgoingLight = albedo;
					gl_FragColor = vec4( outgoingLight, alpha );

					#include <tonemapping_fragment>
					#include <colorspace_fragment>
					#include <fog_fragment>	
				}`},E=new bn.Zg({name:D.name,uniforms:bn.SP.clone(D.uniforms),vertexShader:D.vertexShader,fragmentShader:D.fragmentShader,transparent:g<1,lights:!0,side:o,fog:p});E.uniforms.mirrorSampler.value=C.texture,E.uniforms.textureMatrix.value=A,E.uniforms.alpha.value=g,E.uniforms.time.value=h,E.uniforms.normalSampler.value=i,E.uniforms.sunColor.value=k,E.uniforms.waterColor.value=l,E.uniforms.sunDirection.value=j,E.uniforms.distortionScale.value=n,E.uniforms.eye.value=m,c.material=E,c.onBeforeRender=function(a,b,d){if(s.setFromMatrixPosition(c.matrixWorld),t.setFromMatrixPosition(d.matrixWorld),u.extractRotation(c.matrixWorld),r.set(0,0,1),r.applyMatrix4(u),x.subVectors(s,t),x.dot(r)>0)return;x.reflect(r).negate(),x.add(s),u.extractRotation(d.matrixWorld),v.set(0,0,-1),v.applyMatrix4(u),v.add(t),y.subVectors(s,v),y.reflect(r).negate(),y.add(s),B.position.copy(x),B.up.set(0,1,0),B.up.applyMatrix4(u),B.up.reflect(r),B.lookAt(y),B.far=d.far,B.updateMatrixWorld(),B.projectionMatrix.copy(d.projectionMatrix),A.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),A.multiply(B.projectionMatrix),A.multiply(B.matrixWorldInverse),q.setFromNormalAndCoplanarPoint(r,s),q.applyMatrix4(B.matrixWorldInverse),w.set(q.normal.x,q.normal.y,q.normal.z,q.constant);let e=B.projectionMatrix;z.x=(Math.sign(w.x)+e.elements[8])/e.elements[0],z.y=(Math.sign(w.y)+e.elements[9])/e.elements[5],z.z=-1,z.w=(1+e.elements[10])/e.elements[14],w.multiplyScalar(2/w.dot(z)),e.elements[2]=w.x,e.elements[6]=w.y,e.elements[10]=w.z+1-f,e.elements[14]=w.w,m.setFromMatrixPosition(d.matrixWorld);let g=a.getRenderTarget(),h=a.xr.enabled,i=a.shadowMap.autoUpdate;c.visible=!1,a.xr.enabled=!1,a.shadowMap.autoUpdate=!1,a.setRenderTarget(C),a.state.buffers.depth.setMask(!0),!1===a.autoClear&&a.clear(),a.render(b,B),c.visible=!0,a.xr.enabled=h,a.shadowMap.autoUpdate=i,a.setRenderTarget(g);let j=d.viewport;void 0!==j&&a.state.viewport(j)},this.dispose=()=>{super.dispose(),C.dispose(),c.material.dispose()}}}var bq=g;let br=new bq.$i;class bs extends bq.kE{constructor(){var a;let b,c=bs.SkyShader,d=new bq.Zg({name:c.name,uniforms:bq.SP.clone(c.uniforms),vertexShader:c.vertexShader,fragmentShader:c.fragmentShader,side:bq.tw,depthWrite:!1});super(new bq.kG(1,1,1),d),a=d.uniforms.turbidity,b=a.value,Object.defineProperty(a,"value",{get:()=>b,set:a=>{(0,bq.DM)('Sky: "turbidity" has been deprecated. Multiply "mieCoefficient" by turbidity / 2 instead.'),b=a}}),this.isSky=!0,this._noiseTarget=new bq.qL(512,512,{type:bq.HN,format:bq.Tr,depthBuffer:!1,generateMipmaps:!0,minFilter:bq.Q4,magFilter:bq.VV,wrapS:bq.FP,wrapT:bq.FP});let e=new bq.ld;e.setAttribute("position",new bq.ki([-1,3,0,-1,-1,0,3,-1,0],3)),e.setAttribute("uv",new bq.ki([0,2,0,0,2,0],2)),this._noiseMesh=new bq.kE(e,new bq.Zg({name:bt.name,vertexShader:bt.vertexShader,fragmentShader:bt.fragmentShader,depthTest:!1,depthWrite:!1})),this._noiseMesh.frustumCulled=!1;let f=new bq.Sc(-1,1,1,-1,0,1),g=this._noiseTarget,h=this._noiseMesh,i=!0;d.uniforms.noiseMap.value=g.texture,d.onBeforeRender=function(a,b,c){var e,j;let k,l,m,n,o,p;!0===i&&(i=!1,e=a,j=c,k=e.getRenderTarget(),l=e.getActiveCubeFace(),m=e.getActiveMipmapLevel(),n=e.xr.enabled,o=e.shadowMap.autoUpdate,e.xr.enabled=!1,e.shadowMap.autoUpdate=!1,e.setRenderTarget(g),e.render(h,f),e.xr.enabled=n,e.shadowMap.autoUpdate=o,e.setRenderTarget(k,l,m),void 0!==(p=j.viewport)&&e.state.viewport(p)),a.getCurrentViewport(br),d.uniforms.pixelAngle.value=2/(c.projectionMatrix.elements[5]*br.w),d.uniforms.cameraDirection.value.setFromMatrixColumn(c.matrixWorld,2).negate()}}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose(),this._noiseTarget.dispose(),this._noiseMesh.geometry.dispose(),this._noiseMesh.material.dispose()}}let bt={name:"SkyNoiseShader",vertexShader:`
		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = vec4( position.xy, 0.0, 1.0 );

		}`,fragmentShader:`
		varying vec2 vUv;

		const float NOISE_CELLS = 32.0;

		// gradient at a lattice corner, wrapped so the texture tiles; sinless hash so every GPU produces the same clouds
		vec2 gradient( vec2 i ) {
			vec3 p = fract( mod( i, NOISE_CELLS ).xyx * vec3( 0.1031, 0.1030, 0.0973 ) );
			p += dot( p, p.yzx + 33.33 );
			return fract( ( p.xx + p.yz ) * p.zy ) * 2.0 - 1.0;
		}

		// 2D gradient noise: isotropic lobes like Perlin at value-noise cost
		float noise( vec2 p ) {
			vec2 i = floor( p );
			vec2 f = fract( p );
			vec2 u = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 ); // quintic fade
			float a = dot( gradient( i ), f );
			float b = dot( gradient( i + vec2( 1.0, 0.0 ) ), f - vec2( 1.0, 0.0 ) );
			float c = dot( gradient( i + vec2( 0.0, 1.0 ) ), f - vec2( 0.0, 1.0 ) );
			float d = dot( gradient( i + vec2( 1.0, 1.0 ) ), f - vec2( 1.0, 1.0 ) );
			return mix( mix( a, b, u.x ), mix( c, d, u.x ), u.y ) * 1.6; // ~[-1,1]
		}

		void main() {

			gl_FragColor = vec4( noise( vUv * NOISE_CELLS ), 0.0, 0.0, 1.0 );

		}`};bs.SkyShader={name:"SkyShader",uniforms:{turbidity:{value:2},rayleigh:{value:1},mieCoefficient:{value:.005},mieDirectionalG:{value:.8},mieDirectionalGSpread:{value:0},mieColor:{value:new bq.Es(.451084,.681483,1)},mieAlbedo:{value:new bq.Es(1,1,1)},absorptionScale:{value:1},absorptionColor:{value:new bq.Es(.3125,1,.04375)},sunPosition:{value:new bq.cE},sunSize:{value:1},cloudScale:{value:2e-4},cloudSpeed:{value:2e-5},cloudCoverage:{value:.4},cloudDensity:{value:.4},cloudElevation:{value:.5},showSunDisc:{value:1},time:{value:0},noiseMap:{value:null},pixelAngle:{value:.001},cameraDirection:{value:new bq.cE(0,0,-1)}},vertexShader:`
		uniform vec3 sunPosition;
		uniform float rayleigh;
		uniform float turbidity;
		uniform float mieCoefficient;
		uniform vec3 mieColor;
		uniform vec3 mieAlbedo;
		uniform float absorptionScale;
		uniform vec3 absorptionColor;

		varying vec3 vWorldPosition;
		varying vec3 vSunDirection;
		varying vec3 vBetaR;
		varying vec3 vBetaM;
		varying vec3 vBetaMExt;
		varying vec3 vSunE;
		varying vec3 vSunFex;

		// constants for atmospheric scattering
		const float pi = 3.141592653589793238462643383279502884197169;

		// wavelength of used primaries, according to preetham
		const vec3 lambda = vec3( 680E-9, 550E-9, 450E-9 );
		// this pre-calculation replaces older TotalRayleigh(vec3 lambda) function:
		// (8.0 * pow(pi, 3.0) * pow(pow(n, 2.0) - 1.0, 2.0) * (6.0 + 3.0 * pn)) / (3.0 * N * pow(lambda, vec3(4.0)) * (6.0 - 7.0 * pn))
		const vec3 totalRayleigh = vec3( 5.804542996261093E-6, 1.3562911419845635E-5, 3.0265902468824876E-5 );

		// mie stuff
		// K coefficient for the primaries
		const float v = 4.0;
		const vec3 K = vec3( 0.686, 0.678, 0.666 );
		// MieConst = pi * pow( ( 2.0 * pi ) / lambda, vec3( v - 2.0 ) ) * K
		const float MieConst = 4.0790479543861094E14;

		// earth shadow hack
		// cutoffAngle = pi / 1.95;
		const float cutoffAngle = 1.6110731556870734;
		const float steepness = 1.5;
		const float EE = 1000.0;
		const float ozoneExtinction = 0.016;

		float sunIntensity( float zenithAngleCos ) {
			zenithAngleCos = clamp( zenithAngleCos, -1.0, 1.0 );
			return EE * max( 0.0, 1.0 - exp( -( ( cutoffAngle - acos( zenithAngleCos ) ) / steepness ) ) );
		}

		float totalMie( float T ) {
			float c = ( 0.2 * T ) * 10E-18;
			return 0.434 * c * MieConst;
		}

		void main() {

			vec4 worldPosition = modelMatrix * vec4( position, 1.0 );
			vWorldPosition = worldPosition.xyz;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

			#ifdef USE_REVERSED_DEPTH_BUFFER

				gl_Position.z = 0.0; // set z to camera.far

			#else

				gl_Position.z = gl_Position.w; // set z to camera.far

			#endif

			vSunDirection = normalize( sunPosition );

			// stratospheric ozone (Chappuis band) absorption along incoming sun path
			float sunCos = max( 0.0, vSunDirection.y );
			float sunOzoneAirMass = 1.0 / sqrt( sunCos * sunCos + 0.004 );
			vSunE = sunIntensity( vSunDirection.y ) * exp( -( absorptionScale * ozoneExtinction ) * absorptionColor * sunOzoneAirMass );

			float sunfade = 1.0 - clamp( 1.0 - exp( vSunDirection.y ), 0.0, 1.0 );

			float rayleighCoefficient = max( 0.0, rayleigh - ( 1.0 - sunfade ) );

			// extinction (absorption + out scattering)
			// rayleigh coefficients
			vBetaR = totalRayleigh * rayleighCoefficient;

			// mie coefficients, the aerosols scatter mieAlbedo of the light they extinguish
			vBetaMExt = totalMie( turbidity ) * mieCoefficient * mieColor;
			vBetaM = vBetaMExt * mieAlbedo;

			// sun-path transmittance through lower troposphere to cloud altitude (~2km)
			float sunCloudCos = max( 0.0, vSunDirection.y + 0.03 );
			float sunCloudAirMass = 2.0 / ( sunCloudCos + sqrt( sunCloudCos * sunCloudCos + 0.012 ) );
			vSunFex = exp( -( ( vBetaR * 4600.0 + vBetaMExt * 190.0 ) * sunCloudAirMass ) );

		}`,fragmentShader:`
		varying vec3 vWorldPosition;
		varying vec3 vSunDirection;
		varying vec3 vBetaR;
		varying vec3 vBetaM;
		varying vec3 vBetaMExt;
		varying vec3 vSunE;
		varying vec3 vSunFex;

		uniform float mieDirectionalG;
		uniform float mieDirectionalGSpread;
		uniform float sunSize;
		uniform float cloudScale;
		uniform float cloudSpeed;
		uniform float cloudCoverage;
		uniform float cloudDensity;
		uniform float cloudElevation;
		uniform float showSunDisc;
		uniform float time;
		uniform sampler2D noiseMap;
		uniform float pixelAngle;
		uniform vec3 cameraDirection;

		const float NOISE_SIZE = 512.0;
		const float NOISE_CELLS = 32.0;
		const float OCTAVE_LEVEL = 1.0566; // log2( 2.08 ), the mipmap step between noise octaves

		// gradient noise baked into a tiling texture; level picks the mipmap that fits the pixel footprint
		float noise( vec2 p, float level ) {
			return textureLod( noiseMap, p / NOISE_CELLS, level ).r;
		}

		// Fast scalar value noise for low-frequency macro weather modulation
		float hash( vec2 i ) {
			vec3 p = fract( vec3( i.xyx ) * 0.1031 );
			p += dot( p, p.yzx + 33.33 );
			return fract( ( p.x + p.y ) * p.z );
		}

		float vnoise( vec2 p ) {
			vec2 i = floor( p );
			vec2 f = fract( p );
			vec2 u = f * f * ( 3.0 - 2.0 * f );
			return mix(
				mix( hash( i ), hash( i + vec2( 1.0, 0.0 ) ), u.x ),
				mix( hash( i + vec2( 0.0, 1.0 ) ), hash( i + vec2( 1.0, 1.0 ) ), u.x ),
				u.y
			) * 2.0 - 1.0;
		}

		// Advance one rotated FBM octave (3-4-5 Pythagorean rotation avoids grid alignment)
		vec2 nextOctave( vec2 p, float drift ) {
			return vec2( p.x * 0.8 + p.y * 0.6, p.y * 0.8 - p.x * 0.6 ) * 2.08 + drift;
		}

		// 2-octave turret field for directional sun self-shadowing
		float cloudShadow( vec2 uv, float drift, float level ) {
			vec2 p = uv * 600.0;
			float base = 0.58 * noise( p, level );
			p = nextOctave( p, drift );
			base += 0.32 * noise( p, level + OCTAVE_LEVEL );
			return base * 0.72 + 0.5;
		}

		// optical length at zenith for molecules
		const float rayleighZenithLength = 8.4E3;
		const float mieZenithLength = 1.25E3;
		// angular radius of the sun disc in radians
		const float sunAngularRadius = 0.009308389071322325;

		// 3.0 / ( 16.0 * pi )
		const float THREE_OVER_SIXTEENPI = 0.05968310365946075;
		// 1.0 / ( 4.0 * pi )
		const float ONE_OVER_FOURPI = 0.07957747154594767;

		float rayleighPhase( float cosTheta ) {
			return THREE_OVER_SIXTEENPI * ( 1.0 + cosTheta * cosTheta );
		}

		vec3 hgPhase( float cosTheta, vec3 g ) {
			vec3 g2 = g * g;
			vec3 invSqrt = inversesqrt( max( vec3( 1e-4 ), 1.0 - 2.0 * g * cosTheta + g2 ) );
			return ONE_OVER_FOURPI * ( 1.0 - g2 ) * ( invSqrt * invSqrt * invSqrt );
		}

		void main() {

			vec3 direction = normalize( vWorldPosition - cameraPosition );

			// optical length (rational Kasten-Young air mass fit, <0.06% error on [0, 1])
			float cosZenith = max( 0.0, direction.y );
			float inverse = 1.0 / ( cosZenith + 0.02739 / ( 1.0 + cosZenith * ( 18.6 + 26.0 * cosZenith ) ) );
			float sR = rayleighZenithLength * inverse;
			float sM = mieZenithLength * inverse;

			// combined extinction factor
			vec3 Fex = exp( -( vBetaR * sR + vBetaMExt * sM ) );

			// in scattering
			float cosTheta = dot( direction, vSunDirection );
			float horizonMask = smoothstep( -0.15, 0.0, direction.y );

			float rPhase = rayleighPhase( ( cosTheta * horizonMask ) * 0.5 + 0.5 );
			vec3 betaRTheta = vBetaR * rPhase;

			// shorter wavelengths can scatter more strongly forward
			vec3 g = clamp( mieDirectionalG + mieDirectionalGSpread * vec3( -1.0, 0.0, 1.0 ), -0.99, 0.99 );
			vec3 mPhase = hgPhase( cosTheta, g ) * smoothstep( -0.06, 0.0, direction.y );
			vec3 betaMTheta = vBetaM * mPhase;

			vec3 betaScatOverExt = ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaMExt );
			vec3 LinBase = max( vec3( 0.0 ), vSunE * betaScatOverExt * ( 1.0 - Fex ) );
			vec3 Lin = LinBase * sqrt( LinBase );
			float sunHorizon = clamp( 1.0 - vSunDirection.y, 0.0, 1.0 );
			float sunHorizon2 = sunHorizon * sunHorizon;
			Lin *= mix( vec3( 1.0 ), sqrt( max( vec3( 0.0 ), vSunE * betaScatOverExt * Fex ) ), sunHorizon2 * sunHorizon2 * sunHorizon );

			// nightsky
			vec3 L0 = vec3( 0.1 ) * Fex;

			// composition + solar disc with photospheric limb darkening: a linear law per channel
			// ( u ~ 0.54, 0.62, 0.73 ), normalized so the disc keeps its average color
			// small angles: 1 - cos( x ) = x * x / 2
			float sunRadius = sunAngularRadius * sunSize;
			float mu2 = clamp( 1.0 - 2.0 * ( 1.0 - cosTheta ) / ( sunRadius * sunRadius ), 0.0, 1.0 );
			float mu = sqrt( mu2 );
			vec3 sundisc = smoothstep( 0.0, 0.1, mu2 ) * ( vec3( 0.561, 0.479, 0.3568 ) + vec3( 0.6585, 0.7815, 0.9648 ) * mu ) * showSunDisc * smoothstep( -0.002, 0.002, direction.y );
			vec3 sundiscColor = ( 760.0 * sundisc ) * min( vSunE * Fex, 80.0 );

			vec3 skyInscatter = Lin * 0.04 + vec3( 0.0, 0.0003, 0.00075 );
			vec3 texColor = skyInscatter + L0 * 0.04 + sundiscColor;

			// Volumetric Cloud Slab
			if ( direction.y > 0.0 && cloudCoverage > 0.0 ) {

				// Intersect view ray with base and top of a curved planetary cloud slab
				float elevation = mix( 1.0, 0.1, cloudElevation );
				float slabThickness = 0.26 * mix( 0.45, 1.0, smoothstep( 0.02, 0.20, direction.y ) );
				float shellBase = 2.0 / ( sqrt( direction.y * direction.y + 0.015 ) + direction.y );
				float shellTop = 2.0 * ( 1.0 + slabThickness ) / ( sqrt( direction.y * direction.y + 0.015 * ( 1.0 + slabThickness ) ) + direction.y );

				vec2 driftUV = vec2( time * cloudSpeed );
				vec2 uvBase = direction.xz * ( shellBase / elevation ) * cloudScale + driftUV;
				vec2 uvTop = direction.xz * ( shellTop / elevation ) * cloudScale + driftUV + vec2( 0.75, 0.3 ) * cloudScale;

				// mipmap level of the cloud noise, from the footprint of one pixel on the cloud layer:
				// the larger of the tangential and radial rates at which the shell coordinates change with view angle
				float shell = sqrt( direction.y * direction.y + 0.015 );
				float tangentialRate = 0.5 * shellBase;
				float radialRate = direction.y * tangentialRate + ( 1.0 - direction.y * direction.y ) * tangentialRate * tangentialRate * ( 1.0 + direction.y / shell );
				float footprint = pixelAngle * max( dot( direction, cameraDirection ), 0.05 ) * max( tangentialRate, radialRate );
				float noiseLevel = log2( footprint * cloudScale * ( 1200.0 * NOISE_SIZE / NOISE_CELLS ) / elevation + 1e-8 );

				float evolve = time * cloudSpeed * 200.0;
				float covEnv = cloudCoverage * ( 1.0 - cloudCoverage );
				float minThreshold = 1.0 - min( 1.0, cloudCoverage + covEnv * 0.75 );

				// Evaluate 2-octave macro field at slab base first to reject clear sky in 2 noise calls
				vec2 pBase = uvBase * 600.0;
				float macroBase = 0.55 * noise( pBase, noiseLevel );
				pBase = nextOctave( pBase, evolve );
				macroBase = ( macroBase + 0.275 * noise( pBase, noiseLevel + OCTAVE_LEVEL ) ) * 0.72 + 0.5;

				if ( macroBase + 0.34 > minThreshold ) {

					// Subtle large-scale weather modulation for natural cloud banks and storm breaks
					float weather = covEnv > 0.005 ? vnoise( ( uvBase + uvTop ) * 75.0 + vec2( 2.1, 1.3 ) ) : 0.0;
					float localCov = clamp( cloudCoverage + weather * covEnv * 0.65, 0.0, 1.0 );
					float threshold = 1.0 - localCov;

					if ( localCov > 0.005 && macroBase + 0.34 > threshold ) {

						vec2 pTop = uvTop * 600.0;
						float macroTop = 0.55 * noise( pTop, noiseLevel );
						pTop = nextOctave( pTop, evolve );
						macroTop = ( macroTop + 0.275 * noise( pTop, noiseLevel + OCTAVE_LEVEL ) ) * 0.72 + 0.5;

						if ( max( macroBase, macroTop ) + 0.24 > threshold ) {

							// Estimate smooth front-surface hit height to sample turret & billow detail once in 3D
							float baseHit = smoothstep( threshold - 0.12, threshold + 0.18, macroBase );
							float slopeDiff = macroTop - macroBase;
							float hPeak = clamp( 0.5 + 0.45 * slopeDiff / ( abs( slopeDiff ) + 0.12 ), 0.15, 0.82 );
							float hProbe = mix( hPeak, 0.18, baseHit * 0.80 );

							vec2 pHit = nextOctave( mix( pBase, pTop, hProbe ), evolve );
							float n3 = noise( pHit, noiseLevel + 2.0 * OCTAVE_LEVEL );
							pHit = nextOctave( pHit, evolve );
							float n4 = noise( pHit, noiseLevel + 3.0 * OCTAVE_LEVEL );

							// Feathery fractal wisps at fringes, transitioning to cauliflower billows on cumulus bodies
							float detailFade = smoothstep( 0.025, 0.24, direction.y );
							float micro = 0.0;
							float midMax = max( macroBase, macroTop ) + 0.12 * n3 + 0.06 * n4 * detailFade;

							if ( detailFade > 0.01 && midMax + 0.10 > threshold ) {

								pHit = nextOctave( pHit, evolve );
								float n5 = noise( pHit, noiseLevel + 4.0 * OCTAVE_LEVEL );
								vec2 ep = vec2( pHit.x * 0.8 + pHit.y * 0.6, pHit.y * 0.8 - pHit.x * 0.6 ) * 2.15 - evolve * 0.7;
								float n6 = noise( ep, noiseLevel + 4.0 * OCTAVE_LEVEL + 1.1043 ); // ep is scaled by 2.15, log2( 2.15 ) = 1.1043

								float wispy = 0.65 * n5 + 0.35 * n6;
								float billow = ( 0.66 * abs( n5 ) + 0.34 * abs( n6 ) - 0.46 ) * 1.45;
								float bodyMask = smoothstep( threshold - 0.01, threshold + 0.15, midMax );
								micro = mix( wispy * 0.09, billow * 0.16, bodyMask );

							}

							float sculpt = 0.12 * n3 + ( 0.06 * n4 + micro ) * detailFade;
							float fieldBase = clamp( macroBase + sculpt * mix( 0.90, 0.60, clamp( macroBase, 0.0, 1.0 ) ), 0.0, 1.0 );
							float fieldTop = clamp( macroTop + sculpt * mix( 1.20, 0.80, clamp( macroTop, 0.0, 1.0 ) ), 0.0, 1.0 );

							if ( max( fieldBase, fieldTop ) > threshold ) {

								float depthNorm = max( 0.18, 0.88 - threshold * 0.88 );
								float pathStretch = 1.0 / max( direction.y, 0.28 );
								float stepSigma = cloudDensity * ( 22.0 / 4.0 ) * mix( 1.0, pathStretch, 0.55 );

								float vis = 1.0;
								float densitySum = 0.0;
								float accumH = 0.0;
								float accumTower = 0.0;
								float accumField = 0.0;

								// Branchless 4-step slab integration (zero noise, sqrt, or exp inside loop)
								for ( int i = 0; i < 4; i ++ ) {

									float h = ( float( i ) + 0.5 ) * 0.25;
									float colNoise = mix( fieldBase, fieldTop, h );
									float colClamped = clamp( ( colNoise - threshold ) / depthNorm, 0.0, 1.0 );
									float towerHeight = ( 2.25 * colClamped ) / ( 1.0 + 1.25 * colClamped );

									float baseShape = smoothstep( 0.0, 0.13, h );
									float crownCap = smoothstep( 0.0, 0.32, towerHeight - h + 0.07 );
									float localDensity = colClamped * ( 0.45 + 0.75 * baseShape ) * crownCap;

									float x = localDensity * stepSigma;
									float stepTrans = 1.0 / ( 1.0 + x + 0.5 * x * x );
									float w = vis * ( 1.0 - stepTrans );
									accumH += w * h;
									accumTower += w * towerHeight;
									accumField += w * colNoise;
									vis *= stepTrans;
									densitySum += localDensity;

								}

								float horizonFade = smoothstep( 0.0, 0.015 + 0.03 * cloudElevation, direction.y );
								float alpha = ( 1.0 - exp( -densitySum * stepSigma ) ) * horizonFade;

								if ( alpha > 0.001 ) {

									float invW = 1.0 / max( 1.0 - vis, 1e-4 );
									float hEff = accumH * invW;
									float towerEff = accumTower * invW;
									float fieldEff = accumField * invW;

									// Project from 3D scattering point toward the sun for turret & belly self-shadowing
									vec2 uvHit = mix( uvBase, uvTop, hEff );
									float sunDist = mix( 0.95, 0.50, max( 0.0, vSunDirection.y ) ) * ( 1.15 - 0.50 * hEff );
									vec2 sunStep = vSunDirection.xz * ( ( sunDist / elevation ) * cloudScale );
									float sunRaw = cloudShadow( uvHit + sunStep, evolve, noiseLevel );
									float sunColDepth = clamp( ( sunRaw - threshold ) / depthNorm, 0.0, 1.0 );
									float sunTower = ( 2.25 * sunColDepth ) / ( 1.0 + 1.25 * sunColDepth );

									float sunRise = max( 0.0, vSunDirection.y ) * 0.26;
									float shadow3D = max( 0.0, sunTower - ( hEff + sunRise ) );
									float slopeShadow = max( 0.0, sunRaw - fieldEff );
									float overheadDepth = max( 0.0, towerEff - hEff );
									float densityExt = cloudDensity * ( 0.70 + 1.30 * cloudDensity );
									float tau = densityExt * ( shadow3D * 3.8 + slopeShadow * 6.0 + overheadDepth * mix( 0.8, 3.0, max( 0.0, vSunDirection.y ) ) + sunColDepth * 0.8 );

									// Dual-lobe Henyey-Greenstein phase + Beer-powder multiple scattering
									float fwdInv = inversesqrt( 1.5184 - 1.44 * cosTheta );
									float hgFwd = min( 0.4816 * fwdInv * fwdInv * fwdInv, 4.5 );
									float backInv = inversesqrt( 1.0625 + 0.5 * cosTheta );
									float hgBack = 0.9375 * backInv * backInv * backInv;
									float phase = mix( hgBack, hgFwd, 0.6 );

									float optDepth = densitySum * stepSigma;
									float powder = mix( 1.0 - 0.36 * exp( -optDepth * 1.3 ), 1.0, max( 0.0, cosTheta ) );
									// direct sunlight fades exponentially with depth; multiply scattered sunlight
									// fades with the slower two-stream law, which keeps thick clouds gray
									float scatter = exp( -tau ) * phase * powder
										+ 0.48 / ( 1.0 + 0.32 * tau ) * mix( 1.0, min( phase, 1.3 ), 0.28 );

									// Attenuate overhead sky ambient through column above hEff to shade flat cloud bases
									float dayFactor = max( smoothstep( -0.1, 0.02, vSunDirection.y ), 0.03 );
									vec3 sunColor = vSunE * vSunFex * mix( 0.011, 0.028, smoothstep( 0.0, 0.5, vSunDirection.y ) );
									vec3 ambientScat = ( vBetaR * ( THREE_OVER_SIXTEENPI * 1.5 ) + vBetaM * ONE_OVER_FOURPI ) / ( vBetaR + vBetaMExt );
									vec3 ambientBase = max( vec3( 0.0 ), vSunE * ambientScat * ( 1.0 - Fex ) );
									vec3 skyAmbientTop = ambientBase * sqrt( ambientBase ) * 0.04 + vec3( 0.0, 0.0003, 0.00075 );

									float baseAlbedo = mix( 0.42, 0.20, cloudDensity );
									float skyAccess = exp( -overheadDepth * ( 0.65 + 1.65 * cloudDensity ) );
									float heightBounce = baseAlbedo + ( 1.08 - baseAlbedo ) * skyAccess * mix( 0.72, 1.0, hEff );
									vec3 cloudColor = ( skyAmbientTop * heightBounce + sunColor * scatter ) * dayFactor;

									// Composite through sub-cloud airlight while occluding solar disc and nightsky behind clouds
									float airFraction = mix( 0.35, 0.08, cloudElevation );
									float cloudOpticalDepth = dot( vBetaR * sR * airFraction + vBetaMExt * sM * min( 1.0, airFraction * 2.5 ), vec3( 0.2126, 0.7152, 0.0722 ) );
									float cloudTransmittance = exp( -cloudOpticalDepth );
									vec3 aerialCloud = mix( skyInscatter, cloudColor, cloudTransmittance );
									texColor = mix( texColor, aerialCloud, alpha );

								}

							}

						}

					}

				}

			}

			gl_FragColor = vec4( texColor, 1.0 );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>

		}`};var bu=a.i(83934),bv=a.i(47071),bw=g;let bx=parseInt(g.Tu.replace(/\D+/g,""));class by extends bw.Zg{constructor(){super({uniforms:{time:{value:0},fade:{value:1}},vertexShader:`
      uniform float time;
      attribute float size;
      varying vec3 vColor;
      void main() {
        vColor = color;
        vec4 mvPosition = modelViewMatrix * vec4(position, 0.5);
        gl_PointSize = size * (30.0 / -mvPosition.z) * (3.0 + sin(time + 100.0));
        gl_Position = projectionMatrix * mvPosition;
      }`,fragmentShader:`
      uniform sampler2D pointTexture;
      uniform float fade;
      varying vec3 vColor;
      void main() {
        float opacity = 1.0;
        if (fade == 1.0) {
          float d = distance(gl_PointCoord, vec2(0.5, 0.5));
          opacity = 1.0 / (1.0 + exp(16.0 * (d - 0.25)));
        }
        gl_FragColor = vec4(vColor, opacity);

        #include <tonemapping_fragment>
	      #include <${bx>=154?"colorspace_fragment":"encodings_fragment"}>
      }`})}}let bz=a=>new bw.cE().setFromSpherical(new bw.tQ(a,Math.acos(1-2*Math.random()),2*Math.random()*Math.PI)),bA=c.forwardRef(({radius:a=100,depth:b=50,count:d=5e3,saturation:e=0,factor:f=4,fade:g=!1,speed:h=1},i)=>{let j=c.useRef(null),[k,l,m]=c.useMemo(()=>{let c=[],g=[],h=Array.from({length:d},()=>(.5+.5*Math.random())*f),i=new bw.Es,j=a+b,k=b/d;for(let a=0;a<d;a++)j-=k*Math.random(),c.push(...bz(j).toArray()),i.setHSL(a/d,e,.9),g.push(i.r,i.g,i.b);return[new Float32Array(c),new Float32Array(g),new Float32Array(h)]},[d,b,f,a,e]);(0,q.f)(a=>j.current&&(j.current.uniforms.time.value=a.clock.elapsedTime*h));let[n]=c.useState(()=>new by);return c.createElement("points",{ref:i},c.createElement("bufferGeometry",null,c.createElement("bufferAttribute",{attach:"attributes-position",args:[k,3]}),c.createElement("bufferAttribute",{attach:"attributes-color",args:[l,3]}),c.createElement("bufferAttribute",{attach:"attributes-size",args:[m,1]})),c.createElement("primitive",{ref:j,object:n,attach:"material",blending:bw.tq,"uniforms-fade-value":g,depthWrite:!1,transparent:!0,vertexColors:!0}))});var bB=a.i(83402);(0,bl.f)({Water:bp,Sky:bs});let bC=new g.Es(17510),bD=new g.Es(517),bE=new g.Es,bF=new g.Es,bG=()=>Array.from({length:16},(a,b)=>{let c=b/16*Math.PI*2+.6*Math.random(),d=500+1200*Math.random();return{position:[Math.cos(c)*d,260+180*Math.random(),Math.sin(c)*d],scale:[420+380*Math.random(),150+120*Math.random(),1]}}),bH=()=>{let a=new Float32Array(3600);for(let b=0;b<1200;b++)a[3*b]=(2*Math.random()-1)*240,a[3*b+1]=220*Math.random(),a[3*b+2]=(2*Math.random()-1)*240;let b=new g.ld;return b.setAttribute("position",new g.f5(a,3)),b},bI=function({lite:a=!1,fogDensity:d=35e-5,water:e=!0,sky:f=!0,horizon:h,liteColor:j=0xb4cbd1}){let{nightMode:l}=(0,O.w)(),{getWindData:m,getCurrentWeather:n}=(0,bu.L)(),o=(0,c.useRef)(),p=(0,c.useRef)(),s=(0,c.useRef)(),t=(0,c.useRef)(),u=(0,c.useRef)(null),x=(0,k.$)("navigation.position"),y=(0,c.useRef)(null);(0,c.useEffect)(()=>{y.current=x},[x]);let z=(0,c.useRef)(0),A=(0,c.useRef)(1),B=(0,r.f)(a=>a.gl),C=(0,r.f)(a=>a.scene),D=(0,c.useMemo)(()=>new g.cE,[]),E=(0,bv.f)("assets/moon.jpg"),F=(0,bm.f)(g.H5,"assets/waternormals.jpg");(0,c.useMemo)(()=>{F.wrapS=F.wrapT=g.FP},[F]);let G=(0,c.useMemo)(()=>new g.CQ(4e3,4e3,144,144),[]),H=(0,c.useMemo)(()=>new g.p$({color:0xb4cbd1,depthWrite:!1}),[]),I=(0,c.useMemo)(()=>new g.Es(j),[j]),J=(0,c.useRef)({waveAmp:{value:0},waveTime:{value:0}}),K=(0,c.useRef)(),L=(0,c.useRef)(),M=(0,c.useRef)(!1),N=(0,c.useMemo)(()=>{let a=document.createElement("canvas");a.width=a.height=128;let b=a.getContext("2d"),c=b.createRadialGradient(64,64,8,64,64,62);return c.addColorStop(0,"rgba(255,255,255,0.85)"),c.addColorStop(.55,"rgba(255,255,255,0.35)"),c.addColorStop(1,"rgba(255,255,255,0)"),b.fillStyle=c,b.fillRect(0,0,128,128),new g.Nk(a)},[]),[P]=(0,c.useState)(bG),Q=(0,c.useMemo)(()=>new g.xK({map:N,transparent:!0,opacity:0,depthWrite:!1,color:0xffffff}),[N]),[R]=(0,c.useState)(bH),S=(0,c.useMemo)(()=>new g.Nj({color:0x9fc4d8,size:1.6,transparent:!0,opacity:.55,depthWrite:!1,sizeAttenuation:!0}),[]),T=(0,c.useMemo)(()=>({textureWidth:256,textureHeight:256,waterNormals:F,sunDirection:new g.cE,sunColor:0xffffff,waterColor:7695,distortionScale:3.7,fog:void 0!==C.fog,format:B.outputColorSpace}),[F,B.outputColorSpace,C.fog]),U=(0,c.useMemo)(()=>{if(a)return null;let b=new bp(G,T),c=J.current;return b.material.onBeforeCompile=a=>{a.uniforms.waveAmp=c.waveAmp,a.uniforms.waveTime=c.waveTime,a.vertexShader=a.vertexShader.replace("void main() {",`
          uniform float waveAmp;
          uniform float waveTime;
          vec3 swellDisplace(vec3 p) {
            float fade = 1.0 - smoothstep(1500.0, 1900.0, max(abs(p.x), abs(p.y)));
            float w1 = sin(p.x * 0.076 + p.y * 0.048 + waveTime * 1.15);
            float w2 = sin(p.x * 0.041 - p.y * 0.052 + waveTime * 0.85);
            float w3 = sin(-p.x * 0.022 + p.y * 0.030 + waveTime * 0.55);
            p.z += waveAmp * fade * (0.55 * w1 + 0.30 * w2 + 0.15 * w3);
            return p;
          }
          void main() {
            vec3 wavePos = swellDisplace(position);
        `).replace(/vec4\( position, 1.0 \)/g,"vec4( wavePos, 1.0 )")},b},[G,T,a]);return(0,q.f)((b,c)=>{if(o.current&&(o.current.material.uniforms.time.value+=.5*c),J.current.waveTime.value+=c,K.current&&K.current.visible&&(K.current.rotation.y+=.004*c),L.current&&M.current){let a=L.current.geometry.attributes.position,b=a.array,d=160*c;for(let a=1;a<b.length;a+=3)b[a]-=d,b[a]<0&&(b[a]+=220);a.needsUpdate=!0}if(A.current+=c,A.current<1)return;let d=A.current;A.current=0;let e=y.current,f=e&&"number"==typeof e.latitude?e.latitude:46.15,h=e&&"number"==typeof e.longitude?e.longitude:-1.15,j=(0,w.$)(),k=bB.default.get("debugMode"),q=j;if(k){null===u.current&&(u.current=Date.now());let a=(Date.now()-u.current)/1e3*720%86400,b=Math.floor(a/3600),c=Math.floor(a%3600/60),d=new Date(j.getTime());d.setHours(b,c,0,0),q=d}let{elevation:r,azimuth:x}=(0,v.X)(f,h,q),B=0;B=r<=-10?1:r>=5?0:(5-r)/15;let C=l||r<=-5,E=C?Math.max(r,20):Math.max(r,5),F=g.rB.degToRad(90-E),G=g.rB.degToRad(x);if(D.setFromSphericalCoords(1,F,G),o.current){let a=m()?.speed??5;z.current+=(a-z.current)*Math.min(.5*d,1);let b=Math.min(Math.max(.5*z.current,0),8),c=o.current.material.uniforms;c.distortionScale.value=b,c.sunDirection.value.copy(D).normalize();let e=i.f,f=Math.min(.21*z.current**2/9.81,6);J.current.waveAmp.value=f/2*e,bE.copy(bC).lerp(bD,B),c.sunColor.value.setHex(C?4491519:0xffffff),c.waterColor.value.copy(bE)}a&&(bE.copy(I).lerp(bD,B),H.color.copy(bE));let N=n(),O=Math.min(Math.max(N?.cloudCover??0,0),1),P=Math.max(N?.rain??0,0),R=P>.05;if(K.current){K.current.visible=O>.08;let a=(1-.7*B)*(R?.55:1);bF.setScalar(a),Q.color.copy(bF),Q.opacity=.15+.55*O}if(M.current=R,L.current&&(L.current.visible=R,S.opacity=Math.min(.3+.15*P,.75)),p.current){let b=p.current.material.uniforms,c=.5+.5*(N?.humidity??.6)+9*O+4*!!R,d={turbidity:a?Math.min(c,2.5):c,rayleigh:1.2*(1-.5*O),mieCoefficient:.005+.02*O,mieDirectionalG:.8},e={turbidity:.05,rayleigh:.1,mieCoefficient:5e-4,mieDirectionalG:.95},f=a=>d[a]+(e[a]-d[a])*B;b.turbidity.value=f("turbidity"),b.rayleigh.value=f("rayleigh"),b.mieCoefficient.value=f("mieCoefficient"),b.mieDirectionalG.value=f("mieDirectionalG"),b.sunPosition.value.copy(D)}t.current&&(t.current.position.copy(D).multiplyScalar(4e3),t.current.visible=!C),s.current&&(s.current.position.copy(D).multiplyScalar(4e3),s.current.visible=C,s.current.lookAt(0,0,0))}),(0,c.useEffect)(()=>()=>{U&&(U.material.uniforms.mirrorSampler?.value?.renderTarget?.dispose(),U.material.dispose())},[U]),(0,c.useEffect)(()=>()=>{G.dispose(),H.dispose(),N.dispose(),Q.dispose(),R.dispose(),S.dispose()},[G,H,N,Q,R,S]),(0,c.useEffect)(()=>{let a=new g.Es(!f&&h?h:l?517:6694);return C.background=a,C.fog=new g.IM(a,d),B.outputColorSpace=g.nj,()=>{C.background=null,C.fog=null}},[C,l,B,d,f,h]),(0,b.jsxs)(b.Fragment,{children:[f&&l&&(0,b.jsx)(bA,{radius:5e3,depth:50,count:1500,factor:4,saturation:0,fade:!0,speed:1}),f&&(0,b.jsx)("sky",{ref:p,scale:45e4}),f&&l&&(0,b.jsxs)("mesh",{ref:s,position:[600,200,-1500],children:[(0,b.jsx)("sphereGeometry",{args:[80,32,32]}),(0,b.jsx)("meshStandardMaterial",{map:E,emissive:0xffffff,emissiveIntensity:.8})]}),f&&(0,b.jsxs)("mesh",{ref:t,children:[(0,b.jsx)("sphereGeometry",{args:[200,32,32]}),(0,b.jsx)("meshBasicMaterial",{color:0xffffff})]}),f&&(0,b.jsx)("group",{ref:K,visible:!1,children:P.map((a,c)=>(0,b.jsx)("sprite",{position:a.position,scale:a.scale,material:Q},c))}),f&&(0,b.jsx)("points",{ref:L,geometry:R,material:S,visible:!1}),e?a?(0,b.jsx)("mesh",{geometry:G,material:H,"rotation-x":-Math.PI/2,position:[0,-.3,0],renderOrder:-1}):(0,b.jsx)("primitive",{ref:o,object:U,"rotation-x":-Math.PI/2,position:[0,-.3,0]}):null]})};var bJ=a.i(10502),bK=a.i(43758),bL=a.i(57216);let bM=40*Math.PI/180,bN=({x:a,z:c,course:d,turn:e,color:f})=>{let h,i=[],j=d,k=a+6*Math.sin(d),l=c-6*Math.cos(d);for(let a=0;a<=16;a++)i.push([k,.4,l]),k+=30*Math.sin(j=d+e*bM*((a+1)/16))/16,l-=30*Math.cos(j)/16;let[m,,n]=i[i.length-1];return(0,b.jsxs)("group",{children:[(0,b.jsx)(bK.f,{points:i,color:f,lineWidth:5,transparent:!0,opacity:.7}),(0,b.jsx)("group",{position:[m,.4,n],rotation:[0,-j,0],children:(0,b.jsxs)("mesh",{rotation:[-Math.PI/2,0,0],children:[(0,b.jsx)("shapeGeometry",{args:[((h=new g.Ow).moveTo(0,3.2),h.lineTo(-2,-.6),h.lineTo(2,-.6),h.closePath(),h)]}),(0,b.jsx)("meshBasicMaterial",{color:f,transparent:!0,opacity:.75,depthWrite:!1,side:g.Vs})]})})]})},bO=({name:a,color:d})=>{let e=(0,c.useRef)(null);return(0,S.f)(e),(0,b.jsx)("div",{ref:e,"data-rank":"-1",className:"whitespace-nowrap max-w-[9rem] truncate px-2 py-0.5 rounded-full text-caption font-semibold text-white backdrop-blur-sm",style:{background:`color-mix(in srgb, ${d} 72%, transparent)`},children:a})},bP=()=>{let{scene:a}=(0,s.f)(),{encounters:c}=(0,P.f)();return c.slice(0,5).map(({target:c,role:d})=>{let f="stand-on"===d.ownRole||"both"===d.ownRole,g=c.course??c.heading??0,h=f?a.vesselYields:a.vesselDanger,i=d.targetTurn||1;return(0,b.jsxs)("group",{children:[(0,b.jsx)(e.f,{position:[c.sceneX,12,c.sceneZ],center:!0,zIndexRange:[15,10],style:{pointerEvents:"none"},children:(0,b.jsx)(bO,{name:c.name,color:h})}),f&&(0,b.jsx)(bN,{x:c.sceneX,z:c.sceneZ,course:g,turn:i,color:h})]},c.mmsi)})};var bQ=a.i(20840),bR=a.i(16196),bS=a.i(15546);let bT=({x:a,z:d,color:e,background:f,label:g,range:h})=>{let i=(0,c.useRef)(null);(0,q.f)(({clock:a})=>{if(!i.current)return;let b=a.elapsedTime%1.6/1.6;i.current.scale.setScalar(1+14*b),i.current.material.opacity=.9*(1-b)});let j=Math.max(1.8,.025*Math.hypot(a,d));return(0,b.jsxs)("group",{position:[a,.3,d],children:[(0,b.jsxs)("mesh",{ref:i,rotation:[-Math.PI/2,0,0],children:[(0,b.jsx)("ringGeometry",{args:[.85,1,48]}),(0,b.jsx)("meshBasicMaterial",{color:e,transparent:!0,depthWrite:!1})]}),(0,b.jsxs)("mesh",{rotation:[-Math.PI/2,0,0],children:[(0,b.jsx)("ringGeometry",{args:[1.5*j,1.75*j,48]}),(0,b.jsx)("meshBasicMaterial",{color:e,depthWrite:!1})]}),[Math.PI/4,-Math.PI/4].map(a=>(0,b.jsxs)("mesh",{rotation:[-Math.PI/2,0,a],children:[(0,b.jsx)("planeGeometry",{args:[3*j,.25*j]}),(0,b.jsx)("meshBasicMaterial",{color:e,depthWrite:!1})]},a)),(0,b.jsx)(bQ.f,{position:[0,2.2*j,0],children:(0,b.jsx)(bR.f,{fontSize:j,color:e,anchorX:"center",anchorY:"bottom",font:"fonts/Roboto-Bold.ttf",outlineWidth:.08*j,outlineColor:f,children:`${g} \xb7 ${Math.round(h)} m`})})]})},bU=({targets:a})=>{let{t:d}=(0,h.f)(),{scene:e}=(0,s.f)();return(0,c.useMemo)(()=>(0,bS.L)(a).filter(({target:a})=>a.visible).map(({key:a,test:b,target:c})=>({key:a,test:b,mmsi:c.mmsi,x:c.sceneX,z:c.sceneZ,range:c.distanceMeters})),[a]).map(({key:a,test:c,mmsi:f,x:g,z:h,range:i})=>(0,b.jsx)(bT,{x:g,z:h,range:i,background:e.background,color:c?e.vessel:e.vesselDanger,label:c?`${d(`distress.${(0,bS.a)(f)}`)} (${d("distress.test")})`:d(`distress.${(0,bS.a)(f)}`)},a))},bV=new g.cE,bW=new g.as,bX=new g.FS,bY={},bZ=a=>{let b=[];return a.traverse(a=>{a.isMesh&&!a.userData.fixed&&b.push(a)}),b},b$=(a,b)=>{a.traverse(a=>{a.userData.detail?a.visible=!b:a.userData.light&&(a.geometry=b?a.userData.light:a.userData.full)}),a.userData.isLight=b},b_=(a,b,c,d,e)=>{let{x:f,z:g}=(0,bL.n)(b,d,e);bV.set(f,0,g),a.position.lerp(bV,(0,bL.F)(a.position.distanceTo(bV),c)),bX.set(0,-b.rotationAngleY,0),bW.setFromEuler(bX),a.quaternion.slerp(bW,c)},b0=({targets:a,statuses:d,colors:e})=>(0,c.useMemo)(()=>a.filter(a=>"danger"===a.risk&&a.cpaScene&&a.visible).slice(0,5).map(a=>({mmsi:a.mmsi,sceneX:a.sceneX,sceneZ:a.sceneZ,cpaScene:{...a.cpaScene}})),[a]).map(a=>{let c=a.cpaScene,f="yields"===d[a.mmsi]?e.yields:e.giveWay;return(0,b.jsxs)("group",{children:[(0,b.jsx)(bK.f,{points:[[a.sceneX,.3,a.sceneZ],[c.targetX,.3,c.targetZ]],color:f,lineWidth:2,dashed:!0,dashSize:3,gapSize:2.5,transparent:!0,opacity:.9}),(0,b.jsx)(bK.f,{points:[[0,.3,0],[c.ownX,.3,c.ownZ]],color:f,lineWidth:1.5,dashed:!0,dashSize:2,gapSize:3,transparent:!0,opacity:.6}),(0,b.jsxs)("mesh",{position:[c.targetX,.25,c.targetZ],rotation:[-Math.PI/2,0,0],children:[(0,b.jsx)("ringGeometry",{args:[2.2,3,32]}),(0,b.jsx)("meshBasicMaterial",{color:f,transparent:!0,opacity:.8,depthWrite:!1})]})]},a.mmsi)}),b1=({onUpdateInfoPanel:a,selectedMmsi:d=null})=>{let{aisData:e,vesselIds:f,targets:g,targetsRef:h,motionRef:i}=(0,R.S)(),{states:j}=(0,O.w)(),l=bY[j.oceanMode]??-.3,n=(0,c.useRef)({}),o=(0,c.useRef)({}),{scene:p}=(0,s.f)();(0,c.useEffect)(()=>{aq.normal.color.set(p.vessel),aq.alert.color.set(p.vesselDanger),aq.yields.color.set(p.vesselYields),aq.close.color.set(p.vesselClose),aq.selected.color.set(p.route)},[p]);let r=(0,c.useRef)(null),{statuses:t}=(0,P.f)(),u=(0,c.useRef)({});(0,c.useEffect)(()=>{u.current=t},[t]),(0,c.useEffect)(()=>{r.current=d},[d]);let v=(0,c.useMemo)(()=>["navigation.headingTrue","navigation.headingMagnetic","navigation.courseOverGroundTrue","navigation.courseOverGroundMagnetic"],[]),w=(0,k.K)(v),x=(0,c.useMemo)(()=>{let a=w["navigation.headingTrue"]??w["navigation.headingMagnetic"],b=w["navigation.courseOverGroundTrue"]??w["navigation.courseOverGroundMagnetic"];return a??b??0},[w]);(0,q.f)(({camera:a},b)=>{let c=1-Math.exp(-4*Math.min(b,.5)),d=h.current,e=i.current,f=Date.now();for(let b in n.current){let g=n.current[b],h=d[b];if(!g)continue;if(!h||!h.visible){g.visible=!1;continue}g.visible=!0,b_(g,h,c,e,f);let i=at(h.length),j=i/Math.max(1,g.getWorldPosition(bV).distanceTo(a.position)),k=Math.max(1,Math.min(125/i,.03/j));g.scale.setScalar(k);let l=u.current[b],m="giveWay"===l?"alert":"yields"===l?"yields":r.current===b?"selected":"close"===l?"close":"normal",p=o.current[b];if(!p||0===p.length){if(0===(p=bZ(g)).length)continue;o.current[b]=p,g.userData.look=void 0,g.userData.isLight=void 0}let q=j*k<(g.userData.isLight?.085:.07);if(q!==g.userData.isLight&&b$(g,q),m!==g.userData.look){let a=aq[m];for(let b of p)b.material=a;g.userData.look=m}}});let y=(0,c.useCallback)(b=>{(0,m.Y)().active||a?.(a=>a?.kind==="ais"&&a.mmsi===b?null:{kind:"ais",mmsi:b})},[a]),[z]=(0,c.useState)(()=>({})),A=(0,c.useCallback)(a=>(z[a]||(z[a]=b=>{if(b){let c=h.current[a];b.userData.mmsi=a,b.position.set(c?.sceneX??0,0,c?.sceneZ??0),b.rotation.set(0,-(c?.rotationAngleY??0),0),n.current[a]=b}else delete n.current[a],delete o.current[a],delete z[a]}),z[a]),[h,z]),B=(0,ay.f)("vesselNames"),C=(0,c.useMemo)(()=>f.filter(a=>!(0,az.isDistressBeacon)(a)).slice(0,50).map((a,c)=>(0,b.jsx)(aw,{ref:A(a.mmsi),boatData:a,onClick:y,label:B&&c<10&&!["giveWay","yields"].includes(t[a.mmsi])?c:null},a.mmsi)),[f,y,A,t,B]);return(0,c.useEffect)(()=>{o.current={}},[f]),(0,b.jsx)(b.Fragment,{children:(0,b.jsxs)("group",{rotation:[0,x,0],position:[0,l,0],children:[C,(0,b.jsx)(b0,{targets:g,statuses:t,colors:{giveWay:p.vesselDanger,yields:p.vesselYields}}),(0,b.jsx)(bP,{}),(0,b.jsx)(bU,{targets:g})]})})};var b2=a.i(97776),b3=a.i(20705),b4=a.i(52260),b5=a.i(42099);let b6={red:"#c8102e",green:"#00843d",yellow:"#f2c200",black:"#1b1b1b",white:"#f0f0f0",orange:"#f07c00",blue:"#1f4fa0",grey:"#8a8a8a",brown:"#6b4a2b"},b7={north:{colours:["black","yellow"],topmark:"2 cones up"},south:{colours:["yellow","black"],topmark:"2 cones down"},east:{colours:["black","yellow","black"],topmark:"2 cones base together"},west:{colours:["yellow","black","yellow"],topmark:"2 cones point together"}},b8=(a,b)=>{let c=new g.Es(b6[a]||b6.grey);if(!b)return c;let d=.25+.75*(.299*c.r+.587*c.g+.114*c.b);return new g.Es(d,.36*d,.28*d)},b9=(a,b,c,d)=>{let e=a.index?a.toNonIndexed():a;e.deleteAttribute("uv");let f=e.attributes.position,h=new Float32Array(3*f.count);for(let a=0;a<f.count;a+=3){let e=(f.getX(a)+f.getX(a+1)+f.getX(a+2))/3,i=[f.getY(a),f.getY(a+1),f.getY(a+2)],j=(Math.min(...i)+Math.max(...i))/2,k=(f.getZ(a)+f.getZ(a+1)+f.getZ(a+2))/3,l=b(g.rB.clamp((j-c)/Math.max(1e-6,d-c),0,.9999),Math.atan2(k,e)+Math.PI);for(let b=0;b<3;b++)h.set([l.r,l.g,l.b],(a+b)*3)}return e.setAttribute("color",new g.f5(h,3)),e},ca=(a,b,c=0,d=0)=>(c&&a.rotateX(c),d&&a.rotateZ(d),a.translate(0,b,0),a),cb=(a,b)=>ca(new g.e0(.42,.62,16),a+.31,b?0:Math.PI),cc=a=>ca(new g.Gu(.32,14,10),a+.32),cd=new Map,ce={Q:1,IQ:1,VQ:.5,IVQ:.5,UQ:.25,IUQ:.25},cf=a=>+(Math.max(1,a/80)**.5),cg=["navigation.position","navigation.speedOverGround","navigation.courseOverGroundTrue"],ch={white:"#fff6dc",red:"#ff3b30",green:"#30ff7a",yellow:"#ffd23a",blue:"#4aa3ff"},ci=({waterLevel:a=-.3})=>{let d=!1!==bB.default.get("showSeamarks3D"),e=!1!==bB.default.get("seamarksOverpass"),f=i.f,{convertLatLonToXY:h}=(0,O.w)(),{id:j,scene:m}=(0,s.f)(),n="night"===j,{heading:o,offset:p,hasFix:r}=(0,l.U)(),t=(0,k.K)(cg),u=t["navigation.position"],x=t["navigation.speedOverGround"],y=t["navigation.courseOverGroundTrue"],z=((a,b,d)=>{let[e,f]=(0,c.useState)({}),g=(0,c.useRef)(new Set),h=Number.isFinite(a)?Math.round(100*a)/100:null,i=Number.isFinite(b)?Math.round(100*b)/100:null,j=(0,c.useMemo)(()=>d&&null!==h&&null!==i?(0,b2.C)(h,i,5556):[],[d,h,i]),[k,l]=(0,c.useState)(0),m=(0,c.useRef)(!0),n=(0,c.useRef)(null);return(0,c.useEffect)(()=>()=>{m.current=!1,clearTimeout(n.current)},[]),(0,c.useEffect)(()=>{let a=j.filter(a=>!(a.key in e)&&!g.current.has(a.key));a.length&&(a.forEach(a=>g.current.add(a.key)),(0,b2.P)(a).then(b=>{a.forEach(a=>g.current.delete(a.key)),m.current&&(Object.keys(b).length&&f(a=>({...a,...b})),a.some(a=>!(a.key in b))&&(clearTimeout(n.current),n.current=setTimeout(()=>l(a=>a+1),12e4)))}))},[j,e,k]),(0,c.useMemo)(()=>j.flatMap(a=>e[a.key]||[]),[j,e])})(u?.latitude,u?.longitude,d&&e&&r),{atons:A}=(0,R.S)({passive:!d}),B=A.map(a=>`${a.id}|${a.latitude}|${a.longitude}|${a.atonType}|${a.virtual}|${a.offPosition}|${a.name}`).join(","),C=(0,c.useRef)(A);C.current=A;let D=(0,c.useMemo)(()=>(0,b3.T)(z,C.current),[z,B]),E=(0,c.useMemo)(()=>{let a=(0,l.I)();if(!a)return[];let b=new Set;return D.filter(a=>!b.has(a.id)&&b.add(a.id)).map(b=>{let{x:c,y:d}=h({lat:b.lat,lon:b.lon},a);return{...b,x:c,y:d}})},[D,h]),F=50*Math.round(p.x/50),G=50*Math.round(p.y/50),H=(0,c.useMemo)(()=>E.map(a=>({m:a,d:Math.hypot(a.x-F,a.y-G)})).filter(({d:a})=>a<=5556).sort((a,b)=>a.d-b.d).slice(0,120).map(({m:a,d:b})=>({...a,d:b})),[E,F,G]),I=(0,c.useMemo)(()=>new g.aV({vertexColors:!0,roughness:.55,metalness:.05}),[]),J=(0,c.useMemo)(()=>new g.aV({vertexColors:!0,roughness:.55,transparent:!0,opacity:.38,depthWrite:!1}),[]),K=(0,c.useMemo)(()=>{let a,b,c;return(a=document.createElement("canvas")).width=64,a.height=64,(c=(b=a.getContext("2d")).createRadialGradient(32,32,0,32,32,32)).addColorStop(0,"rgba(255,255,255,1)"),c.addColorStop(.2,"rgba(255,255,255,0.85)"),c.addColorStop(.5,"rgba(255,255,255,0.25)"),c.addColorStop(1,"rgba(255,255,255,0)"),b.fillStyle=c,b.fillRect(0,0,64,64),new g.Nk(a)},[]),L=(0,c.useMemo)(()=>Object.fromEntries(Object.entries(ch).map(([a,b])=>[a,new g.xK({map:K,color:n?"#ff6a50":b,blending:g.tq,transparent:!0,depthWrite:!1,toneMapped:!1,fog:!1})])),[n,K]);(0,c.useEffect)(()=>()=>Object.values(L).forEach(a=>a.dispose()),[L]),(0,c.useEffect)(()=>()=>{I.dispose(),J.dispose(),K.dispose()},[I,J,K]);let M=(0,c.useMemo)(()=>H.map(a=>{let{geometry:b,lightY:c}=((a,b)=>{let c=JSON.stringify([a,b]);if(cd.has(c))return cd.get(c);let{parts:d,top:e}=(({beacon:a,shape:b,height:c})=>{if(a){let a=g.rB.clamp(c||0,0,12)||("tower"===b?8:5);if("tower"===b||"lattice"===b)return{parts:[ca(new g.o1(.9,1.3,a,16,12),a/2)],top:a};if("cairn"===b)return{parts:[ca(new g.e0(1.6,2.6,12,12),1.3)],top:2.6};let d="pile"===b?.35:.14;return{parts:[ca(new g.o1(d,d,a,10,12),a/2)],top:a}}switch(b){case"can":return{parts:[ca(new g.o1(.75,.75,1.5,20,12),.75)],top:1.5};case"conical":return{parts:[ca(new g.o1(.9,.9,.3,20,12),.15),ca(new g.e0(.9,1.7,20,12),1.15)],top:2};case"spherical":return{parts:[ca(new g.Gu(.85,20,12),.6)],top:1.45};case"spar":return{parts:[ca(new g.o1(.22,.22,4,10,12),2)],top:4};case"barrel":return{parts:[ca(new g.o1(.6,.6,1.6,16,12),.45,0,Math.PI/2)],top:1.05};case"super-buoy":return{parts:[ca(new g.o1(2,2,1.2,24,12),.6)],top:1.2};default:return{parts:[ca(new g.o1(1,1,.5,20,12),.25),ca(new g.o1(.3,.45,2.8,14,12),1.9)],top:3.3}}})(a),f=a.colours.map(a=>b8(a,b)),h="vertical"===a.pattern&&f.length>1,i=(a,b)=>h?f[Math.floor(b/(2*Math.PI)*f.length*2)%f.length]:f[Math.min(f.length-1,Math.floor((1-a)*f.length))],j=d.map(a=>b9(a,i,0,e)),[k,l]=((a,b)=>{if(a.includes("2 cones"))return a.includes("up")?[[cb(b,!0),cb(b+.62+.12,!0)],b+1.24+.12]:a.includes("down")?[[cb(b,!1),cb(b+.62+.12,!1)],b+1.24+.12]:a.includes("base")?[[cb(b,!1),cb(b+.62,!0)],b+1.24]:[[cb(b,!0),cb(b+.62,!1)],b+1.24];if(a.includes("cone"))return[[cb(b,!a.includes("down"))],b+.62];if(a.includes("2 spheres"))return[[cc(b),cc(b+.64+.12)],b+1.28+.12];if(a.includes("sphere"))return[[cc(b)],b+.64];if(a.includes("cylinder")||"can"===a)return[[ca(new g.o1(.32,.32,.6,14),b+.3)],b+.6];if(a.includes("x")||a.includes("cross")||a.includes("saltire")){let a=a=>ca(new g.kG(.9,.14,.14),b+.4,0,a);return[[a(Math.PI/4),a(-Math.PI/4)],b+.8]}return a.includes("square")||a.includes("board")||a.includes("rectangle")||a.includes("cube")?[[ca(new g.kG(.6,.6,.6),b+.3)],b+.6]:[[],b]})(a.topmark,e+.35),m=b8(a.topColours[0]||"black",b),n=[...j,...k.map(a=>b9(a,()=>m,0,1))];k.length&&n.push(b9(ca(new g.o1(.05,.05,.35+.1,6),e+.175),()=>m,0,1));let o=(0,b4.f)(n);n.forEach(a=>a.dispose());let p={geometry:o,lightY:Math.max(l,e)+.25};return cd.set(c,p),p})((a=>{let{kind:b,category:c}=a,d=a.system||(0,b5.o)(a.lat,a.lon),e=a.colours,f=a.pattern||"horizontal",g=a.topmark?.shape||"",h=a.topmark?.colours||[],i=a.shape;if("cardinal"===b){let a=b7[c]||b7.north;e.length||(e=a.colours),g||(g=a.topmark),h.length||(h=["black"]),i=i||"pillar"}else if("lateral"===b){let a="starboard"!==c&&!c.startsWith("preferred_channel_port");e.length||(e=(0,b5.v)(c,d)),g||(g=a?"cylinder":"cone, point up"),h.length||(h=[e[0]]),i=i||(a?"can":"conical")}else"isolated_danger"===b?(e.length||(e=["black","red","black"]),g||(g="2 spheres"),h.length||(h=["black"]),i=i||"pillar"):"safe_water"===b?(e.length||(e=["red","white"],f="vertical"),g||(g="sphere"),h.length||(h=["red"]),i=i||"pillar"):"station"===b?(e.length||(e=["grey"]),h=[],i=i||"pile"):(e.length||(e=["yellow"]),g||(g="x-shape"),h.length||(h=["yellow"]),i=i||"pillar");return{beacon:a.beacon,shape:i,colours:e,pattern:f,topmark:g,topColours:h,height:a.height}})(a),n),d=a.light?(({character:a,group:b,period:c},d=!1)=>{let[e,...f]=String(a||"").split("+"),g=d||f.some(a=>/LFl/.test(a))||/LFl/.test(String(b)),h=e.replace(/[^A-Za-z.]/g,""),i=h.split(".").pop(),j=Math.max(1,parseInt(b,10)||1),k=[],l=Number.isFinite(c)&&c>0?c:null;if("F"===i)return null;if(ce[h]||ce[i]){let a=ce[h]||ce[i],c=parseInt(b,10)?j:g?6:l?Math.round(l/a):1;for(let b=0;b<c;b++)k.push([.35*a,.65*a]);g&&k.push([2,1]),l=l||c*a}else if("Iso"===i)l=l||4,k.push([l/2,l/2]);else if("Oc"===i){l=l||4;for(let a=0;a<j;a++)k.push([+(0!==a),1])}else if("LFl"===i){l=l||10;for(let a=0;a<j;a++)k.push([2,1.5])}else if("Mo"===i)l=l||8,k.push([1.5,.5]);else{l=l||(1===j?5:1.5*j+4);for(let a=0;a<j;a++)k.push([.5,1])}let m=k.reduce((a,[b,c])=>a+b+c,0);return{steps:k,rest:Math.max(0,l-m),restOn:"Oc"===i,period:Math.max(l,m)}})(a.light,"cardinal"===a.kind&&"south"===a.category):null,e=[...String(a.id)].reduce((a,b)=>(31*a+b.charCodeAt(0))%997,7)/997*(d?.period||1);return{m:a,geometry:b,lightY:c,sequence:d,phase:e,hasLight:!!a.light}}),[H,n]),N=(0,c.useRef)({x:0,y:0,at:0,init:!1}),P=(0,c.useRef)({x:0,y:0});(0,c.useEffect)(()=>{N.current={x:p.x,y:p.y,at:performance.now()/1e3,init:!0}},[p]);let Q=Number.isFinite(u?.latitude)?Math.round(10*u.latitude)/10:null,S=Number.isFinite(u?.longitude)?Math.round(10*u.longitude)/10:null,[T,U]=(0,c.useState)(!1);(0,c.useEffect)(()=>{let a=()=>{let a=(0,v.X)(Q,S,(0,w.$)());U(!!a&&a.elevation<2)};a();let b=setInterval(a,6e4);return()=>clearInterval(b)},[Q,S]);let V=(0,c.useRef)(),W=(0,c.useRef)([]),X=(0,c.useRef)([]),Y="day"!==j&&T;(0,q.f)((a,b)=>{let c=N.current,d=P.current;if(!c.init||!V.current)return;let e=Math.min(b,.1),g=Number.isFinite(x)?x:0,h=Number.isFinite(y)?y:o,i=Math.sin(h)*g,j=Math.cos(h)*g,k=Math.min(3,performance.now()/1e3-c.at),l=c.x+i*k,m=c.y+j*k;Math.hypot(l-d.x,m-d.y)>60&&(d.x=l,d.y=m),d.x+=i*e+(l-d.x-i*e)*Math.min(1,3*e),d.y+=j*e+(m-d.y-j*e)*Math.min(1,3*e),V.current.position.set(-d.x*f,0,d.y*f);let n=a.clock.elapsedTime;M.forEach((a,b)=>{let c=W.current[b];if(!c)return;let e=Math.hypot(a.m.x-d.x,a.m.y-d.y)*f;c.scale.setScalar(f*cf(e));let g=X.current[b];g&&(g.visible=Y&&((a,b)=>{if(!a)return!0;let c=(b%a.period+a.period)%a.period;for(let[b,d]of a.steps){if(c<b)return!0;if((c-=b)<d)return!1;c-=d}return a.restOn})(a.sequence,n+a.phase))})});let Z=(0,ay.f)("seamarkNames"),$=(0,c.useMemo)(()=>(Z?M:[]).filter(a=>(a.m.name||a.m.ais)&&a.m.d*f<=900).slice(0,8).map(a=>({...a,text:[a.m.name,a.m.ais&&(a.m.virtual?"V-AIS":"AIS")].filter(Boolean).join(" · ")})),[M,f,Z]);return d&&M.length?(0,b.jsx)("group",{rotation:[0,o,0],position:[0,a,0],children:(0,b.jsxs)("group",{ref:V,children:[M.map((a,c)=>(0,b.jsxs)("group",{position:[a.m.x*f,0,-a.m.y*f],ref:a=>{W.current[c]=a},children:[(0,b.jsx)("mesh",{geometry:a.geometry,material:a.m.virtual?J:I}),a.hasLight&&(0,b.jsx)("sprite",{material:L[a.m.light.colour]||L.white,position:[0,a.lightY,0],scale:[3.4,3.4,1],ref:a=>{X.current[c]=a}})]},a.m.id)),$.map(a=>{let c=cf(a.m.d*f);return(0,b.jsx)(bQ.f,{position:[a.m.x*f,(a.lightY+1)*f*c,-a.m.y*f],children:(0,b.jsx)(bR.f,{fontSize:.9*c,color:m.compass,fillOpacity:.8,font:"fonts/Roboto-Bold.ttf",anchorX:"center",anchorY:"bottom",outlineWidth:.04*c,outlineColor:m.compassFace,children:a.text})},`label-${a.m.id}`)})]})}):null};var cj=a.i(31067);let ck=c.forwardRef(({args:a,children:b,...d},e)=>{let f=c.useRef(null);return c.useImperativeHandle(e,()=>f.current),c.useLayoutEffect(()=>void 0),c.createElement("mesh",(0,cj.f)({ref:f},d),c.createElement("ringGeometry",{attach:"geometry",args:a}),b)});var cl=a.i(52807);let cm=c.default.memo(({radius:a,isOuter:d,markerColorPrimary:e,markerColorGreen:f,markerColorRed:h})=>{let{labels:i,dots:j}=(0,c.useMemo)(()=>{let c=[],i=[];for(let j=0;j<360;j+=10){let k=g.rB.degToRad(j-90),l=j%30==0,m=d?l?.35:.15:l?.25:.1,n=(a+.5*m+.2)*Math.cos(k),o=(a+.5*m+.2)*Math.sin(k),p=d&&j>0&&j<61,q=d&&j>=300&&j<360,r=p?f:q?h:e;if(!d&&l){let a;a=0===j?"N":90===j?"E":180===j?"S":270===j?"W":j.toString(),c.push((0,b.jsx)(bR.f,{characters:"NESW0123456789",position:[n,.02,o],color:e,fontSize:.6,rotation:[-Math.PI/2,0,Math.PI/2-k],font:"fonts/Roboto-Bold.ttf",anchorY:"middle",fillOpacity:.9,children:a},`text-${j}`))}else i.push({position:[n,0,o],size:m/2,color:r,opacity:l?.8:.4})}return{labels:c,dots:i}},[a,d,e,f,h]);return(0,b.jsxs)(b.Fragment,{children:[i,(0,b.jsx)(cl.X,{dots:j,segments:16})]})});cm.displayName="StaticMarkers";let cn=c.default.memo(({innerRadius:a,outerRadius:c,dialColor:d,opacity:e=1,transparent:f=!1})=>(0,b.jsx)(ck,{args:[a,c,64],rotation:[Math.PI/2,0,0],children:(0,b.jsx)("meshBasicMaterial",{color:d,side:g.Vs,transparent:f,opacity:e,depthWrite:!1})}));cn.displayName="StaticRing";let co=({outerRadius:a,innerRadius:d})=>{let{scene:e}=(0,s.f)(),f=e.compass,g=e.laylineStarboard,h=e.laylinePort,i=(0,c.useMemo)(()=>["navigation.headingTrue","navigation.headingMagnetic","navigation.courseOverGroundTrue","navigation.courseOverGroundMagnetic"],[]),j=(0,k.K)(i),l=(0,c.useMemo)(()=>{let a=bB.default.get("preferredHeadingPath")||"courseOverGroundTrue",b=j[`navigation.${a}`];if(null!=b)return b;let c=j["navigation.headingTrue"]||j["navigation.headingMagnetic"];return j["navigation.courseOverGroundTrue"]||j["navigation.courseOverGroundMagnetic"]||c||0},[j]),m=e.compassFace,n=bB.default.get("compassNorthUp"),o=(0,c.useMemo)(()=>({innerRadius:d,outerRadius:a,dialColor:m,markerColorPrimary:f,markerColorGreen:g,markerColorRed:h}),[d,a,m,f,g,h]);return(0,b.jsxs)(b.Fragment,{children:[(0,b.jsxs)("group",{rotation:[0,l+(n?0:Math.PI),0],children:[(0,b.jsx)(cn,{innerRadius:o.innerRadius,outerRadius:o.outerRadius,dialColor:o.dialColor,transparent:!0,opacity:.1}),(0,b.jsx)(cm,{radius:o.innerRadius,isOuter:!1,markerColorPrimary:o.markerColorPrimary,markerColorGreen:o.markerColorGreen,markerColorRed:o.markerColorRed})]}),(0,b.jsxs)("group",{children:[(0,b.jsx)(cn,{innerRadius:o.innerRadius+.8,outerRadius:o.outerRadius+.8,dialColor:o.dialColor,transparent:!0,opacity:.15}),(0,b.jsx)(cm,{radius:o.innerRadius+.8,isOuter:!0,markerColorPrimary:o.markerColorPrimary,markerColorGreen:o.markerColorGreen,markerColorRed:o.markerColorRed})]})]})};co.displayName="CompassDial";var cp=a.i(84226);let cq=({visible:a=!0,position:c,scale:d})=>!a||bB.default.get("hide3DCompass")?null:(0,b.jsxs)("group",{position:c,scale:d,children:[(0,b.jsx)(co,{outerRadius:5.6,innerRadius:5}),(0,b.jsx)(cp.f,{outerRadius:5.6+1.1})]});var cr=a.i(61969),cs=a.i(29546),ct=a.i(87404),cu=a.i(73119),cv=a.i(37256),cw=a.i(16897);let cx=[...(0,cv.Y)("bearingTrue","distance")],cy=a=>({x:Math.sin(a),y:Math.cos(a)}),cz=({position:a,color:d,rank:f,children:g})=>{let h=(0,c.useRef)(null);return((0,S.f)(h),(0,ay.f)("laylines"))?(0,b.jsx)(e.f,{position:a,zIndexRange:[5,0],style:{pointerEvents:"none"},children:(0,b.jsx)("div",{ref:h,"data-rank":f,className:"ml-2 -translate-y-1/2 whitespace-nowrap px-2 py-0.5 rounded-md text-caption font-semibold tabular-nums",style:{color:"#fff",background:"rgba(10, 16, 22, 0.78)",borderLeft:`3px solid ${d}`},children:g})}):null},cA=({from:a,to:c,color:d,width:e=3,opacity:f=1,dashed:g=!1})=>(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(bK.f,{points:[a,c],color:"#0a1016",lineWidth:e+2.5,transparent:!0,opacity:.45*f,depthWrite:!1,renderOrder:5}),(0,b.jsx)(bK.f,{points:[a,c],color:d,lineWidth:e,transparent:!0,opacity:f,depthWrite:!1,renderOrder:6,dashed:g,dashSize:4,gapSize:3})]}),cB=({headings:a})=>{let d=(0,c.useRef)();return(0,q.f)(({camera:a})=>{d.current?.scale.setScalar(Math.max(40,.9*a.position.length()))}),(0,b.jsx)("group",{ref:d,children:a.map(({key:a,heading:d,color:e,text:f})=>{let g=[Math.sin(d),0,-Math.cos(d)];return(0,b.jsxs)(c.default.Fragment,{children:[(0,b.jsx)(cA,{from:[0,0,0],to:g,color:e}),(0,b.jsx)(cz,{position:g.map(a=>.38*a),color:e,rank:12,children:f})]},a)})})},cC=({y:a=.15})=>{let{t:d}=(0,h.f)(),{scene:e}=(0,s.f)(),{heading:f}=(0,l.U)(),g=(()=>{let a=(0,k.K)(cx),b=(0,cr.f)(),d=(()=>{let a=(0,k.$)("navigation.position"),b=a?.latitude,d=a?.longitude,e=Number.isFinite(b)?`${b.toFixed(1)},${d.toFixed(1)}`:null,[f,g]=(0,c.useState)(null),[h,i]=(0,c.useState)(null),[l,m]=(0,c.useState)(0);(0,c.useEffect)(()=>{let a=setInterval(()=>m(a=>a+1),18e5);return()=>clearInterval(a)},[]),(0,c.useEffect)(()=>{if(!e)return;let a=!1,[b,c]=e.split(",").map(Number);return(0,aQ.A)(b,c).then(b=>{a||g(b)}).catch(()=>{j.f.apiCall(`/signalk/v2/api/weather/observations?lat=${b}&lon=${c}`).then(b=>{let c=(Array.isArray(b)?b[0]:b)?.wind;!a&&c&&Number.isFinite(c.speedTrue)&&Number.isFinite(c.directionTrue)&&i({tws:c.speedTrue,twd:c.directionTrue})}).catch(()=>{})}),()=>{a=!0}},[e,l]);let n=(0,cw.f)(6e4);return(0,c.useMemo)(()=>{if(!f||"open-meteo"!==f.source||!Number.isFinite(b))return h&&h.tws>0?h:null;let a=(d-f.origin.lon)*Math.PI/180*6371e3*Math.cos(f.origin.lat*Math.PI/180),c=(b-f.origin.lat)*Math.PI/180*6371e3,e=Math.max(0,(n-f.start)/36e5);if(e>f.hours)return null;let{u:g,v:i}=(0,aQ.N)(f,a,c,e),j=Math.hypot(g,i);return j>0?{tws:j,twd:(Math.atan2(-g,-i)+2*Math.PI)%(2*Math.PI)}:null},[f,h,b,d,n])})(),{polar:e}=(0,cs.X)();return(0,c.useMemo)(()=>{let c=(0,cv.b)(a,"bearingTrue"),f=(0,cv.b)(a,"distance"),{heading:g}=b,h=Number.isFinite(b.tws)&&b.tws>0&&Number.isFinite(b.twd),i=!h&&null!==d,j=h?b.twd:d?.twd,k=h?b.tws:d?.tws,l=h?b.twa:Number.isFinite(g)&&Number.isFinite(j)?(0,cu.f)(j-g):void 0;if(![j,k].every(Number.isFinite)||k<=0)return null;let m=[c,f].every(Number.isFinite)?{x:f*Math.sin(c),y:f*Math.cos(c)}:null,n=Math.abs(m?(0,cu.f)(j-c):l??0)<Math.PI/2,o=n?e?.upwind(k*ct._):e?.downwind(k*ct._);if(!o)return null;let p=o.twa*Math.PI/180,q={heading:(0,cu.f)(j-p)};return{waypoint:m,upwind:n,port:{heading:(0,cu.f)(j+p)},starboard:q,onTack:(l??0)>=0?"starboard":"port",speed:o.speed/ct._,forecastWind:i,estimated:b.estimated}},[a,b,d,e])})(),m=i.f;if(!g)return null;let{waypoint:n,port:o,starboard:p,upwind:q,onTack:r,speed:t,forecastWind:u,estimated:v}=g,w={port:e.laylinePort,starboard:e.laylineStarboard},x=n?((a,b,c)=>{let d=cy(b),e=cy(c),f=d.x*e.y-d.y*e.x;if(1e-6>Math.abs(f))return null;let g=(a.x*e.y-a.y*e.x)/f,h=(d.x*a.y-d.y*a.x)/f;return g<=0||h<=0?null:[{first:"port",corner:{x:d.x*g,y:d.y*g},legs:[g,h]},{first:"starboard",corner:{x:e.x*h,y:e.y*h},legs:[h,g]}]})(n,o.heading,p.heading):null,y=`${u?` \xb7 ${d("laylines.forecastWind")}`:""}${v?` \xb7 ${d("boat.estimated")}`:""}`,z=a=>[a.x*m,0,-a.y*m];return(0,b.jsx)("group",{rotation:[0,f,0],position:[0,a,0],children:x?x.map(({first:a,corner:e,legs:f})=>{let g=a===r,h="port"===a?"starboard":"port",i=(a=>{if(!Number.isFinite(a))return null;let b=Math.round(a/60);return b>=60?`${Math.floor(b/60)}h${String(b%60).padStart(2,"0")}`:`${b} min`})(t>.2?f[0]/t:0/0);return(0,b.jsxs)(c.default.Fragment,{children:[(0,b.jsx)(cA,{from:[0,0,0],to:z(e),color:w[a],width:g?4:2.5,opacity:g?1:.55,dashed:!g}),(0,b.jsx)(cA,{from:z(e),to:z(n),color:w[h],width:g?4:2.5,opacity:g?1:.55,dashed:!g}),(0,b.jsxs)(cz,{position:z(e),color:w[h],rank:g?11:13,children:[q?d("laylines.tack"):d("laylines.gybe")," · ",(0,T.r)(f[0])," ",(0,T.X)(),i&&` \xb7 ${i}`,y]})]},a)}):!n&&(0,b.jsx)(cB,{headings:["port","starboard"].map(a=>{let b;return{key:a,heading:g[a].heading,color:w[a],text:`${d(`laylines.${a}`)} ${b=g[a].heading,`${String(Math.round(180*b/Math.PI+720)%360).padStart(3,"0")}\xb0`}${y}`}})})})};var cD=a.i(83524),cE=a.i(40179),cF=a.i(69814);let cG=Math.PI/180,cH={position:[0,62,58],target:[0,0,2]},cI=["environment.wind.speedTrue","environment.wind.angleTrueWater","environment.wind.directionTrue","navigation.headingTrue","navigation.courseOverGroundTrue","navigation.speedOverGround"],cJ=`
    attribute float aMinutes;
    attribute float aSpeed;     // share of the fastest course's speed
    attribute float aNoGo;
    varying float vMinutes;
    varying float vSpeed;
    varying float vNoGo;
    varying vec2 vGround;       // metres from the fan's origin
    uniform float uScale;
    void main() {
        vMinutes = aMinutes;
        vSpeed = aSpeed;
        vNoGo = aNoGo;
        vGround = position.xy / uScale;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`,cK=`
    uniform vec3 uSlow;
    uniform vec3 uFair;
    uniform vec3 uFast;
    uniform vec3 uLine;
    uniform vec3 uEdge;
    uniform float uOpacity;
    uniform vec2 uCourse;
    varying float vMinutes;
    varying float vSpeed;
    varying float vNoGo;
    varying vec2 vGround;
    float line(float value, float spacing, float px) {
        float w = fwidth(value);
        float d = abs(fract(value / spacing + 0.5) - 0.5) * spacing;
        return (1.0 - smoothstep(w * (px - 0.5), w * (px + 0.5), d)) * (1.0 - smoothstep(0.12, 0.35, w / spacing));
    }
    void main() {
        // The colour of each course says how fast it is
        vec3 tone = mix(uSlow, uFair, smoothstep(0.45, 0.78, vSpeed));
        tone = mix(tone, uFast, smoothstep(0.78, 0.97, vSpeed));
        // Each five minutes fills towards its curve
        float fill = 0.16 + 0.26 * pow(fract(vMinutes / 5.0 - 1e-4), 1.6);
        // Into the wind: hatched, nothing to gain there
        float hatch = smoothstep(0.35, 0.65, abs(fract((gl_FragCoord.x + gl_FragCoord.y) / 11.0) - 0.5) * 2.0);
        fill *= mix(1.0, 0.35 + 0.5 * hatch, vNoGo);
        float five = line(vMinutes, 5.0, 1.3);
        float edge = line(vMinutes, 5.0, 3.0) * 0.5;
        // Where the present course leads
        float across = abs(dot(vGround, vec2(uCourse.y, -uCourse.x)));
        float px = across / max(fwidth(across), 1e-5);
        float ahead = step(0.0, dot(vGround, uCourse));
        float way = (1.0 - smoothstep(0.7, 1.7, px)) * ahead;
        edge = max(edge, (1.0 - smoothstep(2.2, 3.4, px)) * ahead * 0.5);
        float bright = max(five * mix(0.95, 0.45, vNoGo), way);

        vec4 c = vec4(tone, fill);
        c = mix(c, vec4(uEdge, max(c.a, 0.55)), edge);
        c = mix(c, vec4(uLine, 0.95), bright);
        // Clear around the boat, whose compass is there
        c.a *= smoothstep(0.2, 1.4, vMinutes) * (1.0 - smoothstep(20.02, 20.15, vMinutes));
        gl_FragColor = vec4(c.rgb, c.a * uOpacity);
        #include <colorspace_fragment>
    }
`,cL=3*cG,cM=new g.cE,cN=({heading:a,turn:d,kind:f,estimated:g,color:h,t:i})=>{let j=(0,c.useRef)(null);(0,S.f)(j);let k=[1.1*Math.sin(a),.002,-(1.1*Math.cos(a))],l=[.18*k[0],.002,.18*k[2]],m=Math.abs(d)<cL,n=(0,cD.f)(),o=(0,ay.f)("timesAhead"),p=(0,ay.f)("idealCourse")&&(o||!n),q=(0,c.useCallback)((a,b,c)=>{cM.setFromMatrixPosition(a.matrixWorld).project(b);let d=(cM.x+1)*c.width/2,e=(j.current?.offsetWidth??0)/2+8;return[c.width>2*e?Math.min(Math.max(d,e),c.width-e):d,(1-cM.y)*c.height/2]},[]);return(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(bK.f,{points:[l,k],color:"#081018",lineWidth:7,transparent:!0,opacity:.5,depthWrite:!1,renderOrder:6}),(0,b.jsx)(bK.f,{points:[l,k],color:h,lineWidth:4,transparent:!0,depthWrite:!1,renderOrder:7}),p&&(0,b.jsx)(e.f,{position:k,calculatePosition:q,zIndexRange:[6,0],style:{pointerEvents:"none"},children:(0,b.jsxs)("div",{ref:j,"data-rank":"10",className:"-translate-x-1/2 -translate-y-full whitespace-nowrap px-2.5 py-1 rounded-md text-center tabular-nums",style:{color:"#111418",background:h},children:[(0,b.jsxs)("div",{className:"text-label font-bold leading-tight",children:[i("timeFan.ideal")," ",`${String(Math.round(a/cG+720)%360).padStart(3,"0")}\xb0`]}),(0,b.jsxs)("div",{className:"text-caption leading-tight",children:[m?i("timeFan.onCourse"):i(d>0?"timeFan.toStarboard":"timeFan.toPort",{deg:Math.round(Math.abs(d)/cG)})," · ",i(`timeFan.${f}`),g&&` \xb7 ${i("boat.estimated")}`]})]})})]})},cO=({it:a,rank:d,t:e,left:f})=>{let g=(0,c.useRef)(null);return(0,S.f)(g),(0,b.jsxs)("div",{ref:g,"data-rank":d,className:`${f?"-translate-x-full -ml-3":"ml-3"} -translate-y-1/2 whitespace-nowrap px-2 py-0.5 rounded-md text-caption tabular-nums`,style:{color:"#fff",background:"rgba(10, 16, 22, 0.72)"},children:[(0,b.jsx)("span",{className:"font-semibold",children:e("timeFan.minutes",{count:a.left})}),(0,b.jsxs)("span",{className:"opacity-80",children:[" · ",a.distance,a.last&&a.at&&` \xb7 ${a.at}`]})]})},cP=({items:a,t:c,left:d})=>a.map((a,f)=>(0,b.jsx)(e.f,{position:a.position,zIndexRange:[5,0],style:{pointerEvents:"none"},children:(0,b.jsx)(cO,{it:a,rank:20+f,t:c,left:d})},a.min)),cQ=({y:a=.1,climb:d=!1})=>{let{scene:e,id:f}=(0,s.f)(),{t:j,i18n:l}=(0,h.f)(),n=(0,k.K)(cI),{heading:o,hasFix:p,step:r}=(0,cE.f)(),t=i.f,[u,v]=(0,c.useState)(null),[x,y]=(0,c.useState)(0),{boat:z,polar:A}=(0,cs.X)(),[B,C]=(0,c.useState)(A);B!==A&&(C(A),v(null)),(0,c.useEffect)(()=>{let a=d&&!(0,m.q)().moved;return a&&(0,m.F)(cH),()=>{a&&(0,m.r)()}},[]);let D=(0,c.useRef)(null);(0,c.useEffect)(()=>{let a=n["environment.wind.speedTrue"],b=n["navigation.headingTrue"]??o,c=n["navigation.speedOverGround"]??0,d=n["environment.wind.directionTrue"]??(Number.isFinite(n["environment.wind.angleTrueWater"])?b+n["environment.wind.angleTrueWater"]:void 0);D.current=A&&p&&Number.isFinite(a)&&a>.3&&Number.isFinite(d)?{tws:a,twd:d,sog:c,course:c>=cF.G?n["navigation.courseOverGroundTrue"]??b:b}:null},[n,o,p,A]);let E=(0,c.useRef)(),F=(0,c.useRef)(),G=(0,cF.Z)((0,cr.f)()),H=(0,ay.f)("timesAhead"),I=(0,c.useRef)({east:0,north:0}),J=(0,c.useRef)({reason:null,since:0,tick:0}),K=(0,c.useRef)({value:0,next:null});(0,c.useEffect)(()=>{K.current.next=null},[A]);let L=(0,c.useMemo)(()=>new g.Zg({uniforms:{uSlow:{value:new g.Es},uFair:{value:new g.Es},uFast:{value:new g.Es},uLine:{value:new g.Es},uEdge:{value:new g.Es("#081018")},uOpacity:{value:0},uScale:{value:t},uCourse:{value:new g.wq(0,1)}},vertexShader:cJ,fragmentShader:cK,transparent:!0,depthWrite:!1,side:g.Vs}),[t]);(0,c.useEffect)(()=>()=>L.dispose(),[L]),(0,c.useEffect)(()=>{let a=L.uniforms;a.uSlow.value.set(e.wakeBad),a.uFair.value.set(e.wakeFair),a.uFast.value.set(e.wakeGood),a.uLine.value.set("night"===f?"#ffc4b4":"#ffffff")},[L,e,f]);let M=(0,c.useMemo)(()=>u?((a,b)=>{let c=a.spokes.length,d=new Float32Array(41*c*3),e=new Float32Array(41*c),f=new Float32Array(41*c),h=new Float32Array(41*c),i=[],j=1.01*cF.W;for(let g=0;g<=40;g++){let k=g/40*j;a.spokes.forEach(({course:j,speed:l,noGo:m},n)=>{let o=g*c+n;d[3*o]=Math.sin(j)*l*k*b,d[3*o+1]=Math.cos(j)*l*k*b,e[o]=k/60,f[o]=l/a.fastest,h[o]=+!!m,g&&n&&i.push(o-c-1,o-c,o-1,o-1,o-c,o)})}let k=new g.ld;return k.setAttribute("position",new g.f5(d,3)),k.setAttribute("aMinutes",new g.f5(e,1)),k.setAttribute("aSpeed",new g.f5(f,1)),k.setAttribute("aNoGo",new g.f5(h,1)),k.setIndex(i),k})(u,t):null,[u,t]);(0,c.useEffect)(()=>()=>M?.dispose(),[M]),(0,q.f)(({camera:a},b)=>{let c=r(b);I.current={east:c.east,north:c.north};let d=J.current,e=K.current;if(d.tick+=b,d.tick>.5&&D.current){d.tick=0;let a={...D.current,east:c.east,north:c.north,time:(0,w.$)().getTime()},b=(0,cF.V)(e.next??u,a),f=performance.now();if(b!==d.reason&&(d.reason=b,d.since=f),b&&("first"===b||"reached"===b||"moved"===b||f-d.since>cF.P)){let b=(A?.upwind(a.tws*ct._)?.twa??42)*cG;e.next=(0,cF.H)(a,b=>(0,ct.u)(A,a.tws,b)??0,b),d.reason=null}}if(e.next?(e.value=Math.max(0,e.value-b/.7),0!==e.value&&u||(v(e.next),e.next=null)):u&&(e.value=Math.min(1,e.value+b/.7)),!E.current||!u)return;let f=c.east-u.east,g=c.north-u.north,h=u.fastest*cF.W*t,i=(0,cF.J)(h,a.position.length());E.current.scale.set(i,i,1),E.current.position.set(-f*t*i,-g*t*i,0),F.current?.scale.setScalar(h*i);let j=L.uniforms;j.uOpacity.value=e.value,j.uCourse.value.set(Math.sin(u.course),Math.cos(u.course))}),(0,c.useEffect)(()=>{let a=setInterval(()=>y(a=>a+1),5e3);return()=>clearInterval(a)},[]);let N=(0,c.useMemo)(()=>{if(!u)return[];let a=(0,cF.U)(u,I.current);return cF.Y.map(b=>{let c=(0,cF.K)(u,60*b),d=u.speed>0?Math.max(0,60*b-a/u.speed):0;return{min:b,position:[c.east*t,c.north*t,.5],left:Math.round(d/60),last:b===cF.Y[cF.Y.length-1],at:u.moving?new Date((0,w.$)().getTime()+1e3*d).toLocaleTimeString(l.language,{hour:"2-digit",minute:"2-digit"}):null,distance:`${Number((0,T.r)(Math.max(0,u.speed*b*60-a))).toFixed(1)} ${(0,T.X)()}`}})},[u,x,t,l.language]);return M?(0,b.jsxs)("group",{rotation:[0,o,0],position:[0,a,0],children:[(0,b.jsx)("group",{rotation:[-Math.PI/2,0,0],children:(0,b.jsxs)("group",{ref:E,children:[(0,b.jsx)("mesh",{geometry:M,material:L,renderOrder:4,frustumCulled:!1}),H&&(0,b.jsx)(cP,{items:N,t:j,left:(G?.turn??-1)>0})]})}),(0,b.jsx)("group",{ref:F,children:G&&(0,b.jsx)(cN,{...G,estimated:!!z?.polar?.estimated,color:e.target,t:j})})]}):null},cR=Math.PI/180,cS=[[1,"Alpheratz",0,8,23.3,1,29,5,26,2.06],[2,"Ankaa",0,26,17,-1,42,18,22,2.4],[3,"Schedar",0,40,30.4,1,56,32,14,2.24],[4,"Diphda",0,43,35.4,-1,17,59,12,2.04],[5,"Achernar",1,37,42.8,-1,57,14,12,.46],[6,"Hamal",2,7,10.4,1,23,27,45,2],[7,"Acamar",2,58,15.7,-1,40,18,17,2.88],[8,"Menkar",3,2,16.8,1,4,5,23,2.54],[9,"Mirfak",3,24,19.4,1,49,51,40,1.79],[10,"Aldebaran",4,35,55.2,1,16,30,33,.86],[11,"Rigel",5,14,32.3,-1,8,12,6,.13],[12,"Capella",5,16,41.4,1,45,59,53,.08],[13,"Bellatrix",5,25,7.9,1,6,20,59,1.64],[14,"Elnath",5,26,17.5,1,28,36,27,1.65],[15,"Alnilam",5,36,12.8,-1,1,12,7,1.69],[16,"Betelgeuse",5,55,10.3,1,7,24,25,.5],[17,"Canopus",6,23,57.1,-1,52,41,45,-.74],[18,"Sirius",6,45,8.9,-1,16,42,58,-1.46],[19,"Adhara",6,58,37.5,-1,28,58,20,1.5],[20,"Procyon",7,39,18.1,1,5,13,30,.34],[21,"Pollux",7,45,18.9,1,28,1,34,1.14],[22,"Avior",8,22,30.8,-1,59,30,35,1.86],[23,"Suhail",9,7,59.8,-1,43,25,57,2.21],[24,"Miaplacidus",9,13,12,-1,69,43,2,1.67],[25,"Alphard",9,27,35.2,-1,8,39,31,1.98],[26,"Regulus",10,8,22.3,1,11,58,2,1.4],[27,"Dubhe",11,3,43.7,1,61,45,3,1.79],[28,"Denebola",11,49,3.6,1,14,34,19,2.14],[29,"Gienah",12,15,48.4,-1,17,32,31,2.59],[30,"Acrux",12,26,35.9,-1,63,5,57,.76],[31,"Gacrux",12,31,10,-1,57,6,48,1.64],[32,"Alioth",12,54,1.7,1,55,57,35,1.77],[33,"Spica",13,25,11.6,-1,11,9,41,.97],[34,"Alkaid",13,47,32.4,1,49,18,48,1.86],[35,"Hadar",14,3,49.4,-1,60,22,23,.61],[36,"Menkent",14,6,40.9,-1,36,22,12,2.06],[37,"Arcturus",14,15,39.7,1,19,10,57,-.05],[38,"Rigil Kentaurus",14,39,36.5,-1,60,50,2,-.27],[39,"Zubenelgenubi",14,50,52.7,-1,16,2,30,2.75],[40,"Kochab",14,50,42.3,1,74,9,20,2.08],[41,"Alphecca",15,34,41.3,1,26,42,53,2.23],[42,"Antares",16,29,24.5,-1,26,25,55,1.09],[43,"Atria",16,48,39.9,-1,69,1,40,1.91],[44,"Sabik",17,10,22.7,-1,15,43,29,2.43],[45,"Shaula",17,33,36.5,-1,37,6,14,1.62],[46,"Rasalhague",17,34,56.1,1,12,33,36,2.07],[47,"Eltanin",17,56,36.4,1,51,29,20,2.23],[48,"Kaus Australis",18,24,10.3,-1,34,23,5,1.85],[49,"Vega",18,36,56.3,1,38,47,1,.03],[50,"Nunki",18,55,15.9,-1,26,17,48,2.05],[51,"Altair",19,50,47,1,8,52,6,.77],[52,"Peacock",20,25,38.9,-1,56,44,6,1.94],[53,"Deneb",20,41,25.9,1,45,16,49,1.25],[54,"Enif",21,44,11.2,1,9,52,30,2.39],[55,"Al Na'ir",22,8,14,-1,46,57,40,1.73],[56,"Fomalhaut",22,57,39,-1,29,37,20,1.16],[57,"Markab",23,4,45.7,1,15,12,19,2.48],[0,"Polaris",2,31,49.1,1,89,15,51,1.98]].map(([a,b,c,d,e,f,g,h,i,j])=>{let k=(c+d/60+e/3600)*15*cR,l=f*(g+h/60+i/3600)*cR;return{number:a,name:b,magnitude:j,j2000:[Math.cos(l)*Math.cos(k),Math.cos(l)*Math.sin(k),Math.sin(l)]}}),cT=(a,b,c)=>{let d,e;if(!Number.isFinite(a)||!Number.isFinite(b)||!(c instanceof Date))return null;let f=a*cR;return{lst:(e=(d=c.getTime()/864e5+2440587.5-2451545)/36525,((280.46061837+360.98564736629*d+387933e-9*e*e)%360+360)%360*cR+b*cR),sinLat:Math.sin(f),cosLat:Math.cos(f)}},cU=(a,b,c,{lst:d,sinLat:e,cosLat:f})=>{let g=Math.hypot(a,b,c)||1,h=d-Math.atan2(b,a),i=Math.hypot(a,b)/g,j=c/g,k=-i*Math.sin(h),l=j*f-i*Math.cos(h)*e,m=j*e+i*Math.cos(h)*f;return{altitude:Math.asin(Math.max(-1,Math.min(1,m)))/cR,azimuth:(Math.atan2(k,l)/cR+360)%360,enu:[k,l,m]}},cV=Math.PI/180,cW=a=>Math.sin(a*cV),cX=a=>Math.cos(a*cV),cY={sun:a=>({N:0,i:0,w:282.9404+470935e-10*a,a:1,e:.016709-1151e-12*a,M:356.047+.9856002585*a}),moon:a=>({N:125.1228-.0529538083*a,i:5.1454,w:318.0634+.1643573223*a,a:60.2666,e:.0549,M:115.3654+13.0649929509*a}),venus:a=>({N:76.6799+24659e-9*a,i:3.3946+275e-10*a,w:54.891+138374e-10*a,a:.72333,e:.006773-1302e-12*a,M:48.0052+1.6021302244*a}),mars:a=>({N:49.5574+211081e-10*a,i:1.8497-178e-10*a,w:286.5016+292961e-10*a,a:1.523688,e:.093405+2516e-12*a,M:18.6021+.5240207766*a}),jupiter:a=>({N:100.4542+276854e-10*a,i:1.303-1557e-10*a,w:273.8777+164505e-10*a,a:5.20256,e:.048498+4469e-12*a,M:19.895+.0830853001*a}),saturn:a=>({N:113.6634+23898e-9*a,i:2.4886-1081e-10*a,w:339.3939+297661e-10*a,a:9.55475,e:.055546-9499e-12*a,M:316.967+.0334442282*a})},cZ={venus:a=>-4.34+.013*a+42e-8*a*a*a,mars:a=>-1.51+.016*a,jupiter:a=>-9.25+.014*a,saturn:a=>-9+.044*a},c$=["venus","mars","jupiter","saturn"],c_=({N:a,i:b,w:c,a:d,e,M:f})=>{let g=(f%360+360)%360,h=g+e/cV*cW(g)*(1+e*cX(g));for(let a=0;a<8;a++){let a=(h-e/cV*cW(h)-g)/(1-e*cX(h));if(h-=a,1e-6>Math.abs(a))break}let i=d*(cX(h)-e),j=d*Math.sqrt(1-e*e)*cW(h),k=Math.atan2(j,i)/cV,l=Math.hypot(i,j),m=k+c;return[l*(cX(a)*cX(m)-cW(a)*cW(m)*cX(b)),l*(cW(a)*cX(m)+cX(a)*cW(m)*cX(b)),l*cW(m)*cW(b)]},c0=(a,b,c)=>[c*cX(a)*cX(b),c*cW(a)*cX(b),c*cW(b)],c1=([a,b,c])=>{let d=Math.hypot(a,b,c);return{lon:Math.atan2(b,a)/cV,lat:Math.asin(c/d)/cV,r:d}},c2=([a,b,c],d)=>[a,b*cX(d)-c*cW(d),b*cW(d)+c*cX(d)],c3=3600,c4=56,c5=c3*Math.tan(.7*Math.PI/180),c6=`
    attribute float aSize;
    attribute float aAlpha;
    varying float vAlpha;
    void main() {
        vAlpha = aAlpha;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize;
    }
`,c7=`
    uniform vec3 uColor;
    uniform float uOpacity;
    varying float vAlpha;
    void main() {
        // Round, soft-edged point
        float r = length(gl_PointCoord - 0.5) * 2.0;
        float a = smoothstep(1.0, 0.35, r) * vAlpha * uOpacity;
        if (a < 0.01) discard;
        gl_FragColor = vec4(uColor, a);
        #include <colorspace_fragment>
    }
`,c8=`
    varying vec3 vNormal;
    void main() {
        vNormal = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`,c9=`
    uniform vec3 uColor;
    uniform vec3 uSun;
    uniform float uOpacity;
    varying vec3 vNormal;
    void main() {
        float lit = smoothstep(-0.04, 0.12, dot(normalize(vNormal), uSun));
        gl_FragColor = vec4(uColor * mix(0.1, 1.0, lit), uOpacity * mix(0.35, 1.0, lit));
        #include <colorspace_fragment>
    }
`,da=a=>g.rB.smoothstep(a,-.5,6),db=([a,b,c],d=c3)=>[a*d,c*d,-b*d],dc=cS.length+c$.length,dd=()=>{let{t:a}=(0,h.f)(),{scene:d,id:e}=(0,s.f)(),{heading:f}=(0,l.U)(),i=(0,k.K)(["navigation.position"])["navigation.position"],j=Number.isFinite(i?.latitude)?Math.round(100*i.latitude)/100:null,m=Number.isFinite(i?.longitude)?Math.round(100*i.longitude)/100:null,[n,o]=(0,c.useState)(null);(0,c.useEffect)(()=>{let a=()=>{let a=(0,w.$)(),b=((a,b,c)=>{var d;let e,f,g,h,i,j,k,l,m,n,o=cT(a,b,c);if(!o)return null;let p=(d=(c.getTime()/864e5+2440587.5-2451545)/36525,f=(2306.2181*d+.30188*d*d+.017998*d*d*d)*(e=cR/3600),g=(2306.2181*d+1.09468*d*d+.018203*d*d*d)*e,h=(2004.3109*d-.42665*d*d-.041833*d*d*d)*e,i=Math.cos(f),j=Math.sin(f),k=Math.cos(g),l=Math.sin(g),[k*(m=Math.cos(h))*i-l*j,-k*m*j-l*i,-k*(n=Math.sin(h)),l*m*i+k*j,-l*m*j+k*i,-l*n,n*i,-n*j,m]);return cS.map(({number:a,name:b,magnitude:c,j2000:[d,e,f]})=>({number:a,name:b,magnitude:c,...cU(p[0]*d+p[1]*e+p[2]*f,p[3]*d+p[4]*e+p[5]*f,p[6]*d+p[7]*e+p[8]*f,o)}))})(j,m,a),c=((a,b,c)=>{let d=cT(a,b,c);if(!d)return null;let e=c.getTime()/864e5+2440587.5-2451543.5,f=23.4393-3563e-10*e,g=c_(cY.sun(e)),h=c2(g,f),i=c$.map(a=>{let b=((a,b)=>{let c=c_(cY[a](b));if("jupiter"!==a&&"saturn"!==a)return c;let d=cY.jupiter(b).M,e=cY.saturn(b).M,{lon:f,lat:g,r:h}=c1(c);return"jupiter"===a?f+=-.332*cW(2*d-5*e-67.6)-.056*cW(2*d-2*e+21)+.042*cW(3*d-5*e+21)-.036*cW(d-2*e)+.022*cX(d-e)+.023*cW(2*d-3*e+52)-.016*cW(d-5*e-69):(f+=.812*cW(2*d-5*e-67.6)-.229*cX(2*d-4*e-2)+.119*cW(d-2*e-3)+.046*cW(2*d-6*e-69)+.014*cW(d-3*e+32),g+=-.02*cX(2*d-4*e-2)+.018*cW(2*d-6*e-49)),c0(f,g,h)})(a,e),c=[b[0]+g[0],b[1]+g[1],b[2]+g[2]],h=Math.hypot(...b),i=Math.hypot(...c),j=Math.hypot(...g),k=Math.acos(Math.max(-1,Math.min(1,(h*h+i*i-j*j)/(2*h*i))))/cV,l=cZ[a](k)+5*Math.log10(h*i);if("saturn"===a){let{lon:a,lat:b}=c1(c),d=cW(28.06)*cX(b)*cW(a-169.51-382e-7*e)-cX(28.06)*cW(b);l+=-2.6*Math.abs(d)+1.2*d*d}return{name:a,magnitude:l,...cU(...c2(c,f),d)}}),[j,k,l]=c2((a=>{let b=cY.moon(a),c=cY.sun(a),{lon:d,lat:e,r:f}=c1(c_(b)),g=c.M,h=b.M,i=h+b.w+b.N-(g+c.w),j=h+b.w;return d+=-1.274*cW(h-2*i)+.658*cW(2*i)-.186*cW(g)-.059*cW(2*h-2*i)-.057*cW(h-2*i+g)+.053*cW(h+2*i)+.046*cW(2*i-g)+.041*cW(h-g)-.035*cW(i)-.031*cW(h+g)-.015*cW(2*j-2*i)+.011*cW(h-4*i),c0(d,e+=-.173*cW(j-2*i)-.055*cW(h-j-2*i)-.046*cW(h+j-2*i)+.033*cW(j+2*i)+.017*cW(2*h+j),f+=-.58*cX(h-2*i)-.46*cX(2*i))})(e),f),m=[j-d.cosLat*Math.cos(d.lst),k-d.cosLat*Math.sin(d.lst),l-d.sinLat],n=Math.acos(Math.max(-1,Math.min(1,(m[0]*h[0]+m[1]*h[1]+m[2]*h[2])/(Math.hypot(...m)*Math.hypot(...h)))));return{sun:cU(...h,d),moon:{illuminated:(1-Math.cos(n))/2,...cU(...m,d)},planets:i}})(j,m,a);o(b&&c?{stars:b,...c}:null)};a();let b=setInterval(a,6e4);return()=>clearInterval(b)},[j,m]);let p=n?n.sun.altitude:90,q="day"===e?0:1-g.rB.smoothstep(p,-8,-1),r=n?da(n.moon.altitude)*(1-.45*g.rB.smoothstep(p,-6,2)):0,t=(0,c.useMemo)(()=>{let a=new g.ld;return a.setAttribute("position",new g.f5(new Float32Array(3*dc),3)),a.setAttribute("aSize",new g.f5(new Float32Array(dc),1)),a.setAttribute("aAlpha",new g.f5(new Float32Array(dc),1)),a},[]),u=(0,c.useMemo)(()=>new g.Zg({uniforms:{uColor:{value:new g.Es},uOpacity:{value:1}},vertexShader:c6,fragmentShader:c7,transparent:!0,depthWrite:!1,fog:!1}),[]),v=(0,c.useMemo)(()=>new g.Zg({uniforms:{uColor:{value:new g.Es},uSun:{value:new g.cE(0,1,0)},uOpacity:{value:1}},vertexShader:c8,fragmentShader:c9,transparent:!0,depthWrite:!1,fog:!1}),[]);(0,c.useEffect)(()=>{if(!n)return;let a=t.attributes.position,b=t.attributes.aSize,c=t.attributes.aAlpha;[...n.stars,...n.planets].forEach(({enu:d,magnitude:e,altitude:f},h)=>{a.setXYZ(h,...db(d)),b.setX(h,g.rB.clamp(7.5-1.5*e,3.5,11)*Math.min(window.devicePixelRatio||1,2)),c.setX(h,g.rB.clamp(1.15-.2*e,.5,1)*da(f))}),a.needsUpdate=!0,b.needsUpdate=!0,c.needsUpdate=!0,t.computeBoundingSphere(),v.uniforms.uSun.value.set(...db(n.sun.enu,1)).normalize()},[t,v,n]),(0,c.useEffect)(()=>{u.uniforms.uColor.value.set(d.light),u.uniforms.uOpacity.value=q,v.uniforms.uColor.value.set(d.light),v.uniforms.uOpacity.value=r},[u,v,d.light,q,r]),(0,c.useEffect)(()=>()=>{t.dispose(),u.dispose(),v.dispose()},[t,u,v]);let x=(0,c.useMemo)(()=>{if(!n)return[];let b=n.stars.filter(a=>a.magnitude<=1&&a.altitude>=4).map(a=>({key:a.name,text:a.name,enu:a.enu,gap:.9})),c=n.planets.filter(a=>a.altitude>=4).map(b=>({key:b.name,text:a(`sky.${b.name}`),enu:b.enu,gap:1.1}));return[...b,...c]},[n,a]);if(!n)return null;let y=({key:a,text:c,enu:e,gap:f},g,h=c4)=>{let[i,j,k]=db(e);return(0,b.jsx)(bQ.f,{position:[i,j-h*f,k],children:(0,b.jsx)(bR.f,{fontSize:h,color:d.light,fillOpacity:.55*g,font:"fonts/Roboto-Bold.ttf",anchorX:"center",anchorY:"top",renderOrder:-2,"material-depthWrite":!1,"material-fog":!1,children:c})},a)};return(0,b.jsxs)("group",{rotation:[0,f,0],children:[q>.01&&(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("points",{geometry:t,material:u,renderOrder:-2,frustumCulled:!1}),x.map(a=>y(a,q))]}),r>.01&&(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("mesh",{position:db(n.moon.enu),material:v,renderOrder:-2,frustumCulled:!1,children:(0,b.jsx)("sphereGeometry",{args:[c5,32,16]})}),n.moon.altitude>=4&&y({key:"moon",text:a("sky.moon"),enu:n.moon.enu,gap:(c5+12)/c4},r)]})]})};var de=a.i(29288);let df="pi"===(0,u.Z)().id?200:320,dg=[4,1.35],dh=["environment.wind.speedTrue","environment.wind.directionTrue","navigation.speedThroughWater","navigation.speedOverGround","navigation.heave.range","navigation.heave.apparentFreqAvg","navigation.heave.apparentFreq"],di=`
    uniform float uTime;
    uniform float uAmp;
    uniform float uDir;
    uniform float uWaveLength;
    uniform float uChop;
    uniform vec2 uOffset;
    uniform float uHeave;
`,dj=`
    ${di}
    varying vec3 vPos;
    varying vec3 vNormalW;
    varying vec2 vSea;
    varying float vHeight;
    varying float vJacobian;
    varying float vDist;

    #define NW 6
    const float WL[NW] = float[NW](1.0, 0.74, 0.58, 0.45, 0.36, 0.29);
    const float WA[NW] = float[NW](0.46, 0.30, 0.22, 0.15, 0.11, 0.08);
    const float WD[NW] = float[NW](0.0, 0.43, -0.37, 0.86, -0.74, 0.18);
    const float WP[NW] = float[NW](0.0, 1.7, 4.1, 2.3, 5.2, 0.9);

    // Grid spacing around this vertex (the grid is warped x' = R\xb7(0.05\xb7u + 0.95\xb7u\xb3)):
    // a wave shorter than ~4 vertices cannot be drawn, it only shimmers
    float gSpacing;

    void wave(vec2 p, float angle, float L, float a, float steep, float phase,
              inout vec3 disp, inout vec3 dDx, inout vec3 dDy) {
        a *= 1.0 - smoothstep(0.3, 0.6, gSpacing / L);
        vec2 d = vec2(sin(angle), cos(angle));
        float k = 6.2831853 / L;
        float c = sqrt(9.81 * 0.70 / k);
        float f = k * (dot(d, p) - c * uTime) + phase;
        float q = clamp(steep / (k * a * float(NW) + 1e-4), 0.0, 1.0);
        float s = sin(f);
        float co = cos(f);
        disp += vec3(d.x * q * a * co, d.y * q * a * co, a * s);
        // Partial derivatives of the displaced surface (x, y, z) along x and y
        dDx += vec3(-q * d.x * d.x * k * a * s, -q * d.x * d.y * k * a * s, d.x * k * a * co);
        dDy += vec3(-q * d.x * d.y * k * a * s, -q * d.y * d.y * k * a * s, d.y * k * a * co);
    }

    void main() {
        vec2 local = position.xy;
        vec2 sea = local + uOffset;
        float dist = length(local);
        // Calmer far away (clean horizon) and under the hull, which does not heave
        float fade = (1.0 - smoothstep(900.0, 2200.0, dist)) * mix(0.4, 1.0, smoothstep(3.0, 16.0, dist));
        vec2 gu = pow(abs(local) / 2280.0, vec2(1.0 / 3.0));
        float gmax = max(gu.x, gu.y);
        gSpacing = ${(4800/df).toFixed(4)} * (0.05 + 2.85 * gmax * gmax);
        vec3 disp = vec3(0.0);
        vec3 dDx = vec3(0.0);
        vec3 dDy = vec3(0.0);
        for (int i = 0; i < NW; i++) {
            wave(sea, uDir + WD[i], uWaveLength * WL[i], uAmp * WA[i], uChop, WP[i], disp, dDx, dDy);
        }
        // Long swell, from a little off the wind
        wave(sea, uDir + 0.55, 70.0 * 0.70, 0.16 * 0.70, 0.2, 0.0, disp, dDx, dDy);
        disp *= fade;
        dDx *= fade;
        dDy *= fade;
        vec3 tx = vec3(1.0, 0.0, 0.0) + dDx;
        vec3 ty = vec3(0.0, 1.0, 0.0) + dDy;
        vNormalW = normalize(cross(tx, ty));
        // Horizontal compression: below ~0.6 the crest is about to break
        vJacobian = (1.0 + dDx.x) * (1.0 + dDy.y) - dDx.y * dDy.x;
        vHeight = disp.z / max(uAmp, 1e-3);
        vSea = sea + disp.xy;
        vDist = dist;
        // The water around the hull rises and falls with the boat (heave)
        vPos = vec3(local + disp.xy, disp.z + uHeave * (1.0 - smoothstep(6.0, 40.0, dist)));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(vPos, 1.0);
    }
`,dk=`
    uniform vec3 uZenith;
    uniform vec3 uHorizon;
    uniform vec3 uSunDir;
    uniform float uSunI;
    // Sky radiance in a direction (z up): horizon haze to zenith, a soft sun
    vec3 skyColor(vec3 d) {
        float up = clamp(d.z, 0.0, 1.0);
        vec3 c = mix(uHorizon, uZenith, pow(up, 0.45));
        float s = max(dot(d, uSunDir), 0.0);
        c += uSunI * (pow(s, 6.0) * 0.18 + pow(s, 120.0) * 0.6) * vec3(1.0, 0.94, 0.82);
        return c;
    }
`,dl=`
    uniform sampler2D uNoise;
    // Sin-free hash (Dave Hoskins): sin() of large arguments loses float
    // precision on the GPU and the noise falls apart into blocks far from
    // the session origin. Lattice wrapped to keep the inputs small.
    float hash(vec2 p) {
        vec3 p3 = fract(vec3(mod(p, 1024.0).xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
    }
    float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
    }
    // Four octaves of value noise, computed once into a tiling texture
    // (seaNoise.js): the sea asks for it eight times per pixel
    float fbm(vec2 p) {
        return texture2D(uNoise, p / NOISE_PERIOD).r;
    }
`,dm=`
    ${di}
    ${dk}
    ${dl}
    uniform vec3 uCam;
    uniform vec3 uDeep;
    uniform vec3 uScatter;
    uniform vec3 uFoamColor;
    uniform float uWind;
    uniform float uFog;
    uniform vec4 uTrail[32];
    uniform float uTrailReach;
    uniform vec4 uTrailBox;
    uniform vec2 uBow;
    uniform float uSpeed;
    uniform vec2 uHull;
    uniform float uOcclude;
    varying vec3 vPos;
    varying vec3 vNormalW;
    varying vec2 vSea;
    varying float vHeight;
    varying float vJacobian;
    varying float vDist;

    // Foam left by the hull: a turbulent band along our real track that
    // widens and fades with age, the two Kelvin arms (19.5\xb0) and the bow wave
    float wakeFoam(vec2 p) {
        float moving = smoothstep(0.3, 1.6, uSpeed);
        if (moving <= 0.0 || length(p) > uTrailReach) return 0.0;
        // Boat frame: x ahead, y to port
        vec2 side = vec2(-uBow.y, uBow.x);
        float ahead = dot(p, uBow);
        float lat = dot(p, side);
        float best = 1e6;
        float age = 0.0;
        // The search along the track only where the track is
        bool onTrack = all(greaterThan(p, uTrailBox.xy)) && all(lessThan(p, uTrailBox.zw));
        if (onTrack) for (int i = 0; i < TRAIL_SEGMENTS; i++) {
            vec4 a = uTrail[i];
            vec4 b = uTrail[i + 1];
            if (b.z < 0.0) break;
            vec2 ab = b.xy - a.xy;
            float t = clamp(dot(p - a.xy, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
            float d = length(p - a.xy - ab * t);
            if (d < best) { best = d; age = mix(a.z, b.z, t); }
        }
        float width = uHull.y * 0.55 + age * 0.12;
        float grain = fbm(vSea * 1.3 + vec2(0.0, uTime * 0.2));
        float band = (1.0 - smoothstep(width * 0.35, width, best)) * exp(-age / 22.0);
        band *= 0.45 + 0.75 * grain;

        float behind = -ahead - uHull.x * 0.6;
        float arms = 0.0;
        if (behind > 0.0) {
            float off = abs(abs(lat) - uHull.y * 0.7 - behind * 0.354);
            float w = 0.2 + behind * 0.02;
            arms = (1.0 - smoothstep(0.0, w, off)) * exp(-behind / (10.0 + uSpeed * 5.0));
            // Broken, lacy foam rather than a painted line
            arms *= smoothstep(0.42, 0.75, fbm(vSea * 2.4 - vec2(uTime * 0.3))) * 0.7;
        }
        // Bow wave and the water pushed along the topsides
        float e = length(vec2(ahead / uHull.x, lat / uHull.y));
        float hug = smoothstep(1.45, 1.0, e) * smoothstep(0.92, 1.05, e) * (0.35 + 0.65 * smoothstep(-0.6, 0.9, ahead / uHull.x));
        hug *= 0.5 + 0.7 * fbm(vSea * 3.0 + vec2(uTime * 0.5));
        return clamp((band + arms + hug * 0.9) * moving, 0.0, 1.0);
    }

    void main() {
        // Seen through the water: only the hull's underwater part gets this pass
        vec2 bowP = vec2(dot(vPos.xy, uBow), dot(vPos.xy, vec2(-uBow.y, uBow.x)));
        float inHull = length(bowP / uHull);
        if (uOcclude > 0.5 && inHull > 1.02) discard;

        // Short wind waves and ripples, in the normal only, faded with distance
        // and wherever a pixel spans too much sea to show them (they would
        // sparkle from one frame to the next near the horizon)
        float footprint = length(fwidth(vSea));
        float detail = (1.0 - smoothstep(30.0, 260.0, vDist)) * (0.5 + 0.5 * uWind);
        vec2 grad = vec2(0.0);
        for (int i = 0; i < RIPPLES; i++) {
            float fi = float(i);
            float ang = uDir + (hash(vec2(fi, 3.7)) - 0.5) * 2.2;
            vec2 d = vec2(sin(ang), cos(ang));
            float L = uWaveLength * (0.22 - fi * 0.028);
            float k = 6.2831853 / L;
            float f = k * (dot(d, vSea) - sqrt(9.81 * 0.70 / k) * uTime) + fi * 1.9;
            grad += d * cos(f) * 0.07 * (1.0 - smoothstep(0.15, 0.4, footprint / L));
        }
        // Capillary texture: soft noise drifting downwind (wide finite
        // differences, so no value-noise cells show in the sun glitter),
        // faded out before it would alias into stripes
        vec2 drift = vec2(sin(uDir), cos(uDir)) * uTime * 0.6;
        mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
        vec2 q = rot * (vSea * 0.7) - drift;
        float e1 = fbm(q);
        float e2 = fbm(q + vec2(0.35, 0.0));
        float e3 = fbm(q + vec2(0.0, 0.35));
        grad += vec2(e2 - e1, e3 - e1) * 0.45 * (0.3 + 0.7 * uWind) * (1.0 - smoothstep(15.0, 90.0, vDist)) * (1.0 - smoothstep(0.12, 0.5, footprint));
        vec3 n = normalize(vNormalW - vec3(grad * detail, 0.0));

        vec3 v = normalize(uCam - vPos);
        float ndv = max(dot(n, v), 0.0);
        float fresnel = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);
        vec3 r = reflect(-v, n);
        r.z = abs(r.z);
        vec3 refl = skyColor(r);

        // Water body: deep colour, light scattered through the crests (more
        // when looking towards the sun), slopes facing the sky a little lighter
        float h = clamp(vHeight * 0.5 + 0.5, 0.0, 1.0);
        vec2 look = normalize(-v.xy + 1e-5);
        vec2 sunH = normalize(uSunDir.xy + 1e-5);
        float towardSun = pow(clamp(dot(look, sunH) * 0.5 + 0.5, 0.0, 1.0), 3.0);
        float sss = h * h * (0.45 + 0.75 * towardSun) * (0.35 + 0.65 * uSunI);
        vec3 body = mix(uDeep, uScatter, clamp(sss, 0.0, 1.0));
        float diffuse = max(dot(n, uSunDir), 0.0);
        body *= 0.78 + 0.22 * n.z + 0.18 * diffuse * uSunI;
        vec3 color = mix(body, refl, fresnel);

        // Sun glitter: a sharp core and a broad sheen
        vec3 hv = normalize(uSunDir + v);
        float nh = max(dot(n, hv), 0.0);
        float spec = pow(nh, 500.0) * 2.2 + pow(nh, 70.0) * 0.18;
        color += uSunI * step(0.0, uSunDir.z) * spec * vec3(1.0, 0.95, 0.86);

        // White water: breaking crests from the wind, foam patches, our wake
        float grain = fbm(vSea * 0.55 + vec2(uTime * 0.05, 0.0));
        float streak = fbm(vec2(dot(vSea, vec2(cos(uDir), -sin(uDir))) * 0.35, dot(vSea, vec2(sin(uDir), cos(uDir))) * 0.06));
        float crest = smoothstep(0.82, 0.38, vJacobian) * smoothstep(-0.1, 0.6, vHeight);
        float caps = crest * smoothstep(0.35, 0.8, grain + crest * 0.45) * uWind;
        caps += smoothstep(0.66, 0.9, streak) * 0.18 * uWind * uWind * (1.0 - smoothstep(60.0, 250.0, vDist));
        float foam = clamp(caps * (1.0 - smoothstep(300.0, 900.0, vDist)) + wakeFoam(vPos.xy), 0.0, 1.0);
        vec3 foamLit = uFoamColor * (0.82 + 0.18 * diffuse * uSunI);
        color = mix(color, foamLit, foam);

        // Aerial perspective: the sea dissolves into the horizon haze
        float fog = 1.0 - exp(-pow(vDist * uFog, 1.4));
        vec3 haze = skyColor(normalize(vec3(normalize(vPos.xy - uCam.xy + 1e-4), 0.02)));
        color = mix(color, haze, clamp(fog, 0.0, 1.0));

        gl_FragColor = vec4(color, uOcclude > 0.5 ? 0.72 : 1.0);
        #include <colorspace_fragment>
    }
`,dn=`
    varying vec3 vDir;
    void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`,dp=`
    ${dk}
    uniform vec3 uDeep;
    varying vec3 vDir;
    void main() {
        // World is y up; the shared sky function is z up
        vec3 d = normalize(vec3(vDir.x, -vDir.z, vDir.y));
        vec3 color = skyColor(d);
        // Below the horizon (seen only past the sea's edge): the sea's own tone
        color = mix(color, mix(uHorizon, uDeep, 0.35), smoothstep(0.0, -0.06, d.z));
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
    }
`,dq=new g.cE,dr=()=>{let a=(0,k.K)(["navigation.position"])["navigation.position"],[b,d]=(0,c.useState)(()=>({dir:new g.cE(.3,.6,.5).normalize(),intensity:1}));return(0,c.useEffect)(()=>{let b=()=>{let b=(0,v.X)(a?.latitude,a?.longitude,(0,w.$)()),c=b?b.elevation:35,e=(b?b.azimuth:200)*Math.PI/180,f=Math.max(c,4)*Math.PI/180;d({dir:new g.cE(Math.sin(e)*Math.cos(f),Math.cos(e)*Math.cos(f),Math.sin(f)).normalize(),intensity:g.rB.smoothstep(c,-6,6)})};b();let c=setInterval(b,6e4);return()=>clearInterval(c)},[a?.latitude,a?.longitude]),b},ds=()=>{let{scene:a,id:d}=(0,s.f)(),{heading:e}=(0,l.U)(),f=dr(),h=(0,c.useMemo)(()=>({uZenith:{value:new g.Es},uHorizon:{value:new g.Es},uDeep:{value:new g.Es},uSunDir:{value:new g.cE},uSunI:{value:1}}),[]),i=(0,c.useMemo)(()=>new g.Zg({uniforms:h,vertexShader:dn,fragmentShader:dp,side:g.tw,depthWrite:!1,fog:!1}),[h]);return(0,c.useEffect)(()=>{h.uZenith.value.set(a.skyZenith),h.uHorizon.value.set(a.skyHorizon),h.uDeep.value.set(a.sea)},[h,a]),(0,q.f)(()=>{let{x:a,y:b,z:c}=f.dir,g=Math.cos(e),i=Math.sin(e);h.uSunDir.value.set(a*g-b*i,-(-a*i-b*g),c).normalize(),h.uSunI.value=f.intensity*("day"===d?1:.06)}),(0,c.useEffect)(()=>()=>i.dispose(),[i]),(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("mesh",{material:i,renderOrder:-3,frustumCulled:!1,children:(0,b.jsx)("sphereGeometry",{args:[3800,48,24]})}),(0,b.jsx)(dd,{})]})},dt=({y:a=-.3})=>{let{scene:d,id:e}=(0,s.f)(),{heading:f,offset:h}=(0,l.U)(),i=(0,k.K)(dh),j=i["environment.wind.speedTrue"],m=i["environment.wind.directionTrue"],n=i["navigation.speedThroughWater"]??i["navigation.speedOverGround"],o=i["navigation.heave.range"],p=i["navigation.heave.apparentFreqAvg"]??i["navigation.heave.apparentFreq"],r=(0,de.f)(),t=dr(),v=(0,c.useRef)(),w=(0,c.useRef)([]),x=(0,c.useMemo)(()=>({uTime:{value:0},uAmp:{value:.3},uDir:{value:0},uWaveLength:{value:15},uChop:{value:.6},uOffset:{value:new g.wq},uHeave:{value:0},uCam:{value:new g.cE},uSunDir:{value:new g.cE(.3,.6,.5).normalize()},uSunI:{value:1},uZenith:{value:new g.Es},uHorizon:{value:new g.Es},uDeep:{value:new g.Es},uScatter:{value:new g.Es},uFoamColor:{value:new g.Es},uWind:{value:.3},uFog:{value:1/2600},uTrail:{value:Array.from({length:32},()=>new g.$i(0,0,-1,0))},uTrailReach:{value:0},uBow:{value:new g.wq(0,1)},uSpeed:{value:0},uHull:{value:new g.wq(...dg)},uOcclude:{value:0},uNoise:{value:(0,aP.N)()},uTrailBox:{value:new g.$i}}),[]),y=(0,c.useMemo)(()=>{let a;return a="pi"===(0,u.Z)().id,{NOISE_PERIOD:`${aP.t}.0`,RIPPLES:a?3:6,TRAIL_SEGMENTS:a?12:31}},[]),z=(0,c.useMemo)(()=>new g.Zg({uniforms:x,defines:y,vertexShader:dj,fragmentShader:dm,depthWrite:!1}),[x,y]),A=(0,c.useMemo)(()=>new g.Zg({uniforms:{...x,uOcclude:{value:1}},defines:y,vertexShader:dj,fragmentShader:dm,transparent:!0,depthWrite:!1}),[x,y]),B="day"===e?1:.06;(0,c.useEffect)(()=>{x.uDeep.value.set(d.sea),x.uScatter.value.set(d.seaScatter),x.uFoamColor.value.set(d.seaFoam),x.uZenith.value.set(d.skyZenith),x.uHorizon.value.set(d.skyHorizon)},[x,d]),(0,c.useEffect)(()=>{let a=Number.isFinite(j)?j:4,b=Number.isFinite(o)&&o>0,c=Number.isFinite(p)&&p>.03&&p<2,d=b?Math.min(o,6):Math.min(.21*a*a/9.81,2.5),e=c?9.81/(2*Math.PI*p*p):.5*a*a;x.uAmp.value=.7*Math.max(.15,d),x.uChop.value=.4+.5*g.rB.smoothstep(a,3,13),x.uWaveLength.value=.7*Math.min(c?150:55,Math.max(6,e)),x.uWind.value=g.rB.smoothstep(a,3.5,13),x.uDir.value=Number.isFinite(m)?m+Math.PI:Math.PI},[x,j,m,o,p]);let C=(0,c.useRef)({x:0,y:0,at:0,init:!1}),D=(0,c.useRef)({x:0,y:0});(0,c.useEffect)(()=>{C.current={x:.7*h.x,y:.7*h.y,at:performance.now()/1e3,init:!0}},[h]),(0,q.f)((a,b)=>{let c=v.current;if(!c)return;let d=Math.min(b,.1);x.uTime.value+=d;let e=Number.isFinite(n)?n:0,g=Math.sin(f)*e*.7,h=Math.cos(f)*e*.7,i=C.current,j=D.current;if(i.init){let a=Math.min(3,performance.now()/1e3-i.at),b=i.x+g*a,c=i.y+h*a;Math.hypot(b-j.x,c-j.y)>40&&(j.x=b,j.y=c),j.x+=g*d+(b-j.x-g*d)*Math.min(1,3*d),j.y+=h*d+(c-j.y-h*d)*Math.min(1,3*d)}x.uOffset.value.set(j.x,j.y),x.uHeave.value=.7*r.current,c.updateWorldMatrix(!0,!1),x.uCam.value.copy(c.worldToLocal(dq.copy(a.camera.position))),x.uSunDir.value.copy(t.dir),x.uSunI.value=t.intensity*B;let k=a.clock.elapsedTime,l=w.current,m=l[0];m&&Math.hypot(j.x-m.x,j.y-m.y)>60&&(l.length=0),(!l[0]||Math.hypot(j.x-l[0].x,j.y-l[0].y)>1.5)&&(l.unshift({x:j.x,y:j.y,t:k}),l.length>36&&(l.length=36)),x.uSpeed.value=e,x.uBow.value.set(Math.sin(f),Math.cos(f));let o=.85*dg[0],p=x.uTrail.value;p[0].set(-Math.sin(f)*o,-Math.cos(f)*o,0,0);let q=1,s=o;for(let a of l){if(q>=32)break;let b=a.x-j.x,c=a.y-j.y;Math.hypot(b,c)<=o+.5||(p[q++].set(b,c,k-a.t,0),s=Math.max(s,Math.hypot(b,c)))}for(;q<32;q++)p[q].set(0,0,-1,0);x.uTrailReach.value=s+60;let u=x.uTrailBox.value.set(1/0,1/0,-1/0,-1/0);for(let a of p){if(a.z<0)break;let b=.55*dg[1]+.12*a.z+.5;u.set(Math.min(u.x,a.x-b),Math.min(u.y,a.y-b),Math.max(u.z,a.x+b),Math.max(u.w,a.y+b))}}),(0,c.useEffect)(()=>()=>{z.dispose(),A.dispose()},[z,A]);let E=(0,c.useMemo)(()=>{let a=new g.CQ(2,2,df,df),b=a.attributes.position,c=a=>2400*(.05*a+.95*a*a*a);for(let a=0;a<b.count;a++)b.setXY(a,c(b.getX(a)),c(b.getY(a)));return a},[]),F=(0,c.useMemo)(()=>new g.CQ(2.4*dg[0],2.4*dg[0],48,48),[]);return(0,c.useEffect)(()=>()=>{E.dispose(),F.dispose()},[E,F]),(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(ds,{}),(0,b.jsxs)("group",{rotation:[0,f,0],position:[0,a,0],children:[(0,b.jsx)("mesh",{ref:v,rotation:[-Math.PI/2,0,0],geometry:E,material:z,renderOrder:-1,frustumCulled:!1}),(0,b.jsx)("mesh",{rotation:[-Math.PI/2,0,0],geometry:F,material:A,renderOrder:10,frustumCulled:!1})]})]})};var du=a.i(15126),dv=a.i(78311),dw=a.i(58312),dx=a.i(18032),dy=a.i(54735);let dz=({y:a=0})=>{let{field:d,hour:e,top:f,lat:h,lon:j}=(0,dy.G)(),{heading:k}=(0,l.U)(),m=i.f,n=bB.default.get("currentColorMap")||dy.N,o=(0,c.useRef)(),p=(0,c.useMemo)(()=>new g.cE,[]),[r,s]=(0,c.useState)([]),t=(0,c.useRef)(1);return((0,q.f)(({camera:a,gl:b},c)=>{t.current+=c;let g=o.current;if(t.current<1||!d||!g||!Number.isFinite(h))return;t.current=0;let i=(j-d.origin.lon)*Math.PI/180*6371e3*Math.cos(d.origin.lat*Math.PI/180),k=(h-d.origin.lat)*Math.PI/180*6371e3;g.updateWorldMatrix(!0,!1);let l=g.worldToLocal(p.copy(a.position)),q=(0,dy.K)({field:d,hour:e,top:f,mapName:n,refE:i,refN:k,scale:m,radius:1500,z:.3,onScreen:(0,dx.z)(g,a,b.domElement),cx:i+l.x/m,cy:k+l.y/m,heightM:Math.max(5,l.z/m)});s(a=>(0,dx.X)(a,q)?a:q)}),d)?(0,b.jsx)("group",{rotation:[0,k,0],position:[0,a,0],children:(0,b.jsxs)("group",{ref:o,rotation:[-Math.PI/2,0,0],children:[(0,b.jsx)(dw.f,{field:d,hour:e,top:f,lat:h,lon:j}),(0,b.jsx)(dv.f,{items:r,width:dy.F,screen:1})]})}):null};var dA=a.i(71415),dB=a.i(71029),dC=a.i(58259),dD=a.i(6773);let dE=({color:a})=>{let d=(0,c.useRef)();return(0,q.f)(({clock:a})=>{d.current&&(d.current.position.y=.15*Math.sin(1.6*a.elapsedTime),d.current.rotation.z=.12*Math.sin(1.1*a.elapsedTime))}),(0,b.jsxs)("group",{ref:d,scale:1.6,children:[(0,b.jsxs)("mesh",{position:[0,.15,0],children:[(0,b.jsx)("capsuleGeometry",{args:[.32,.35,6,12]}),(0,b.jsx)("meshStandardMaterial",{color:a,roughness:.6})]}),(0,b.jsxs)("mesh",{position:[0,.85,0],children:[(0,b.jsx)("sphereGeometry",{args:[.22,16,12]}),(0,b.jsx)("meshStandardMaterial",{color:"#e9c8a8",roughness:.7})]}),(0,b.jsxs)("mesh",{position:[.32,.95,0],rotation:[0,0,-.35],children:[(0,b.jsx)("capsuleGeometry",{args:[.08,.55,4,8]}),(0,b.jsx)("meshStandardMaterial",{color:a,roughness:.6})]})]})},dF=()=>{let{t:a}=(0,h.f)(),{scene:d}=(0,s.f)(),e=(0,dB.S)(),f=(0,k.$)("navigation.position"),g=(0,dC.b)(),[j,m]=(0,c.useState)(()=>(0,w.$)().getTime());(0,c.useEffect)(()=>{let a=setInterval(()=>m((0,w.$)().getTime()),1e3);return()=>clearInterval(a)},[]);let n=i.f,{heading:o}=(0,l.U)();return e.length&&Number.isFinite(f?.latitude)?(0,b.jsx)("group",{rotation:[0,o,0],children:e.filter(a=>Number.isFinite(a.position?.latitude)).map(c=>{let e,h=Math.max(0,(j-((0,dD.d)(c.createdAt)||j))/1e3),i={east:((e=c.position).longitude-f.longitude)*Math.PI/180*6371e3*Math.cos(f.latitude*Math.PI/180),north:(e.latitude-f.latitude)*Math.PI/180*6371e3},k=g(c)??{east:0,north:0,ve:0,vn:0},l={east:i.east+k.east,north:i.north+k.north},m={east:l.east+10*k.ve*60,north:l.north+10*k.vn*60},o=(a,b=.3)=>[a.east*n,b,-a.north*n],p=Math.hypot(l.east,l.north),q=Math.floor(h/60),r=Math.floor(h%60);return(0,b.jsxs)("group",{children:[(0,b.jsxs)("mesh",{position:o(i,.2),rotation:[-Math.PI/2,0,0],children:[(0,b.jsx)("ringGeometry",{args:[1.6,2.2,32]}),(0,b.jsx)("meshBasicMaterial",{color:d.vesselDanger,transparent:!0,opacity:.7,depthWrite:!1})]}),(0,b.jsx)(bK.f,{points:[o(i),o(l)],color:d.vesselDanger,lineWidth:2.5}),(0,b.jsx)(bK.f,{points:[o(l),o(m)],color:d.vesselDanger,lineWidth:1.5,dashed:!0,dashSize:1.5,gapSize:1.2,transparent:!0,opacity:.7}),(0,b.jsx)(bK.f,{points:[[0,.3,0],o(l)],color:d.compass,lineWidth:1.2,dashed:!0,dashSize:2,gapSize:2,transparent:!0,opacity:.6}),(0,b.jsxs)("group",{position:o(l,0),children:[(0,b.jsx)(dE,{color:"#ff7a00"}),(0,b.jsxs)("mesh",{position:[0,.05,0],rotation:[-Math.PI/2,0,0],children:[(0,b.jsx)("ringGeometry",{args:[2.4,2.9,32]}),(0,b.jsx)("meshBasicMaterial",{color:d.vesselDanger,transparent:!0,opacity:.9,depthWrite:!1})]}),(0,b.jsx)(bQ.f,{position:[0,4.2,0],children:(0,b.jsx)(bR.f,{fontSize:1.6,color:d.vesselDanger,anchorX:"center",anchorY:"bottom",font:"fonts/Roboto-Bold.ttf",outlineWidth:.12,outlineColor:d.background,children:`${a("mob.short","MOB")} \xb7 ${q}:${String(r).padStart(2,"0")} \xb7 ${Math.round(p)} m`})})]})]},c.path)})}):null};var dG=a.i(73919);let dH=()=>((0,q.f)(({camera:a})=>{let b=Math.max(5,.05*a.position.length());Math.abs(b-a.near)>.1*a.near&&(a.near=b,a.updateProjectionMatrix())}),null);var dI=a.i(20440);let dJ=(0,cv.Y)("bearingTrue","distance"),dK=`
    varying vec2 vUv;
    void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`,dL=`
    uniform vec3 uColor;
    uniform vec3 uGlow;
    uniform float uLength;
    uniform float uTime;
    uniform float uChevronZone;
    varying vec2 vUv;

    void main() {
        float along = vUv.y * uLength;
        float across = abs(vUv.x - 0.5) * 2.0;

        // Soft edges and a fade towards the far end
        float edge = 1.0 - smoothstep(0.75, 1.0, across);
        float farFade = 1.0 - smoothstep(0.55, 1.0, vUv.y);
        float alpha = 0.32 * edge * farFade;

        // Chevrons streaming forward near the bow
        // "+ across": the chevron tips point along the route, towards the waypoint
        float chevronCoord = along * 0.35 + across * 1.2 - uTime * 1.6;
        float chevron = smoothstep(0.55, 0.62, fract(chevronCoord)) * (1.0 - smoothstep(0.82, 0.9, fract(chevronCoord)));
        float zone = 1.0 - smoothstep(uChevronZone * 0.6, uChevronZone, along);
        vec3 color = mix(uColor, uGlow, chevron * zone);
        alpha += chevron * zone * 0.45 * edge;

        // Bright rim lines along both edges
        alpha += smoothstep(0.86, 0.94, across) * (1.0 - smoothstep(0.94, 1.0, across)) * 0.35 * farFade;

        gl_FragColor = vec4(color, alpha);

        #include <colorspace_fragment>
    }
`,dM=({y:a=-.2})=>{let{scene:d}=(0,s.f)(),{heading:e}=(0,l.U)(),f=(0,k.K)(dJ),h=(0,cv.b)(f,"bearingTrue"),j=(0,cv.b)(f,"distance"),m=i.f,n=Number.isFinite(j)?Math.min(j*m,1600):0,o=Number.isFinite(j)&&j*m<=1600,p=(0,c.useMemo)(()=>new g.Zg({uniforms:{uColor:{value:new g.Es},uGlow:{value:new g.Es},uLength:{value:1},uTime:{value:0},uChevronZone:{value:45}},vertexShader:dK,fragmentShader:dL,transparent:!0,depthWrite:!1}),[]);return((0,c.useEffect)(()=>{p.uniforms.uColor.value.set(d.route),p.uniforms.uGlow.value.set(d.routeGlow)},[p,d]),(0,c.useEffect)(()=>{p.uniforms.uLength.value=Math.max(n,1)},[p,n]),(0,c.useEffect)(()=>()=>p.dispose(),[p]),(0,q.f)((a,b)=>{p.uniforms.uTime.value+=b}),!Number.isFinite(h)||n<1)?null:(0,b.jsx)("group",{rotation:[0,e,0],position:[0,a,0],children:(0,b.jsxs)("group",{rotation:[0,-h,0],children:[(0,b.jsx)("mesh",{position:[0,0,-n/2],rotation:[-Math.PI/2,0,0],material:p,renderOrder:1,children:(0,b.jsx)("planeGeometry",{args:[3.2,n,1,1]})}),o&&(0,b.jsxs)("group",{position:[0,0,-n],children:[(0,b.jsxs)("mesh",{position:[0,4,0],children:[(0,b.jsx)("cylinderGeometry",{args:[.12,.12,8,8]}),(0,b.jsx)("meshBasicMaterial",{color:d.route})]}),(0,b.jsxs)("mesh",{position:[0,8.6,0],children:[(0,b.jsx)("sphereGeometry",{args:[.9,16,16]}),(0,b.jsx)("meshBasicMaterial",{color:d.route})]}),(0,b.jsxs)("mesh",{rotation:[-Math.PI/2,0,0],position:[0,.05,0],children:[(0,b.jsx)("ringGeometry",{args:[2.4,3.2,40]}),(0,b.jsx)("meshBasicMaterial",{color:d.route,transparent:!0,opacity:.7,depthWrite:!1})]})]})]})})},dN=(a,b,c)=>Number.isFinite(a)?a<.8?c.copy(b.bad):a<.95?c.copy(b.fair):c.copy(b.good):c.copy(b.foam),dO=({y:a=-.25})=>{let{scene:d}=(0,s.f)(),{heading:e,offset:f}=(0,l.U)(),{ratio:h}=(0,cr.f)(),j=(0,c.useRef)([]),k=(0,c.useRef)(0),m=i.f,n=(0,c.useMemo)(()=>({good:new g.Es(d.wakeGood),fair:new g.Es(d.wakeFair),bad:new g.Es(d.wakeBad),foam:new g.Es(d.wakeFoam)}),[d]),o=(0,c.useMemo)(()=>{let a=new g.ld;a.setAttribute("position",new g.f5(new Float32Array(2160),3)),a.setAttribute("color",new g.f5(new Float32Array(2880),4));let b=[];for(let a=0;a<359;a++){let c=2*a;b.push(c,c+1,c+2,c+1,c+3,c+2)}return a.setIndex(b),a.setDrawRange(0,0),a},[]),p=(0,c.useMemo)(()=>new g.p$({vertexColors:!0,transparent:!0,depthWrite:!1,side:g.Vs}),[]);return(0,c.useEffect)(()=>()=>{o.dispose(),p.dispose()},[o,p]),(0,c.useEffect)(()=>{let a=Date.now(),b=j.current,c=b[b.length-1];if(a-k.current<1e3||c&&.5>Math.hypot(f.x-c.x,f.y-c.y))return;k.current=a;let d=Number.isFinite(h)?h:c?.ratio;for(b.push({x:f.x,y:f.y,ratio:d});b.length>360;)b.shift();let e=0;for(let a=b.length-1;a>0;a--)if((e+=Math.hypot(b[a].x-b[a-1].x,b[a].y-b[a-1].y))>900){b.splice(0,a-1);break}},[f,h]),(0,c.useEffect)(()=>{let a=j.current,b=o.attributes.position.array,c=o.attributes.color.array,d=new g.Es,e=a[a.length-1]?.ratio,i=[...a,{x:f.x,y:f.y,ratio:Number.isFinite(h)?h:e}],k=Math.min(i.length,360),l=i.length-k,p=i.some(a=>Number.isFinite(a.ratio));for(let a=0;a<k;a++){let e=i[l+a],g=i[Math.max(l,l+a-1)],h=i[Math.min(i.length-1,l+a+1)],j=h.x-g.x,o=h.y-g.y,q=Math.hypot(j,o)||1;j/=q,o/=q;let r=(e.x-f.x)*m,s=-(e.y-f.y)*m,t=-(.9*o),u=-(.9*j);b.set([r+t,0,s+u,r-t,0,s-u],6*a);let v=1-a/Math.max(1,k-1),w=!Number.isFinite(e.ratio)&&p?0:.5*(1-v)**.7;dN(e.ratio,n,d),c.set([d.r,d.g,d.b,w,d.r,d.g,d.b,w],8*a)}o.attributes.position.needsUpdate=!0,o.attributes.color.needsUpdate=!0,o.setDrawRange(0,Math.max(0,(k-1)*6)),o.computeBoundingSphere()},[o,f,h,n,m]),(0,b.jsx)("group",{rotation:[0,e,0],position:[0,a,0],children:(0,b.jsx)("mesh",{geometry:o,material:p,frustumCulled:!1,renderOrder:1})})};var dP=a.i(47167),dQ=a.i(37198);let dR=dP.default.env.ASSET_PREFIX||"./",dS=`${dR}/boats/default/assets/scene-transformed.glb`,dT=({scale:a=.7})=>{let{scene:d}=(0,s.f)(),{polarSpeed:e,boatSpeed:f}=(0,cr.f)(),{nodes:h}=(0,dQ.f)(dS),j=(0,c.useRef)(),k=(0,c.useRef)(0),l=(0,c.useRef)({polarSpeed:e,boatSpeed:f}),m=i.f;(0,c.useEffect)(()=>{l.current={polarSpeed:e,boatSpeed:f}},[e,f]);let n=(0,c.useMemo)(()=>new g.ht({transparent:!0,opacity:.28,depthWrite:!1}),[]);if((0,c.useEffect)(()=>{n.color.set(d.ghost)},[n,d]),(0,c.useEffect)(()=>()=>n.dispose(),[n]),(0,q.f)((a,b)=>{let{polarSpeed:c,boatSpeed:d}=l.current,e=Math.min(b,.5),f=Math.exp(-e/60),h=Number.isFinite(c)&&Number.isFinite(d)?(c-d)*e*m:0;k.current=g.rB.clamp(k.current*f+h,-70,70),j.current&&(j.current.position.z=-k.current,j.current.visible=Math.abs(k.current)>2)}),!Number.isFinite(e))return null;let o=[["govde_fiberglass_0",[0,.32,-.897],[0,Math.PI/2,0],[5.11,.454,1.212]],["govde_fiberglass2_0",[0,.32,-.897],[0,Math.PI/2,0],[5.11,.454,1.212]],["ustgovde_fiberglass_0",[0,.832,-2.741],[-Math.PI/2,0,0],[.566,.7,1.212]],["salma_fiberglass_0",[0,-1.953,-.739],[0,0,0],[.149,.108,.756]],["direk_fiberglass_0",[0,4.315,-1.056],[Math.PI/2,0,Math.PI],[-.113,.113,5.203]]];return(0,b.jsx)("group",{ref:j,scale:[a,a,a],visible:!1,children:o.map(([a,c,d,e])=>h[a]&&(0,b.jsx)("mesh",{geometry:h[a].geometry,material:n,position:c,rotation:d,scale:e,renderOrder:2},a))})},dU=`
    varying vec2 vUv;
    void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`,dV=`
    uniform vec3 uColor;
    uniform float uOpacity;
    uniform float uFadeFrom;
    uniform float uFadeTo;
    varying vec2 vUv;
    void main() {
        float across = abs(vUv.x - 0.5) * 2.0;
        float body = 1.0 - smoothstep(0.7, 1.0, across);
        float rim = smoothstep(0.82, 0.92, across) * (1.0 - smoothstep(0.92, 1.0, across));
        float fade = mix(1.0, smoothstep(0.0, 0.35, vUv.y), uFadeFrom)
                   * mix(1.0, 1.0 - smoothstep(0.6, 1.0, vUv.y), uFadeTo);
        gl_FragColor = vec4(uColor, (body * uOpacity + rim * uOpacity * 1.4) * fade);
        #include <colorspace_fragment>
    }
`,dW=({from:a,to:d,width:e=2.4,color:f,opacity:h=.22,fadeFrom:i=!1,fadeTo:j=!1,y:k=0})=>{let l=d[0]-a[0],m=d[1]-a[1],n=Math.hypot(l,m),o=(0,c.useMemo)(()=>new g.Zg({uniforms:{uColor:{value:new g.Es},uOpacity:{value:h},uFadeFrom:{value:0},uFadeTo:{value:0}},vertexShader:dU,fragmentShader:dV,transparent:!0,depthWrite:!1,side:g.Vs}),[]);if((0,c.useEffect)(()=>{o.uniforms.uColor.value.set(f),o.uniforms.uOpacity.value=h,o.uniforms.uFadeFrom.value=+!!i,o.uniforms.uFadeTo.value=+!!j},[o,f,h,i,j]),(0,c.useEffect)(()=>()=>o.dispose(),[o]),n<.01)return null;let p=Math.atan2(l,-m);return(0,b.jsx)("group",{position:[(a[0]+d[0])/2,k,(a[1]+d[1])/2],rotation:[0,-p,0],children:(0,b.jsx)("mesh",{rotation:[-Math.PI/2,0,0],material:o,renderOrder:1,children:(0,b.jsx)("planeGeometry",{args:[e,n]})})})},dX=()=>{let{scene:a}=(0,s.f)(),c=(0,cD.f)();if(!c||"standOn"===c.kind||null===c.change)return null;let d=[90*Math.sin(c.change),-(90*Math.cos(c.change))],e="avoid"===c.kind?a.vesselDanger:a.target;return(0,b.jsx)(dW,{from:[0,-4],to:d,color:e,width:2,opacity:.28,fadeTo:!0,y:-.1})},dY=({angle:a,color:c,label:d})=>{let e=(0,ay.f)("polarMarks"),f=7.2*Math.sin(a),g=-(7.2*Math.cos(a));return(0,b.jsxs)("group",{position:[f,.05,g],rotation:[0,-a,0],children:[(0,b.jsxs)("mesh",{rotation:[-Math.PI/2,0,Math.PI],children:[(0,b.jsx)("circleGeometry",{args:[.45,3]}),(0,b.jsx)("meshBasicMaterial",{color:c})]}),e&&(0,b.jsx)(bR.f,{position:[0,.02,-.9],rotation:[-Math.PI/2,0,0],fontSize:.42,color:c,anchorX:"center",anchorY:"middle",font:"fonts/Roboto-Bold.ttf",children:d})]})},dZ=()=>{let{scene:a}=(0,s.f)(),{heading:c,targetHeading:d,vmc:e}=(0,cr.f)();return Number.isFinite(c)?(0,b.jsxs)("group",{children:[Number.isFinite(d)&&(0,b.jsx)(dY,{angle:(0,cu.f)(d-c),color:a.target,label:"TWA"}),e?.best&&(0,b.jsx)(dY,{angle:(0,cu.f)(e.best.heading-c),color:a.route,label:"VMG"})]}):null};var d$=a.i(90900);let d_={mainCar:.5,jibCar:.5,tension:.5,reefLevel:0};var d0=a.i(5941);let d1=[{label:"GV",centerDeg:180,colorKey:"accent",key:"mainCar",mode:"position"},{label:"FP",centerDeg:260,colorKey:"ok",key:"jibCar",side:"port",mode:"fill"},{label:"FS",centerDeg:100,colorKey:"danger",key:"jibCar",side:"starboard",mode:"fill"}];function d2(a,b){let c=g.rB.degToRad(a-90);return[b*Math.cos(c),b*Math.sin(c)]}let d3=({label:a,value:d,centerDeg:e,color:f,dim:h})=>{let i=(0,ay.f)("trimMarks"),j=Math.max(0,Math.min(1,d)),k=(0,c.useMemo)(()=>{let a=[],b=e-15;for(let c=0;c<=12;c++){let d=c/12,[e,g]=d2(b+30*d,4.2),i=Math.abs(d-j),k=i<=.5/12,l=i<=.125,m=Math.abs(d-.5)<=.5/12,n=h,o=.09,p=.3;k?(n=f,o=.16,p=1):l?(n=f,o=.09,p=.5):m&&(p=.5),a.push({position:[e,0,g],size:o,color:n,opacity:p})}return a},[j,e,f,h]),l=g.rB.degToRad(e-90),m=3.6*Math.cos(l),n=3.6*Math.sin(l);return(0,b.jsxs)("group",{children:[(0,b.jsx)(cl.X,{dots:k}),i&&(0,b.jsx)(bR.f,{position:[m,-.4,n],color:f,fontSize:.3,rotation:[-Math.PI/2,0,Math.PI/2-l],font:"fonts/Roboto-Bold.ttf",anchorY:"middle",fillOpacity:.9,children:a})]})},d4=({label:a,value:d,centerDeg:e,color:f,active:h,dim:i,disabled:j})=>{let k=(0,ay.f)("trimMarks"),l=Math.max(0,Math.min(1,d)),m=(0,c.useMemo)(()=>{let a=[],b=e-15;for(let c=0;c<=12;c++){let d=c/12,[e,g]=d2(b+30*d,4.2),k=j,m=.09,n=.15;if(h){let a=d<=l;Math.abs(d-l)<=.5/12?(k=f,m=.16,n=1):a?(k=f,n=.7):(k=i,n=.3)}a.push({position:[e,0,g],size:m,color:k,opacity:n})}return a},[l,e,f,h,i,j]),n=g.rB.degToRad(e-90),o=3.6*Math.cos(n),p=3.6*Math.sin(n);return(0,b.jsxs)("group",{children:[(0,b.jsx)(cl.X,{dots:m}),k&&(0,b.jsx)(bR.f,{position:[o,-.4,p],color:h?f:j,fontSize:.3,rotation:[-Math.PI/2,0,Math.PI/2-n],font:"fonts/Roboto-Bold.ttf",anchorY:"middle",fillOpacity:h?.9:.2,children:a})]})},d5=()=>{let a=(0,s.f)(),d=(0,k.$)("environment.wind.angleApparent",0),e=(0,k.$)("environment.wind.speedApparent",0),f=(0,c.useMemo)(()=>{let a=d;for(;a<0;)a+=2*Math.PI;for(;a>=2*Math.PI;)a-=2*Math.PI;return a>Math.PI},[d]),{mainCar:g,jibCar:h}=(0,c.useMemo)(()=>(function(a,b){let c=a;for(;c<0;)c+=2*Math.PI;for(;c>=2*Math.PI;)c-=2*Math.PI;let d=c>Math.PI,e=Math.max(0,1-(d?2*Math.PI-c:c)/(.75*Math.PI)),f=Math.min(1,Math.abs(b)/15),g=(1-e)*.4*f;return{mainCar:d?.5-g:.5+g,jibCar:Math.max(.05,Math.min(1,(1-e)*.7+.2*f+.1))}})(d,e),[d,e]);return(0,b.jsx)("group",{children:d1.map(c=>{let d="mainCar"===c.key?g:h,e=!0;return("port"===c.side&&(e=!f),"starboard"===c.side&&(e=f),"position"===c.mode)?(0,b.jsx)(d3,{label:c.label,value:d,centerDeg:c.centerDeg,color:a[c.colorKey],dim:a.scene.markerDim},c.label):(0,b.jsx)(d4,{label:c.label,value:d,centerDeg:c.centerDeg,color:a[c.colorKey],active:e,dim:a.scene.markerDim,disabled:a.scene.grid},c.label)})})};var d6=a.i(18850);let d7=[0,5,20];a.s(["default",0,({onUpdateInfoPanel:a,selection:g=null})=>{let{states:h}=(0,O.w)(),{scene:i,id:j}=(0,s.f)(),l=(0,c.useRef)(),m=(0,c.useRef)(),n=h.showWind?6e4:6e3,[q]=(0,c.useState)(h.showPolar),[r,t]=(0,c.useState)(!1);(0,c.useEffect)(()=>{h.showPolar||t(!0)},[h.showPolar]);let u=(0,Q.useReplay)().active,v=bB.default.get("debugShowAxes"),w=(()=>{let a,[b,d]=(0,c.useState)(d_),e=bB.default.get("preferredWindSpeedPath")||"speedTrue",f=bB.default.get("preferredWindDirectionPath")||"angleTrueWater",g=(0,c.useMemo)(()=>[`environment.wind.${e}`,`environment.wind.${f}`,"environment.wind.speedTrue","environment.wind.angleTrueWater","environment.wind.angleApparent","environment.wind.speedApparent","environment.wind.directionTrue","environment.wind.angleTrueGround","navigation.headingTrue","navigation.courseOverGroundTrue"],[e,f]),h=(0,k.K)(g),i=(0,d$.f)(),j=h[`environment.wind.${e}`]??h["environment.wind.speedTrue"]??0,l=h["navigation.headingTrue"]??h["navigation.courseOverGroundTrue"],m=h["environment.wind.directionTrue"],n=h["environment.wind.angleTrueWater"]??h["environment.wind.angleTrueGround"]??(Number.isFinite(m)&&Number.isFinite(l)?Math.atan2(Math.sin(a=m-l),Math.cos(a)):0),o=h["environment.wind.angleApparent"]??0,p=h["environment.wind.speedApparent"]??0,q=(0,c.useCallback)((a,b)=>{d(c=>({...c,[a]:b}))},[]),r=(0,c.useCallback)(a=>{q("mainCar",a)},[q]),s=(0,c.useCallback)(a=>{q("jibCar",a)},[q]),t=(0,c.useCallback)(a=>{q("tension",a)},[q]),u=(0,c.useCallback)(a=>{let b=1.9438444924574*a;return b>25?2:+(b>18)},[]),v=(0,c.useMemo)(()=>u(i?.tws??j),[i,j,u]),w=(0,c.useMemo)(()=>i??{tws:j,twa:n,awa:o,aws:p},[i,j,n,o,p]),x=(0,c.useMemo)(()=>({...b,reefLevel:v,...w}),[b,v,w]);return{trimState:b,windData:w,reefLevel:v,sailTrimParams:x,setMainCar:r,setJibCar:s,setTension:t,setTrimValue:q}})(),x=(0,c.useMemo)(()=>({...(0,d0.e)({tws:w.windData.tws,twa:w.windData.twa,awa:w.windData.awa,mainCar:w.trimState.mainCar,jibCar:w.trimState.jibCar,tension:w.trimState.tension}),trimState:w.trimState,windData:w.windData}),[w.windData,w.trimState]);return(0,b.jsxs)(c.Suspense,{fallback:(0,b.jsx)(e.f,{children:d6.U.t("common.loading")}),children:[(0,b.jsx)(d.f,{makeDefault:!0,fov:60,near:5,far:n,position:d7}),(0,b.jsx)(dH,{}),(0,b.jsx)(f.f,{home:d7,enableZoom:!0,enableRotate:!0,maxPolarAngle:Math.PI/2,minPolarAngle:Math.PI/4,enableDamping:!1,zoomSpeed:.5,rotateSpeed:.5}),(0,b.jsx)(dG.f,{backdrop:"black"===h.oceanMode||"water"===h.oceanMode,fogNear:600,fogFar:4200,fogColor:"water"===h.oceanMode?i.skyHorizon:void 0}),(0,b.jsx)(bk,{localRef:m,y:-3.2,far:n,selection:g,onSelect:a}),(0,b.jsxs)("group",{ref:m,position:[0,-3,0],children:[(0,b.jsx)(p.f,{position:[0,.2*("depth"===h.oceanMode),0],scale:[.7,.7,.7],ref:l,showSail:!0,onUpdateInfoPanel:a,sailTrimData:x,heave:"water"===h.oceanMode}),!1!==bB.default.get("showGhostBoat")&&(0,b.jsx)(c.Suspense,{fallback:null,children:(0,b.jsx)(dT,{scale:.7})}),"water"===h.oceanMode&&(0,b.jsx)(dt,{}),"depth"===h.oceanMode&&(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(ds,{}),(0,b.jsx)(bI,{lite:!0,sky:!1,horizon:i.skyHorizon,liteColor:"day"===j?0xb4cbd1:i.sea,fogDensity:h.showWind?3e-5:void 0,water:!1}),(0,b.jsx)(dA.U,{current:!!h.showCurrent}),(0,b.jsx)(bJ.U,{mode:"chart",opacity:.2})]}),h.showWind&&("water"===h.oceanMode?(0,b.jsx)(du.U,{sheet:!1,y:1.1}):(0,b.jsx)(du.U,{y:"black"===h.oceanMode?-.25:.05})),h.showCurrent&&"depth"!==h.oceanMode&&(0,b.jsx)(dz,{y:"water"===h.oceanMode?.6:-.25}),"black"===h.oceanMode&&(0,b.jsx)(dI.f,{}),(0,b.jsx)(dM,{}),(0,b.jsx)(o,{y:"depth"===h.oceanMode?-.1:-.3}),(0,b.jsx)(dO,{}),h.showLaylines3D&&(0,b.jsx)(cC,{y:"water"===h.oceanMode?1:.2}),(0,b.jsx)(dX,{}),h.showPolar&&(0,b.jsx)(cQ,{y:"water"===h.oceanMode?.9:.12,climb:!q||r}),(0,b.jsx)(dF,{}),h.showSeamarks&&(0,b.jsx)(c.Suspense,{fallback:null,children:(0,b.jsx)(ci,{waterLevel:-.3})}),h.ais&&!u&&(0,b.jsx)(c.Suspense,{fallback:null,children:(0,b.jsx)(b1,{onUpdateInfoPanel:a,selectedMmsi:g?.kind==="ais"?g.mmsi:null})}),(0,b.jsxs)(c.Suspense,{fallback:null,children:[(0,b.jsx)(cq,{visible:!0}),(0,b.jsx)(dZ,{})]}),!1!==bB.default.get("showSailTrimSliders")&&(0,b.jsx)(c.Suspense,{fallback:null,children:(0,b.jsx)(d5,{})})]}),v&&(0,b.jsx)("axesHelper",{args:[100]})]})}],67225)},59465,function(a){a.n(a.i(67225))}]);