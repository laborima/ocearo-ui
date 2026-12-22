(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,58312,a=>{var b=a.i(43476),c=a.i(71645),d=a.i(83402),e=a.i(83646),f=a.i(40179),g=a.i(54983),h=a.i(69435),i=a.i(3666),j=a.i(54735),k=a.i(16637);let l=[{z:0,opacity:1.2,rate:1,thread:4,mass:.16}],m={day:"#ffffff",dark:"#d8f0f5",night:"#ff9a80"};a.s(["f",0,({field:a,hour:n,top:o,lat:p,lon:q,z:r=0,mass:s=!0})=>{let{id:t}=(0,e.f)(),{step:u}=(0,f.f)(),v=d.default.get("aisLengthScalingFactor")||.7,w=d.default.get("currentColorMap")||j.N,x=(0,c.useMemo)(()=>(0,g.Y)(w),[w]);(0,c.useEffect)(()=>()=>x.dispose(),[x]);let y=(0,h.K)(a,n,4),z=(0,c.useMemo)(()=>s?l:[{...l[0],mass:0}],[s]),A=(0,c.useRef)({east:0,north:0});(0,c.useEffect)(()=>{a&&Number.isFinite(p)&&(A.current={east:(q-a.origin.lon)*Math.PI/180*6371e3*Math.cos(a.origin.lat*Math.PI/180),north:(p-a.origin.lat)*Math.PI/180*6371e3})},[a,p,q]);let B=(0,c.useCallback)(()=>({...(0,i.N)(a,A.current.east,A.current.north,n),...A.current}),[a,n]);return a?(0,b.jsx)("group",{position:[0,0,r],children:(0,b.jsx)(k.f,{fieldTexture:y,map:x,half:a.half,range:4,maxSpeed:o,sample:B,step:u,sheets:z,scale:v,light:m[t]??m.dark,tint:.55,haste:8,renderOrder:2})}):null}])},71415,47233,a=>{var b=a.i(43476),c=a.i(71645),d=a.i(90072),e=a.i(98903),f=a.i(60099),g=a.i(43758),h=a.i(83646),i=a.i(83402),j=a.i(85709),k=a.i(78461),l=a.i(3950),m=a.i(48390),n=a.i(22831),o=a.i(54983),p=a.i(78311),q=a.i(28218),r=a.i(58312),s=a.i(18032),t=a.i(54735),u=a.i(69435);let v=`
    attribute float aDepth;
    attribute vec2 aGround;
    varying float vDepth;
    varying vec2 vGround;
    varying vec3 vLocal;
    varying vec3 vWorld;
    void main() {
        vDepth = aDepth;
        vGround = aGround;
        vLocal = position;
        // Same expression as the seabed's: the same depth, no fighting
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
    }
`,w=`
    uniform vec3 uCam;          // camera in the mesh frame (x east, y north, z up)
    uniform float uScale;       // scene units per metre
    uniform float uMax;         // speed at the top of the colour map, m/s
    uniform float uOpacity;     // opacity of a deep column
    uniform float uDepthScale;  // metres of water for ~63 % of it
    uniform sampler2D uMap;
    varying float vDepth;
    varying vec2 vGround;
    varying vec3 vLocal;
    varying vec3 vWorld;
    ${u.u}

    void main() {
        if (vDepth <= 0.05) discard;
        // Water the view ray crosses from the surface down to this point of
        // the bottom, counted up to twice the depth: grazing rays cross
        // hundreds of metres, and the far seabed would vanish under the colour
        vec3 P = vLocal;
        vec3 C = uCam;
        vec3 E = C.z > 0.0 ? C + (P - C) * (C.z / (C.z - P.z)) : C;
        float L = min(length(P - E) / uScale, vDepth * 2.0);
        // Surface current; the column's mean is ~7/8 of it (1/7 power law)
        vec2 flow = flowAt(vGround);
        float t = clamp(length(flow) * 0.875 / uMax, 0.0, 1.0);
        vec3 col = texture2D(uMap, vec2(t, 0.5)).rgb;
        // Slack water stays light: the tint thickens with the speed too. The
        // surface above it carries the movement (CurrentVeil)
        float alpha = uOpacity * (1.0 - exp(-L / uDepthScale)) * mix(0.2, 1.0, t);
        alpha *= fieldMask(vGround) * (1.0 - smoothstep(1500.0, 2100.0, length(vWorld.xz)));
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
        #include <colorspace_fragment>
    }
`,x=({geometry:a,drift:f})=>{let{field:g,hour:h,top:j,lat:k,lon:l}=(0,t.G)(),m=i.default.get("aisLengthScalingFactor")||.7,n=i.default.get("currentColorMap")||t.N,x=(0,u.K)(g,h,4),y=(0,c.useMemo)(()=>new d.Zg({uniforms:{uCam:{value:new d.cE},uScale:{value:m},uMax:{value:1},uOpacity:{value:Number(i.default.get("currentOpacity"))||.6},uDepthScale:{value:8},uMap:{value:null},uField:{value:null},uFieldHalf:{value:1},uFieldRange:{value:4}},vertexShader:v,fragmentShader:w,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),[m]);(0,c.useEffect)(()=>()=>y.dispose(),[y]);let z=(0,c.useMemo)(()=>(0,o.Y)(n),[n]);(0,c.useEffect)(()=>()=>z.dispose(),[z]),(0,c.useEffect)(()=>{let a=y.uniforms;a.uMap.value=z,a.uField.value=x,a.uFieldHalf.value=g?.half??1,a.uMax.value=j},[y,z,x,g,j]);let A=(0,c.useRef)(),B=(0,c.useRef)(),C=(0,c.useMemo)(()=>new d.cE,[]),[D,E]=(0,c.useState)([]),F=(0,c.useRef)(1);return((0,e.f)(({camera:b,gl:c},d)=>{let e=A.current;if(!e)return;B.current.position.set(f.current.x,0,f.current.z),e.updateWorldMatrix(!0,!1);let i=e.worldToLocal(C.copy(b.position));if(y.uniforms.uCam.value.copy(i),F.current+=d,F.current<1||!g)return;F.current=0;let k=a.attributes.position,l=a.attributes.aGround,o=l.getX(0)-k.getX(0)/m,p=l.getY(0)-k.getY(0)/m,r=(0,t.K)({field:g,hour:h,top:j,mapName:n,refE:o,refN:p,scale:m,radius:1450,z:.3,onScreen:(0,s.z)(A.current,b,c.domElement),cx:o+i.x/m,cy:p+i.y/m,heightM:Math.max(5,i.z/m),isWater:(b,c)=>((a,b,c)=>{let{width:d,widthSegments:e}=a.parameters,f=((0,q.W)(b/(d/2))+1)/2*e,g=(1-(0,q.W)(c/(d/2)))/2*e;if(f<0||g<0||f>=e||g>=e)return 0/0;let h=Math.floor(f),i=Math.floor(g),j=f-h,k=g-i,l=a.attributes.aDepth.array,m=(a,b)=>l[b*(e+1)+a];return(m(h,i)*(1-j)+m(h+1,i)*j)*(1-k)+(m(h,i+1)*(1-j)+m(h+1,i+1)*j)*k})(a,b,c)>1.5});E(a=>(0,s.X)(a,r)?a:r)}),g)?(0,b.jsxs)(b.Fragment,{children:[(0,b.jsxs)("group",{ref:B,children:[(0,b.jsx)("mesh",{ref:A,rotation:[-Math.PI/2,0,0],geometry:a,material:y,renderOrder:2}),(0,b.jsx)("group",{rotation:[-Math.PI/2,0,0],children:(0,b.jsx)(p.f,{items:D,width:t.F,screen:1})})]}),(0,b.jsx)("group",{rotation:[-Math.PI/2,0,0],children:(0,b.jsx)(r.f,{field:g,hour:h,top:j,lat:k,lon:l,z:.12,mass:!1})})]}):null};var y=a.i(40179),z=a.i(30997),A=a.i(58567);let B=(a,b)=>{let c=.09/Math.cos(a*Math.PI/180);return{south:a-.09,north:a+.09,west:b-c,east:b+c}},C={emodnet:{datum:"cd",pixels:192,url:(a,b)=>`https://ows.emodnet-bathymetry.eu/wcs?service=WCS&version=1.0.0&request=GetCoverage&coverage=emodnet:mean&crs=EPSG:4326&bbox=${a.west},${a.south},${a.east},${a.north}&format=image/tiff&width=${b}&height=${b}`},noaa:{datum:"msl",pixels:384,url:(a,b)=>`https://gis.ngdc.noaa.gov/arcgis/rest/services/DEM_mosaics/DEM_all/ImageServer/exportImage?bbox=${a.west},${a.south},${a.east},${a.north}&bboxSR=4326&imageSR=4326&size=${b},${b}&format=tiff&pixelType=F32&interpolation=RSP_BilinearInterpolation&f=image`}},D=new Map,E=async(a,b)=>{let c=C[a],d=await (0,l.t)(c.url(b,c.pixels),{kind:"tile"});if(!d.ok)throw Error(`${a} ${d.status}`);let{width:e,height:f,values:g}=(a=>{let b=new DataView(a),c=18761===b.getUint16(0),d=a=>b.getUint16(a,c),e=a=>b.getUint32(a,c);if(42!==d(2))throw Error("Not a TIFF");let f=e(4),g={},h={1:1,3:2,4:4,11:4,12:8,16:8};for(let a=0;a<d(f);a++){let c=f+2+12*a,i=d(c),j=d(c+2),k=e(c+4),l=(h[j]||1)*k<=4?c+8:e(c+8),m=a=>3===j?d(l+2*a):4===j?e(l+4*a):b.getUint8(l+a);g[i]=Array.from({length:k},(a,b)=>m(b))}let i=g[256][0],j=g[257][0];if((g[259]?.[0]??1)!==1)throw Error("Compressed TIFF");if((g[258]?.[0]??32)!==32)throw Error("Not 32-bit");let k=new Float32Array(i*j).fill(0/0),l=(a,d,e,f,g)=>{for(let h=0;h<g;h++)for(let g=0;g<f;g++){if(d+g>=i||e+h>=j)continue;let l=b.getFloat32(a+(h*f+g)*4,c);k[(e+h)*i+d+g]=12e3>Math.abs(l)?l:0/0}};if(g[322]){let a=g[322][0],b=g[323][0],c=Math.ceil(i/a);g[324].forEach((d,e)=>l(d,e%c*a,Math.floor(e/c)*b,a,b))}else{let a=g[278]?.[0]??j;g[273].forEach((b,c)=>l(b,0,c*a,i,Math.min(a,j-c*a)))}return{width:i,height:j,values:k}})(await d.arrayBuffer()),h=0;for(let a=0;a<g.length;a++)Number.isFinite(g[a])&&h++;if(h<.2*g.length)throw Error(`${a}: not covered`);let i=(b.north-b.south)*111320/f;return{heights:g,width:e,height:f,nw:{lat:b.north,lon:b.west},se:{lat:b.south,lon:b.east},linear:!0,datum:c.datum,source:a,resolution:i}},F=(a,b)=>({lat:.04*Math.round(a/.04),lon:.04*Math.round(b/.04)}),G=(a,b)=>a>=15&&a<=90&&b>=-36&&b<=43?["emodnet","noaa"]:["noaa"],H=async(a,b)=>{let{lat:c,lon:d}=F(a,b),e=`${c.toFixed(2)},${d.toFixed(2)}`;if(D.has(e))return D.get(e);let f=B(c,d),g=G(c,d),h=null;for(let a of g)try{h=await E(a,f);break}catch(b){console.warn(`Regional bathymetry: ${a} unavailable (${b.message})`)}if(h)for(D.set(e,h);D.size>3;)D.delete(D.keys().next().value);return h},I=(a,b,c)=>{let{heights:d,width:e,height:f,nw:g,se:h}=a,i=(c-g.lon)/(h.lon-g.lon)*(e-1),j=(g.lat-b)/(g.lat-h.lat)*(f-1);return(0,q.L)(d,e,f,i,j)};a.s(["M",0,H,"O",0,(a,b)=>{let c=F(a,b),d=B(c.lat,c.lon);return G(c.lat,c.lon).map(a=>C[a].url(d,C[a].pixels))},"R",0,I],47233);let J="https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png",K=10,L=.1,M=["navigation.position","design.draft","environment.tide.heightNow","environment.tide.heightHigh","environment.tide.heightLow","environment.depth.belowSurface","environment.depth.belowKeel","environment.depth.belowTransducer","environment.depth.surfaceToTransducer"],N=(a,b,c)=>{let d=2**c,e=a*Math.PI/180,f=(1-Math.log(Math.tan(e)+1/Math.cos(e))/Math.PI)/2*d;return{x:(b+180)/360*d,y:f}},O=(a,b,c)=>{let d=2**c;return{lat:180*Math.atan(Math.sinh(Math.PI*(1-2*b/d)))/Math.PI,lon:a/d*360-180}},P=new Map,Q=async(a,b,c=J,d=K)=>{let e=N(a,b,d),f=Math.floor(e.x)-1,g=Math.floor(e.y)-1,h=`${c}|${d}/${f},${g}`;if(P.has(h))return P.get(h);let i=document.createElement("canvas");i.width=768,i.height=768;let j=i.getContext("2d",{willReadFrequently:!0});if(!(await Promise.all(Array.from({length:9},async(a,b)=>{let e=f+b%3,h=g+Math.floor(b/3),i=c.replace("{z}",d).replace("{x}",e).replace("{y}",h);try{let a=await (0,l.F)(i);return j.drawImage(a,b%3*256,256*Math.floor(b/3)),!0}catch{return!1}}))).some(Boolean))return null;let k=j.getImageData(0,0,768,768).data,m=new Float32Array(589824);for(let a=0;a<589824;a++)m[a]=k[4*a+3]<255?0/0:256*k[4*a]+k[4*a+1]+k[4*a+2]/256-32768;let n={heights:m,size:768,nw:O(f,g,d),se:O(f+3,g+3,d),z:d};return P.set(h,n),n},R=(a,b,c)=>{let{heights:d,size:e,nw:f,se:g,z:h}=a,i=(c-f.lon)/(g.lon-f.lon)*(e-1),j=N(f.lat,f.lon,h),k=N(g.lat,g.lon,h),l=(N(b,c,h).y-j.y)/(k.y-j.y)*(e-1);return(0,q.L)(d,e,e,i,l)},S=`
    attribute float aDepth;
    attribute float aDrying;
    attribute vec2 aGround;
    varying float vDepth;
    varying float vDrying;
    varying vec2 vGround;
    varying vec3 vWorld;
    varying vec3 vSlope;
    void main() {
        vDepth = aDepth;
        vSlope = normal;
        vDrying = aDrying;
        vGround = aGround;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
    }
`,T=`
    uniform float uDanger;
    uniform float uGrid;
    uniform vec3 uShallow;
    uniform vec3 uMid;
    uniform vec3 uDeep;
    uniform vec3 uLand;
    uniform vec3 uDrying;
    uniform vec3 uLine;
    uniform vec3 uDangerColor;
    uniform vec3 uFade;
    uniform float uFadeNear;
    uniform float uFadeFar;
    varying float vDepth;
    varying float vDrying;
    varying vec2 vGround;
    varying vec3 vWorld;
    varying vec3 vSlope;    // smooth normal of the mesh: x east, y north, z up
    uniform float uTime;
    uniform vec2 uAround;   // shallowest and deepest water around the boat (m)

    float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1147)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
    float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
    }
    // A line every 'step' metres of depth, gone where they would touch
    float isolines(float d, float step, float width) {
        float w = max(fwidth(d), 1e-5);
        float g = abs(fract(d / step - 0.5) - 0.5) * step;
        return (1.0 - smoothstep(w * (width - 0.8), w * (width + 0.4), g)) * (1.0 - smoothstep(0.08, 0.3, w / step));
    }
    float contour(float d, float level, float width) {
        float w = fwidth(d);
        return 1.0 - smoothstep(0.0, w * width, abs(d - level));
    }
    float gridLines(vec2 p, float spacing, float width) {
        vec2 g = abs(fract(p / spacing - 0.5) - 0.5) * spacing;
        vec2 f = fwidth(p);
        vec2 l = 1.0 - smoothstep(vec2(0.0), f * width, g);
        // Lines closer than a few pixels merge into a bright band at the
        // horizon: each direction fades out as its lines get that close
        l *= 1.0 - smoothstep(vec2(0.04), vec2(0.16), f / spacing);
        return max(l.x, l.y);
    }

    void main() {
        vec3 c;
        if (vDepth <= 0.0) {
            c = vDrying > 0.5 ? uDrying : uLand;
        } else {
            // Darker with depth, as light fades under water, in steps at the
            // isobaths of a chart: the shape of the bottom reads at a glance
            float s = vDepth < 2.0 ? vDepth / 2.0 : vDepth < 5.0 ? 1.0 + (vDepth - 2.0) / 3.0 : vDepth < 10.0 ? 2.0 + (vDepth - 5.0) / 5.0
                : vDepth < 20.0 ? 3.0 + (vDepth - 10.0) / 10.0 : vDepth < 50.0 ? 4.0 + (vDepth - 20.0) / 30.0 : 5.0 + min((vDepth - 50.0) / 150.0, 1.0);
            float ramp = (mix(floor(s) + 0.5, s, 0.45)) / 6.0;
            // A third of the colour from the water around: a bottom between
            // twelve and seventeen metres shows its shape too. The figures, the
            // main isobaths and the orange hatching stay absolute
            float around = clamp((vDepth - uAround.x) / max(uAround.y - uAround.x, 2.0), 0.0, 1.0);
            ramp = clamp(ramp + (around - 0.5) * 0.3, 0.0, 1.0);
            c = ramp < 0.36 ? mix(uShallow, uMid, ramp / 0.36) : mix(uMid, uDeep, (ramp - 0.36) / 0.64);
        }
        // Relief: hill shading from the north-west, as on a shaded survey. The
        // slopes are true in the mesh, and steeper in the light only: a bank of
        // two metres over a hundred would not show otherwise
        vec3 n = normalize(vec3(vSlope.xy * 22.0, vSlope.z));
        float light = clamp(dot(n, normalize(vec3(-0.6, 0.5, 0.75))), 0.0, 1.0);
        c *= 0.42 + 0.78 * light;
        c = mix(c, uShallow, 0.16 * smoothstep(0.82, 1.0, light) * step(0.0, vDepth));
        float dist = length(vWorld.xz);
    #ifdef BED_TEXTURE
        // Sand under the boat: a texture that shows the ground going by, not a
        // measured relief. Gone before it could be taken for one
        float near = 1.0 - smoothstep(70.0, 320.0, dist);
        if (near > 0.0) {
            float patches = noise(vGround / 23.0) * 0.6 + noise(vGround / 7.0) * 0.4;
            float ripple = sin((vGround.x * 0.8 + vGround.y * 0.6) * 2.6 + noise(vGround / 5.0) * 7.0);
            float fine = 1.0 - smoothstep(0.35, 1.1, fwidth(vGround.x) + fwidth(vGround.y));
            c *= 1.0 + near * ((patches - 0.5) * 0.24 + ripple * 0.045 * fine * smoothstep(0.35, 0.7, patches));
            // Daylight focused by the waves, down to some fifteen metres
            if (vDepth > 0.0) {
                vec2 q = vGround / 5.5;
                q += 0.6 * vec2(sin(q.y * 1.3 + uTime * 0.5), cos(q.x * 1.1 - uTime * 0.4));
                float net = abs(sin(q.x + sin(q.y * 1.7 + uTime * 0.6))) * abs(sin(q.y * 0.9 + sin(q.x * 1.4 - uTime * 0.5)));
                c += uShallow * pow(1.0 - net, 7.0) * 0.2 * near * fine * exp(-vDepth / 9.0);
            }
        }
    #endif
        // Too shallow for us: orange hatching (not a fill, which reads as land)
        if (vDepth > 0.0 && vDepth < uDanger) {
            float hatch = step(0.55, fract((vGround.x + vGround.y) / 14.0));
            c = mix(c, uDangerColor, 0.25 + 0.45 * hatch);
        }
        // The survey grid, fading out with distance before it shimmers; under
        // the isobaths, which tell the shape
        float gridFade = 1.0 - smoothstep(900.0, 1700.0, dist);
        float minor = gridLines(vGround, 50.0, 1.3) * 0.14 * uGrid;
        float major = gridLines(vGround, 250.0, 1.6) * 0.42 * uGrid;
        c = mix(c, uLine, max(minor, major) * gridFade * (vDepth > 0.0 ? 1.0 : 0.4));
        // An isobath every metre where it matters, every five beyond
        if (vDepth > 0.0) {
            float thin = vDepth < 20.5 ? isolines(vDepth, 1.0, 1.0) : isolines(vDepth, 5.0, 1.0);
            c = mix(c, uLine, thin * 0.5 * (1.0 - smoothstep(700.0, 1500.0, dist)));
        }
        // The main isobaths, the drying line bold
        float lines = max(max(contour(vDepth, 2.0, 1.5), contour(vDepth, 5.0, 1.5)), max(contour(vDepth, 10.0, 1.5), contour(vDepth, 20.0, 1.5)));
        lines = max(lines, max(contour(vDepth, 30.0, 1.2), contour(vDepth, 50.0, 1.2)) * 0.7);
        lines = max(lines, contour(vDepth, 0.0, 2.5));
        lines = max(lines, contour(vDepth, uDanger, 2.0) * 0.9);
        c = mix(c, uLine, clamp(lines, 0.0, 1.0) * 0.8);
        c = mix(c, uFade, smoothstep(uFadeNear, uFadeFar, dist));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
    }
`,U={light:{grid:.6,water:"#8fd3ff",waterOpacity:.18,shallow:"#b5e0f2",mid:"#5fa8d8",deep:"#1c4f86",land:"#e2d6b8",drying:"#c7d3a6",line:"#0f3557",danger:"#e8873a",fade:"#e8eef3",text:"#0f2f4f",halo:"#ffffff"},dark:{grid:.32,water:"#7cc8f2",waterOpacity:.12,shallow:"#58a9c4",mid:"#1f6491",deep:"#0a2138",land:"#4a4434",drying:"#34472e",line:"#8fdcff",danger:"#f0a060",fade:"#16191e",text:"#e6f4ff",halo:"#101216"},night:{grid:.32,water:"#c0503c",waterOpacity:.1,shallow:"#9a3a2a",mid:"#5e2016",deep:"#24100c",land:"#3a1a10",drying:"#3a2410",line:"#ff8a72",danger:"#ffad80",fade:"#120807",text:"#ffb3a3",halo:"#0f0706"}},V=[96,40],W=`
    attribute vec3 aCenter;
    attribute vec2 aCell;
    attribute vec2 aRank;    // spacing of its lattice (scene units), 1 where it is too shallow
    uniform vec2 uAtlas;
    uniform float uSize;
    uniform float uClear;   // clip space x of the values' right edge
    varying vec2 vUv;
    varying float vFade;
    void main() {
        vec4 mv = modelViewMatrix * vec4(aCenter, 1.0);
        float d = -mv.z;
        // Constant size on screen (like the HUD text), none right under the camera
        float size = d * uSize;
        mv.xy += position.xy * vec2(size * 2.4, size);
        vUv = (aCell + vec2(position.x + 0.5, 0.5 - position.y)) / uAtlas;
        // Seen at a low angle the far ones pile up into a line of digits at the
        // horizon: they fade with the angle they are seen at
        float grazing = (cameraPosition.y - (modelMatrix * vec4(aCenter, 1.0)).y) / d;
        vFade = (1.0 - smoothstep(1100.0, 1700.0, length(aCenter.xz))) * smoothstep(25.0, 60.0, d) * smoothstep(0.05, 0.11, grazing);
        // Far fewer than the screen could hold: a hint of the depth, the
        // isobaths say the rest
        vFade *= smoothstep(0.15, 0.22, aRank.x / d * mix(0.5, 1.0, clamp(grazing * 1.4, 0.0, 1.0)));
        vFade *= mix(0.6, 1.0, aRank.y);
        gl_Position = projectionMatrix * mv;
        // None under the column of values, at the left of the view
        vec4 at = projectionMatrix * modelViewMatrix * vec4(aCenter, 1.0);
        vec2 seen = at.xy / at.w;
        vFade *= smoothstep(uClear, uClear + 0.05, seen.x);
        // nor under the cards of the two bottom corners
        vFade *= max(smoothstep(-0.6, -0.5, seen.y), 1.0 - smoothstep(0.52, 0.6, abs(seen.x)));
    }
`,X=`
    uniform sampler2D uMap;
    varying vec2 vUv;
    varying float vFade;
    void main() {
        vec4 t = texture2D(uMap, vUv);
        if (t.a * vFade < 0.05) discard;
        gl_FragColor = vec4(t.rgb, t.a * vFade);
        #include <colorspace_fragment>
    }
`,Y=({items:a,palette:f})=>{let{geometry:g,material:h}=(0,c.useMemo)(()=>{if(!a.length)return{};let[b,c]=V,e=Math.ceil(a.length/16),g=document.createElement("canvas");g.width=16*b,g.height=c*e;let h=g.getContext("2d");h.textAlign="center",h.textBaseline="middle";let i=new d.CQ(1,1),j=new d.Kx;j.index=i.index,j.setAttribute("position",i.attributes.position);let k=new Float32Array(3*a.length),l=new Float32Array(2*a.length),m=new Float32Array(2*a.length);a.forEach((a,d)=>{let e=d%16*b,g=Math.floor(d/16)*c;h.font=`${a.danger?700:600} 28px Inter, Roboto, Arial, sans-serif`,h.lineWidth=a.danger?7:4,h.strokeStyle=f.halo,h.strokeText(a.text,e+b/2,g+c/2+1),h.fillStyle=a.danger?f.danger:f.text,h.fillText(a.text,e+b/2,g+c/2+1),k.set(a.position,3*d),l.set([d%16,Math.floor(d/16)],2*d),m.set([a.spacing,+!!a.danger],2*d)}),j.setAttribute("aCenter",new d.VZ(k,3)),j.setAttribute("aCell",new d.VZ(l,2)),j.setAttribute("aRank",new d.VZ(m,2)),j.instanceCount=a.length;let n=new d.Nk(g);n.colorSpace=d.nj,n.flipY=!1,n.anisotropy=4;let o=new d.Zg({uniforms:{uMap:{value:n},uAtlas:{value:new d.wq(16,e)},uSize:{value:.025},uClear:{value:-2}},vertexShader:W,fragmentShader:X,transparent:!0,depthWrite:!1});return i.dispose(),{geometry:j,material:o}},[a,f]);return((0,c.useEffect)(()=>()=>{g?.dispose(),h?.uniforms.uMap.value.dispose(),h?.dispose()},[g,h]),(0,e.f)(({size:a})=>{h&&(h.uniforms.uClear.value=-1+270/a.width)}),g)?(0,b.jsx)("mesh",{geometry:g,material:h,frustumCulled:!1,renderOrder:3}):null},Z=({children:a})=>{let d=(0,c.useRef)(null);return(0,z.f)(d),(0,b.jsx)("div",{ref:d,"data-rank":"15",className:"ml-4 -translate-y-1/2 whitespace-nowrap px-1.5 py-px rounded-md text-caption font-semibold tabular-nums text-hud-main hud-gauge",children:a})},$=a=>a<10?a.toFixed(1):String(Math.round(a));a.s(["K",0,10,"U",0,({y:a=-.1,current:l=!1})=>{let o,p=(0,j.K)(M),{t:r}=(0,n.f)(),{id:s}=(0,h.f)(),t=p["navigation.position"],{heading:u,offset:v}=(0,k.U)(),{step:w}=(0,y.f)(),[z,B]=(0,c.useState)(null),C=i.default.get("aisLengthScalingFactor")||.7,D=Number.isFinite(p["design.draft"]?.maximum)?p["design.draft"].maximum:Number(i.default.get("boatDraft"))||2,E=p["environment.depth.belowSurface"],F=p["environment.depth.belowKeel"],G=p["environment.depth.belowTransducer"],J=p["environment.depth.surfaceToTransducer"],O=Number.isFinite(E)?E:Number.isFinite(F)?F+D:Number.isFinite(G)?G+(Number.isFinite(J)?J:0):null,P=U[s]||U.light,V=t?.latitude,W=t?.longitude,X=Number.isFinite(V)?(o=N(V,W,K),`${Math.floor(o.x)},${Math.floor(o.y)}`):null;(0,c.useEffect)(()=>{if(!X)return;let a=!1,b=null,c=()=>(async(a,b,c)=>{let d=(0,m.u)(),[e,f]=await Promise.all([Q(a,b).then(a=>(a&&d&&c?.({global:a,shom:null}),a)),d?Q(a,b,d,13).catch(()=>null):null]);if(!e&&!f)throw Error("No bathymetry");return{global:e,shom:f}})(V,W,b=>{a||B(a=>a??b)}).then(d=>{!a&&(B(d),!d.shom&&(0,m.u)()&&(b=setTimeout(c,6e4)))}).catch(()=>{a||(b=setTimeout(c,6e4))});return c(),()=>{a=!0,clearTimeout(b)}},[X]);let[_,aa]=(0,c.useState)(null),ab=Number.isFinite(V)?`${Math.round(V/.04)},${Math.round(W/.04)}`:null;(0,c.useEffect)(()=>{if(!ab)return;let a=!1,b=null,c=()=>H(V,W).then(d=>{a||(d?aa(d):b=setTimeout(c,6e4))});return c(),()=>{a=!0,clearTimeout(b)}},[ab]);let ac=(a,b)=>_?I(_,a,b):0/0,ad=_&&_.resolution<60,ae=Number.isFinite(V)?Math.round(5e3*V):null,af=Number.isFinite(W)?Math.round(5e3*W):null,ag=(0,c.useMemo)(()=>{if(!z&&!_||null===ae)return{};let a=z?.shom?R(z?.shom,V,W):0/0,b=ac(V,W);return{survey:Number.isFinite(a)?a:_?.datum==="cd"?b:0/0,global:_?.datum==="msl"&&Number.isFinite(b)?b:z?.global?R(z?.global,V,W):0/0}},[z,_,ae,af]),ah=(({tideNow:a,tideHigh:b,tideLow:c,measured:d,surveyHere:e,globalHere:f})=>{let g=(a,b=L)=>Math.round(a/b)*b;if(Number.isFinite(a)){let d=Number.isFinite(b)&&Number.isFinite(c)?a-(b+c)/2:0;return{cd:g(a),msl:g(d),source:"tide"}}if(Number.isFinite(d)&&(Number.isFinite(e)||Number.isFinite(f))){let a=Number.isFinite(e)?d+e:0,b=Number.isFinite(f)?d+f:0;return{cd:g(a,.5),msl:g(b,.5),source:"sounder"}}return{cd:0,msl:0,source:"datum"}})({tideNow:p["environment.tide.heightNow"],tideHigh:p["environment.tide.heightHigh"],tideLow:p["environment.tide.heightLow"],measured:O,surveyHere:ag.survey,globalHere:ag.global}),[ai,aj]=(0,c.useState)({cd:0/0,msl:0/0});(0,c.useEffect)(()=>{let a=(a,b)=>Number.isFinite(a)?1e-6>Math.abs(a-b):!Number.isFinite(b);if(a(ai.cd,ah.cd)&&a(ai.msl,ah.msl))return;let b={cd:ah.cd,msl:ah.msl},c=setTimeout(()=>aj(b),Number.isFinite(ai.cd)||Number.isFinite(ai.msl)?2e4:0);return()=>clearTimeout(c)},[ah.cd,ah.msl,ai]);let ak=Number.isFinite(ai.cd)||!Number.isFinite(ah.cd)?ai.cd:ah.cd,al=Number.isFinite(ai.msl)||!Number.isFinite(ah.msl)?ai.msl:ah.msl,am=(0,c.useMemo)(()=>z||_?(a,b)=>{let c=z?.shom?R(z?.shom,a,b):0/0;if(Number.isFinite(c))return{h:c-ak,drying:c<6.5};let d=ac(a,b);if(Number.isFinite(d))return"cd"===_.datum?{h:d-ak,drying:d<6.5}:{h:d-al,drying:d<3};let e=z?.global?R(z?.global,a,b):0/0;return Number.isFinite(e)?{h:e-al,drying:e<3}:null}:null,[z,_,ak,al]),an=Math.round((Number.isFinite(O)?O:D+1)*2)/2,ao=(0,c.useMemo)(()=>{if(!am||!Number.isFinite(V))return am;let a=z?.shom&&Number.isFinite(R(z?.shom,V,W))||ad&&Number.isFinite(ac(V,W));return((a,b,c,d,e)=>{let f=a(b,c),g=-d;if(!f||f.h<=g)return a;let h=g-f.h,i=111320*Math.cos(b*Math.PI/180);return(d,f)=>{let g=a(d,f);if(!g)return g;let j=Math.hypot((d-b)*111320,(f-c)*i)/e;if(j>=1)return g;let k=1-j*j*(3-2*j);return{h:g.h+h*k,drying:!(k>.5)&&g.drying}}})(am,V,W,an,a?60:350)},[am,an,ae,af]),ap=(0,c.useMemo)(()=>{let a,b;if(!ao||!Number.isFinite(V))return null;let c=z?.shom||ad?240:160,e=(z?.shom,1),f=new d.CQ(6e3*C,6e3*C,c,c),g=f.attributes.position,h=new Float32Array(g.count),i=new Float32Array(g.count),j=new Float32Array(2*g.count),k=111320*Math.cos(V*Math.PI/180),l=(a=Math.round(10*V)/10,b=Math.round(10*W)/10,{east:(W-b)*111320*Math.cos(a*Math.PI/180),north:(V-a)*111320});for(let a=0;a<g.count;a++){let b=3e3*(0,q.a)(g.getX(a)/(3e3*C)),c=3e3*(0,q.a)(g.getY(a)/(3e3*C));g.setXY(a,b*C,c*C);let d=ao(V+c/111320,W+b/k),f=d?d.h:0;h[a]=-f,i[a]=+!!d?.drying,j[2*a]=l.east+b,j[2*a+1]=l.north+c,g.setZ(a,f<0?f*e*C:(.15+ +Math.min(f,4))*C)}let m=[];for(let a=0;a<g.count;a+=7)h[a]>0&&Math.hypot(g.getX(a),g.getY(a))<1500*C&&m.push(h[a]);m.sort((a,b)=>a-b);let n=m.length?[m[Math.floor(.04*m.length)],m[Math.floor(.96*m.length)]]:[0,50];f.setAttribute("aDepth",new d.f5(h,1)),f.setAttribute("aDrying",new d.f5(i,1)),f.setAttribute("aGround",new d.f5(j,2)),f.computeVertexNormals();let o=[];return(0,q._)(l.east,l.north).forEach(({east:a,north:b,step:c})=>{let d=ao(V+b/111320,W+a/k);if(!d||d.h>=-.1)return;let f=-d.h;o.push({text:$(f),danger:f<D+1,spacing:c*C,position:[a*C,d.h*e*C+2,-b*C]})}),{geometry:f,items:o,exaggeration:e,around:n,at:{east:v.x,north:v.y}}},[ao,C,D,V&&Math.round(500*V),W&&Math.round(500*W)]);(0,c.useEffect)(()=>()=>ap?.geometry.dispose(),[ap]);let aq=(0,c.useMemo)(()=>new d.Zg({uniforms:{uDanger:{value:3},uGrid:{value:1},uShallow:{value:new d.Es},uMid:{value:new d.Es},uDeep:{value:new d.Es},uLand:{value:new d.Es},uDrying:{value:new d.Es},uLine:{value:new d.Es},uDangerColor:{value:new d.Es},uFade:{value:new d.Es},uFadeNear:{value:1500},uFadeFar:{value:2100},uTime:{value:0},uAround:{value:new d.wq(0,50)}},defines:"pi"===(0,A.Z)().id?{}:{BED_TEXTURE:1},vertexShader:S,fragmentShader:T}),[]);(0,c.useEffect)(()=>{let a=aq.uniforms;a.uDanger.value=D+1,a.uGrid.value=P.grid,a.uShallow.value.set(P.shallow),a.uMid.value.set(P.mid),a.uDeep.value.set(P.deep),a.uLand.value.set(P.land),a.uDrying.value.set(P.drying),a.uLine.value.set(P.line),a.uDangerColor.value.set(P.danger),a.uFade.value.set(P.fade)},[aq,D,P]),(0,c.useEffect)(()=>()=>aq.dispose(),[aq]);let ar=(0,c.useMemo)(()=>new d.Zg({uniforms:{uColor:{value:new d.Es},uOpacity:{value:.16}},vertexShader:`
            varying float vDist;
            void main() {
                vDist = length(position.xy);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }`,fragmentShader:`
            uniform vec3 uColor;
            uniform float uOpacity;
            varying float vDist;
            void main() {
                gl_FragColor = vec4(uColor, uOpacity * (1.0 - smoothstep(1500.0, 2100.0, vDist)));
                #include <colorspace_fragment>
            }`,transparent:!0,depthWrite:!1,side:d.Vs}),[]);(0,c.useEffect)(()=>{let a=ar.uniforms;a.uColor.value.set(P.water),a.uOpacity.value=P.waterOpacity},[ar,P]),(0,c.useEffect)(()=>()=>ar.dispose(),[ar]);let as=(0,c.useRef)({x:0,z:0}),at=(0,c.useRef)(null);if((0,e.f)(({clock:a},b)=>{let c=w(b);ap&&(as.current.x=(ap.at.east-c.east)*C,as.current.z=(c.north-ap.at.north)*C,aq.uniforms.uAround.value.set(...ap.around),at.current?.position.set(as.current.x,0,as.current.z),aq.uniforms.uTime.value=a.elapsedTime%3600)}),!Number.isFinite(V))return null;if(!ap)return(0,b.jsxs)("mesh",{rotation:[-Math.PI/2,0,0],position:[0,a,0],renderOrder:-2,children:[(0,b.jsx)("circleGeometry",{args:[3e3*C*.95,64]}),(0,b.jsx)("meshBasicMaterial",{color:P.mid,transparent:!0,opacity:.55,depthWrite:!1})]});let au=ao?.(V,W),av=au?-au.h:null,aw=au&&au.h<0?au.h*ap.exaggeration*C:null,ax=Number.isFinite(O)&&Number.isFinite(av)&&"tide"===ah.source?O-av:null,ay=(Number.isFinite(O)?-O*ap.exaggeration*C:null)??aw,az=null!==ax&&Math.abs(ax)>=.3,aA=Number.isFinite(O)?O:av,aB=-D*C;return(0,b.jsxs)("group",{rotation:[0,u,0],position:[0,a,0],children:[(0,b.jsxs)("group",{ref:at,children:[(0,b.jsx)("mesh",{rotation:[-Math.PI/2,0,0],geometry:ap.geometry,material:aq,renderOrder:-2}),(0,b.jsx)(Y,{items:ap.items,palette:P})]}),l&&(0,b.jsx)(x,{geometry:ap.geometry,drift:as}),(0,b.jsx)("mesh",{rotation:[-Math.PI/2,0,0],material:ar,renderOrder:1,children:(0,b.jsx)("circleGeometry",{args:[3e3*C,96]})}),null!==ay&&ay<aB&&(0,b.jsxs)("group",{children:[(0,b.jsx)(g.f,{points:[[0,aB,0],[0,ay,0]],color:P.line,lineWidth:2,dashed:!0,dashSize:1.2,gapSize:.8}),(0,b.jsxs)("mesh",{position:[0,ay,0],rotation:[-Math.PI/2,0,0],children:[(0,b.jsx)("ringGeometry",{args:[1.2,1.8,32]}),(0,b.jsx)("meshBasicMaterial",{color:P.line,transparent:!0,opacity:.8,side:d.Vs})]}),Number.isFinite(aA)&&(0,b.jsx)(f.f,{position:[0,ay,0],zIndexRange:[5,0],style:{pointerEvents:"none"},children:(0,b.jsxs)(Z,{children:[$(aA)," m",az&&(0,b.jsxs)("span",{className:"ml-1.5 font-normal text-hud-muted",children:[r("bathymetry.chartDepth",{depth:$(av)})," ","(",ax>0?"+":"−",Math.abs(ax).toFixed(1),")"]}),"sounder"===ah.source&&(0,b.jsx)("span",{className:"ml-1.5 font-normal text-hud-muted",children:r("bathymetry.levelFromSounder")})]})})]})]})},"Y",0,J],71415)},28218,a=>{let b=(a,b,c,d,e)=>b+.5*e*(c-a+e*(2*a-5*b+4*c-d+e*(3*(b-c)+d-a))),c=[[360,120],[900,240],[1500,480]],d=a=>a*(.35+.65*Math.abs(a)**1.2);a.s(["L",0,(a,c,d,e,f)=>{if(!(e>=0&&f>=0&&e<=c-1&&f<=d-1))return 0/0;let g=Math.min(c-2,Math.floor(e)),h=Math.min(d-2,Math.floor(f)),i=e-g,j=f-h,k=h*c+g,l=a[k],m=a[k+1],n=a[k+c],o=a[k+c+1];if(g>0&&h>0&&g<c-2&&h<d-2){let d=c=>b(a[c-1],a[c],a[c+1],a[c+2],i),e=b(d(k-c),d(k),d(k+c),d(k+2*c),j);if(Number.isFinite(e))return Math.min(Math.max(e,Math.min(l,m,n,o)),Math.max(l,m,n,o))}return(l*(1-i)+m*i)*(1-j)+(n*(1-i)+o*i)*j},"W",0,a=>{let b=0,c=1,e=Math.min(1,Math.abs(a));for(let a=0;a<18;a++){let a=(b+c)/2;d(a)<e?b=a:c=a}return Math.sign(a)*(b+c)/2},"_",0,(a,b)=>{let[d]=c.map(([,a])=>a),e=c[c.length-1][0],f=[];for(let g=Math.ceil((a-e)/d);g*d<=a+e;g++)for(let h=Math.ceil((b-e)/d);h*d<=b+e;h++){let e=g*d-a,i=h*d-b,j=Math.hypot(e,i),k=c.find(([a])=>j<=a);if(k&&g*d%k[1]==0&&h*d%k[1]==0){let a=d;for(;a<1920&&g*d%(2*a)==0&&h*d%(2*a)==0;)a*=2;f.push({east:e,north:i,step:a})}}return f},"a",0,d])},97776,a=>{var b=a.i(3950);let c=["https://overpass-api.de/api/interpreter","https://maps.mail.ru/osm/tools/overpass/api/interpreter"],d=["cardinal","lateral","isolated_danger","safe_water","special_purpose"],e=`^(buoy|beacon)_(${d.join("|")})$`,f=a=>Math.round(10*a)/10,g=(a,b,c)=>{let d=c/111320,e=c/(111320*Math.max(.1,Math.cos(a*Math.PI/180))),g=[];for(let c=Math.floor((a-d)/.1);c<=Math.floor((a+d)/.1);c++)for(let a=Math.floor((b-e)/.1);a<=Math.floor((b+e)/.1);a++)g.push({s:f(.1*c),w:f(.1*a),key:`${c}:${a}`});return g},h=({s:a,w:b})=>`${c[0]}?data=${encodeURIComponent(`[out:json];node["seamark:type"~"${e}"](${a},${b},${f(a+.1)},${f(b+.1)});out body;`)}`,i=a=>a?String(a).split(";").map(a=>a.trim().toLowerCase()).filter(Boolean):[],j=a=>{let b=parseFloat(a);return Number.isFinite(b)?b:null},k=a=>{let b=a.tags||{},c=b["seamark:type"]||"",[d,...e]=c.split("_"),f=e.join("_"),g=a=>b[`seamark:${c}:${a}`],h=b["seamark:light:character"]?{character:b["seamark:light:character"],group:b["seamark:light:group"]||"",period:j(b["seamark:light:period"]),colour:i(b["seamark:light:colour"])[0]||"white"}:null;return{id:a.id,lat:a.lat,lon:a.lon,name:b["seamark:name"]||b.name||"",kind:f,beacon:"beacon"===d,category:(g("category")||"").toLowerCase(),shape:(g("shape")||"").toLowerCase(),colours:i(g("colour")),pattern:(g("colour_pattern")||"").toLowerCase(),system:(g("system")||"").toLowerCase(),height:j(g("height")),topmark:b["seamark:topmark:shape"]?{shape:b["seamark:topmark:shape"].toLowerCase(),colours:i(b["seamark:topmark:colour"])}:null,light:h}},l=0,m=a=>a.filter(a=>"node"===a.type&&Number.isFinite(a.lat)&&Number.isFinite(a.lon)).map(k).filter(a=>d.includes(a.kind)),n=async(a,d=25)=>{let g=Math.min(...a.map(a=>a.s)),i=Math.min(...a.map(a=>a.w)),j=f(Math.max(...a.map(a=>a.s))+.1),k=f(Math.max(...a.map(a=>a.w))+.1),l=`[out:json][timeout:${d}];node["seamark:type"~"${e}"](${g},${i},${j},${k});out body;`;for(let d of c)try{let c=await fetch(`${d}?data=${encodeURIComponent(l)}`,{referrerPolicy:"strict-origin-when-cross-origin"});if(!c.ok)continue;let e=await c.json();if(e.remark&&/error|timeout|runtime/i.test(e.remark))continue;let f=e.elements||[],g={};return await Promise.all(a.map(a=>{g[a.key]=f.filter(b=>b.lat>=a.s&&b.lat<a.s+.1&&b.lon>=a.w&&b.lon<a.w+.1);let c=JSON.stringify({elements:g[a.key]});return(0,b.v)(h(a),new Response(c,{headers:{"Content-Type":"application/json"}}))})),g}catch{}throw Error("Overpass unreachable")};a.s(["C",0,g,"P",0,async a=>{let c={},d=[];for(let e of a){let a=await (0,b.Y)(h(e)).catch(()=>null);a?c[e.key]=m((await a.json()).elements||[]):d.push(e)}if(d.length&&Date.now()>=l)try{let a=await n(d);Object.entries(a).forEach(([a,b])=>{c[a]=m(b)})}catch{l=Date.now()+12e4}return c},"r",0,async(a,b,c)=>{let d=g(a,b,c);return d.length?Object.keys(await n(d,90)).length:0}])}]);})()