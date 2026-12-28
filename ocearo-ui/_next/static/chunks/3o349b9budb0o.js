(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,40179,69814,a=>{var b=a.i(71645),c=a.i(85709),d=a.i(78461);let e=[5,10,15,20],f=60*e[e.length-1],g=15*Math.PI/180,h=20*Math.PI/180,i=a=>Math.atan2(Math.sin(a),Math.cos(a)),j=(a,b,c)=>Math.max(a,b)>c&&Math.max(a,b)/Math.max(Math.min(a,b),.001)>1.3,k=(a,{east:b,north:c})=>(b-a.east)*Math.sin(a.course)+(c-a.north)*Math.cos(a.course);a.s(["G",0,.3,"H",0,(a,b,c,d=144)=>{let e=a.sog>=.3,f=b(i(a.twd-a.course)),g=e&&f>.2?Math.min(1.6,Math.max(.3,a.sog/f)):1,h=Array.from({length:d+1},(e,f)=>{let h=a.twd+2*Math.PI*f/d,j=Math.abs(i(a.twd-h));return{course:h,speed:b(j)*g,noGo:j<c-1e-6}}),j=e?a.sog:f;return{...a,moving:e,spokes:h,speed:j,fastest:Math.max(...h.map(a=>a.speed)),factor:g}},"J",0,(a,b)=>Math.min(1,Math.max(34,.5*b)/Math.max(a,1e-6)),"K",0,(a,b)=>({east:Math.sin(a.course)*a.speed*b,north:Math.cos(a.course)*a.speed*b}),"P",0,12e3,"U",0,k,"V",0,(a,b)=>{if(!a)return"first";let c=k(a,b),d=(b.east-a.east)*Math.cos(a.course)-(b.north-a.north)*Math.sin(a.course);return c<-500||Math.abs(d)>Math.max(500,Math.abs(c))?"moved":b.sog<.3?null:a.moving?a.speed>0&&k(a,b)>=a.speed*e[0]*60?"reached":Math.abs(i(b.course-a.course))>g?"turned":Math.abs(i(b.twd-a.twd))>h||j(b.tws,a.tws,2)?"wind":j(b.sog,a.speed,1)?"speed":null:"started"},"W",0,f,"Y",0,e,"Z",0,({heading:a,vmc:b,targetHeading:c,upwind:d})=>{let e=b?.best?.heading??c;return Number.isFinite(e)&&Number.isFinite(a)?{heading:e,turn:i(e-a),kind:b?.best?"waypoint":d?"upwind":"downwind"}:null}],69814);let l=["navigation.speedOverGround","navigation.courseOverGroundTrue","navigation.headingTrue"];a.s(["f",0,()=>{let{heading:a,offset:e,hasFix:f}=(0,d.U)(),g=(0,c.K)(l),h=g["navigation.speedOverGround"]??0,i=g["navigation.courseOverGroundTrue"]??g["navigation.headingTrue"]??a,j=(0,b.useRef)(null),k=(0,b.useRef)(null);return(0,b.useEffect)(()=>{if(!f)return;let a=h>=.3,b=j.current;if(b&&!a&&12>Math.hypot(e.x-b.east,e.y-b.north)){j.current={...b,ve:0,vn:0};return}j.current={east:e.x,north:e.y,age:0,ve:a?Math.sin(i)*h:0,vn:a?Math.cos(i)*h:0}},[e,f,h,i]),{heading:a,hasFix:f,step:(0,b.useCallback)(a=>{let b=j.current;if(!b)return{east:0,north:0};let c=Math.min(a,.2);b.age=(b.age??0)+c;let d=Math.min(b.age,4),e=b.east+b.ve*d,f=b.north+b.vn*d,g=k.current;if(!g||Math.hypot(e-g.east,f-g.north)>200)k.current={east:e,north:f};else{let a=1-Math.exp(-3*c);g.east+=b.ve*c*(b.age<4),g.north+=b.vn*c*(b.age<4),g.east+=(e-g.east)*a,g.north+=(f-g.north)*a}return k.current},[])}}],40179)},30997,a=>{var b=a.i(71645);let c=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top,d=new Set,e=null,f=a=>Number(a.current?.dataset.rank??100),g=()=>{let a=[...document.querySelectorAll("[data-hud-solid]")].filter(a=>null!==a.offsetParent).map(a=>a.getBoundingClientRect()),b=[],e=[];[...d].sort((a,b)=>f(a)-f(b)).forEach(d=>{let f=d.current;if(!f)return;let g=f.getBoundingClientRect(),h=a.some(a=>c(g,a))||e.some(a=>c(g,a));h||e.push({left:g.left-3,right:g.right+3,top:g.top-3,bottom:g.bottom+3});let i=h?"hidden":"visible";f.style.visibility!==i&&b.push([f,i])}),b.forEach(([a,b])=>{a.style.visibility=b})};a.s(["f",0,a=>{(0,b.useEffect)(()=>(d.add(a),e||(e=setInterval(g,250)),g(),()=>{d.delete(a),d.size||(clearInterval(e),e=null)}),[a])}])},93116,a=>{var b=a.i(43476),c=a.i(71645),d=a.i(98903),e=a.i(90072);let f=`
    attribute vec3 aBase;
    attribute vec2 aDir;
    attribute vec3 aColor;
    attribute vec2 aLenSpeed;
    attribute float aSeed;
    uniform vec3 uCam;
    uniform float uTime;
    uniform float uWidth;
    uniform float uTravel;
    uniform float uPace;
    uniform float uFadeNear;
    uniform float uStill;
    uniform float uScreen;
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
        vec3 d = normalize(vec3(aDir, 0.0));
        // Still arrows stay put at full strength (a chart plotter's current arrows)
        float phase = uStill > 0.5 ? 0.5 : fract(uTime * aLenSpeed.y * uPace / max(uTravel, 1e-3) + aSeed);
        vec3 base = aBase + d * (phase - 0.5) * uTravel;
        // Turn the arrow about its axis towards the camera
        vec3 toCam = normalize(uCam - base);
        vec3 side = cross(toCam, d);
        side = length(side) < 1e-3 ? vec3(-d.y, d.x, 0.0) : normalize(side);
        // Screen-sized: lengths and width are shares of the distance to the
        // camera, so a far arrow reads as well as a near one
        float k = uScreen > 0.0 ? length(uCam - aBase) * uScreen : 1.0;
        vec3 p = base + side * position.x * uWidth * k + d * position.y * aLenSpeed.x * k;
        vColor = aColor;
        // Faded close to the camera, where an arrow would fill the view
        vAlpha = (uStill > 0.5 ? 1.0 : pow(sin(3.14159 * phase), 0.6)) * (uFadeNear > 0.0 ? smoothstep(uFadeNear * 0.5, uFadeNear, length(uCam - base)) : 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }
`,g=`
    uniform float uOpacity;
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
        gl_FragColor = vec4(vColor, vAlpha * uOpacity);
        #include <colorspace_fragment>
    }
`;a.s(["f",0,({items:a,width:h,travel:i=0,pace:j=0,opacity:k=.9,fadeNear:l=0,still:m=!1,screen:n=0,renderOrder:o=3})=>{let{geometry:p,material:q}=(0,c.useMemo)(()=>{let a,b=((a=new e.Ow).moveTo(-.16,-.5),a.lineTo(.16,-.5),a.lineTo(.16,.08),a.lineTo(.5,.08),a.lineTo(0,.5),a.lineTo(-.5,.08),a.lineTo(-.16,.08),a.closePath(),new e.pY(a)),c=new e.Kx;c.index=b.index,c.setAttribute("position",b.attributes.position),c.setAttribute("aBase",new e.VZ(new Float32Array(1200),3)),c.setAttribute("aDir",new e.VZ(new Float32Array(800),2)),c.setAttribute("aColor",new e.VZ(new Float32Array(1200),3)),c.setAttribute("aLenSpeed",new e.VZ(new Float32Array(800),2));let d=new Float32Array(400);for(let a=0;a<400;a++)d[a]=.618034*a%1;return c.setAttribute("aSeed",new e.VZ(d,1)),c.instanceCount=0,{geometry:c,material:new e.Zg({uniforms:{uCam:{value:new e.cE},uTime:{value:0},uWidth:{value:1},uTravel:{value:1},uPace:{value:1},uOpacity:{value:k},uFadeNear:{value:0},uStill:{value:0},uScreen:{value:0}},vertexShader:f,fragmentShader:g,transparent:!0,depthWrite:!1,side:e.Vs})}},[]);(0,c.useEffect)(()=>()=>{p.dispose(),q.dispose()},[p,q]),(0,c.useEffect)(()=>{let b=Math.min(a.length,400),c=p.attributes;for(let d=0;d<b;d++){let b=a[d];c.aBase.array.set([b.x,b.y,b.z],3*d),c.aDir.array.set([b.u,b.v],2*d),c.aColor.array.set(b.color,3*d),c.aLenSpeed.array.set([b.len,b.speed],2*d)}["aBase","aDir","aColor","aLenSpeed"].forEach(a=>{c[a].needsUpdate=!0}),p.instanceCount=b},[p,a]),(0,c.useEffect)(()=>{let a=q.uniforms;a.uWidth.value=h,a.uTravel.value=i,a.uPace.value=j,a.uOpacity.value=k,a.uFadeNear.value=l,a.uStill.value=+!!m,a.uScreen.value=n},[q,h,i,j,k,l,m,n]);let r=(0,c.useRef)(),s=(0,c.useMemo)(()=>new e.cE,[]);return(0,d.f)(({camera:a,clock:b})=>{r.current&&(r.current.updateWorldMatrix(!0,!1),q.uniforms.uCam.value.copy(r.current.worldToLocal(s.copy(a.position))),q.uniforms.uTime.value=b.elapsedTime)}),(0,b.jsx)("mesh",{ref:r,geometry:p,material:q,frustumCulled:!1,renderOrder:o})}])},78311,a=>{var b=a.i(43476),c=a.i(71645),d=a.i(60099),e=a.i(22831),f=a.i(93116),g=a.i(30997);let h=.1/1.943844,i=[.86,.22,.2],j=[.16,.48,.86],k=({children:a})=>{let d=(0,c.useRef)(null);return(0,g.f)(d),(0,b.jsx)("div",{ref:d,style:{transform:"translateY(-1.1rem)"},children:a})};a.s(["f",0,({items:a,width:g,screen:l=0,fadeNear:m=0,format:n=a=>a.toFixed(1),slackLabel:o="slack",maxLabels:p=12,renderOrder:q=3})=>{let{t:r}=(0,e.f)(),{borders:s,fills:t}=(0,c.useMemo)(()=>{let b=a.filter(a=>a.speed>=h);return{borders:b.map(a=>({...a,len:a.len+.5*g,color:a.trend>.05?i:a.trend<-.05?j:[.06,.09,.12]})),fills:b}},[a,g]);return(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(f.f,{items:s,width:1.35*g,screen:l,still:!0,fadeNear:m,opacity:.95,renderOrder:q}),(0,b.jsx)(f.f,{items:t,width:g,screen:l,still:!0,fadeNear:m,opacity:.95,renderOrder:q+1}),a.slice(0,p).map(a=>{let c=a.speed<h;return(0,b.jsx)(d.f,{position:[a.x,a.y,a.z],center:!0,zIndexRange:[4,0],style:{pointerEvents:"none"},children:(0,b.jsx)(k,{children:c?(0,b.jsx)("div",{className:"rounded-md border-2 border-oBlue bg-hud-bg/80 px-1.5 text-caption font-semibold uppercase tracking-wide text-hud-main whitespace-nowrap",children:r(`meteo.${o}`)}):(0,b.jsx)("div",{className:"rounded px-1 text-caption font-bold tabular-nums leading-tight whitespace-nowrap",style:{color:"#fff",background:"rgba(10, 16, 22, 0.72)"},children:n(1.943844*a.speed)})})},a.key)})]})}])},16637,a=>{var b=a.i(43476),c=a.i(71645),d=a.i(98903),e=a.i(90072),f=a.i(44729),g=a.i(69435),h=a.i(58567);let i=`
    uniform float uScale;
    varying vec2 vR;        // metres east, north of the boat
    varying vec3 vWorld;
    void main() {
        vR = position.xy / uScale;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
    }
`,j=`
    uniform sampler2D uNoise;
    uniform sampler2D uMap;
    uniform vec2 uDir;          // where the flow goes: east, north
    uniform vec2 uShift;        // the pattern under the boat, metres along and across
    uniform vec2 uBoat;         // the boat in the field, metres
    uniform float uMaxSpeed;
    uniform float uOpacity;
    uniform float uThread;      // metres between threads at 40 m
    uniform float uLee;         // 1: the boat shelters the air behind it
    uniform vec2 uWake;         // where the sheltered air lies: east, north
    uniform float uOpen;        // m around the boat left to the air of the sails
    uniform float uKeep;        // what stays of the sheet there
    uniform float uTint;        // share of the scale's colour in the threads
    uniform float uHigh;        // 0 on deck, 1 from where the chart shows
    uniform float uReach;       // how far it is drawn, scene units
    uniform float uPaws;        // 1: on deck, cat's-paws on the water in place of threads
    uniform float uMass;        // body of the sheet, between the threads
    uniform vec3 uLight;
    varying vec2 vR;
    varying vec3 vWorld;
    ${g.u}

    float threads(vec2 q, float s, float strength, float px) {
        // Slow meanders, the same for neighbouring threads
        // (waves whose lengths divide WRAP, so the pattern closes on itself)
        const float K = 6.2831853;
        q.y += s * (15.0 * sin(K * (q.x / (1200.0 * s) + q.y / (800.0 * s)))
            + 6.0 * sin(K * (q.x / (480.0 * s) - q.y / (600.0 * s)) + 1.7)
            + 1.6 * sin(K * (q.x / (150.0 * s) + q.y / (240.0 * s)) + 4.1));
        float across = q.y / (uThread * s);
        float id = floor(across);
        float x = fract(across) - 0.5;
        // Every thread has its own place, length and strength
        vec3 r = fract(sin(vec3(id * 12.9898, id * 78.233, id * 39.425)) * vec3(43758.5453, 24634.6345, 56445.2345));
        float period = 160.0 * s;
        float along = fract(q.x / period + r.x);
        float tail = smoothstep(0.0, 0.75, along) * (1.0 - smoothstep(0.93, 1.0, along));
        // Thin at the tail, full at the head
        float w = px / (uThread * s);
        float half_ = mix(0.004, 0.035, tail) * (0.5 + r.y) * (1.0 + 1.1 * uHigh);
        float off = abs(x - (r.z - 0.5) * 0.6);
        // A fine core in a soft halo
        float body = (1.0 - smoothstep(half_, half_ + max(w * 1.2, 0.02), off)) + 0.22 * (1.0 - smoothstep(0.0, 0.2, off));
        // Too close together to be told apart: their average
        body = mix(body, 0.12, smoothstep(0.35, 0.9, w));
        return body * tail * step(r.y, 0.45 + 0.55 * strength);
    }

    void main() {
        vec2 q = vec2(dot(vR, uDir), dot(vR, vec2(-uDir.y, uDir.x))) + uShift;
        float px = fwidth(dot(vR, vec2(-uDir.y, uDir.x)));
        vec2 g = vR + uBoat;
        float speed = length(flowAt(g));
        float strength = clamp(speed / uMaxSpeed, 0.0, 1.0);
        float d = distance(cameraPosition, vWorld);

        float gust = texture2D(uNoise, q / vec2(4800.0, 1920.0)).r * 0.6 + texture2D(uNoise, q / vec2(1200.0, 480.0)).r * 0.4;
        gust = smoothstep(0.40, 0.60, gust);

        // Some twenty pixels between threads, however flat they are seen; far
        // fewer on the water, a chart being under them
        float lod = clamp(log2(max(px * mix(20.0, 52.0, uPaws) / uThread, 1.0)), 0.0, 8.0);
        float s = exp2(floor(lod));
        // Taken before the scale steps, whose jumps would draw dashes
        float t = mix(threads(q, s, strength, px), threads(q, s * 2.0, strength, px), smoothstep(0.2, 0.8, fract(lod)));

        vec3 tone = texture2D(uMap, vec2(strength, 0.5)).rgb;
        vec3 c = mix(uLight, tone, uTint);
        float far = smoothstep(60.0, 1500.0, d);
        float a = t * (0.1 + 0.9 * gust) + uMass * (0.12 + 1.25 * gust) * (0.35 + 0.65 * far);
        c = mix(tone, c, clamp(t * 1.6, 0.0, 1.0));
        // From high up the wind is what one looks for: stronger
        a = mix(a, t * (0.45 + 0.75 * gust) + uMass * (0.8 + 0.8 * gust), uHigh);
        a *= smoothstep(0.0, 0.18, strength) * mix(0.55 + 0.45 * strength, 1.0, uHigh);

        // On the water, seen from the boat: patches of ruffled water running
        // down the wind, as a helmsman reads it, their grain drawn out along it
        if (uPaws > 0.5 && uHigh < 1.0) {
            float broad = texture2D(uNoise, q / vec2(2400.0, 960.0)).r * 0.62 + texture2D(uNoise, q / vec2(600.0, 200.0)).r * 0.38;
            float paw = smoothstep(0.47, 0.68, broad);
            float grain = texture2D(uNoise, q / vec2(400.0, 40.0)).r * 0.6 + texture2D(uNoise, q / vec2(150.0, 16.0)).r * 0.4;
            grain = smoothstep(0.38, 0.68, grain);
            // Smooth where it is finer than the screen
            grain = mix(grain, 0.4, smoothstep(0.25, 1.2, px));
            float ruffled = paw * (0.06 + 0.3 * grain) * (0.45 + 0.55 * strength);
            // Low over the water the patches pile up at the horizon
            ruffled *= 1.0 - 0.6 * smoothstep(150.0, 1500.0, d);
            c = mix(mix(tone, uLight, 0.75), c, uHigh);
            a = mix(ruffled, a, uHigh);
        }

        // The calm behind the sails
        float along = dot(vR, uWake);
        float width = 4.0 + max(along, 0.0) * 0.07;
        float across = dot(vR, vec2(-uWake.y, uWake.x)) / width;
        float lee = exp(-across * across) * smoothstep(-3.0, 5.0, along) * (1.0 - smoothstep(35.0, 120.0, along));
        a *= 1.0 - 0.85 * uLee * lee;
        a *= mix(1.0, max(uKeep, smoothstep(uOpen * 0.5, uOpen, length(vR))), step(0.5, uOpen) * (1.0 - uHigh));

        a *= uOpacity * fieldMask(g) * smoothstep(6.0, 22.0, d) * (1.0 - smoothstep(uReach * 0.6, uReach, length(vWorld.xz)));
        if (a < 0.004) discard;
        gl_FragColor = vec4(c, min(a, 1.0));
        #include <colorspace_fragment>
    }
`;a.s(["f",0,({fieldTexture:a,map:g,half:k,range:l,maxSpeed:m,sample:n,step:o,sheets:p,scale:q,light:r,tint:s=.5,haste:t=1,lee:u=!1,wake:v=null,opacity:w=1,renderOrder:x=3})=>{let y=(0,c.useMemo)(()=>p.map(()=>new e.Zg({uniforms:{uNoise:{value:(0,f.N)()},uMap:{value:null},uScale:{value:1},uDir:{value:new e.wq(0,1)},uShift:{value:new e.wq},uBoat:{value:new e.wq},uMaxSpeed:{value:1},uOpacity:{value:0},uThread:{value:10},uLee:{value:0},uWake:{value:new e.wq(0,1)},uOpen:{value:0},uKeep:{value:0},uPaws:{value:0},uTint:{value:.5},uMass:{value:0},uHigh:{value:0},uReach:{value:2500},uLight:{value:new e.Es},uField:{value:null},uFieldHalf:{value:1},uFieldRange:{value:1}},vertexShader:i,fragmentShader:j,transparent:!0,depthWrite:!1,side:e.Vs})),[p]);(0,c.useEffect)(()=>()=>y.forEach(a=>a.dispose()),[y]);let z=(0,c.useMemo)(()=>new e.x5(14e3,"pi"===(0,h.Z)().id?32:64),[]);(0,c.useEffect)(()=>()=>z.dispose(),[z]),(0,c.useEffect)(()=>{y.forEach((b,c)=>{let d=b.uniforms;d.uMap.value=g,d.uField.value=a,d.uFieldHalf.value=k,d.uFieldRange.value=l,d.uMaxSpeed.value=m,d.uScale.value=q,d.uThread.value=p[c].thread,d.uMass.value=p[c].mass,d.uPaws.value=+!!p[c].paws,d.uTint.value=s,d.uLee.value=+!!u,d.uOpen.value=u&&p[c].z<20?34:0,d.uKeep.value=.6*!!p[c].paws,d.uLight.value.set(r)})},[y,p,g,a,k,l,m,q,r,s,u]);let A=(0,c.useRef)({last:null,dir:null,shift:null,shown:0});return(0,d.f)(({camera:a},b)=>{let c=A.current,d=Math.min(b,.1),f=n(),g=Math.hypot(f.u,f.v);if(g>.001){let a=Math.atan2(f.u,f.v);null===c.dir&&(c.dir=a),c.dir+=Math.atan2(Math.sin(a-c.dir),Math.cos(a-c.dir))*(1-Math.exp(-(1.5*d)))}let h=o(b),i=c.last?{e:h.east-c.last.east,n:h.north-c.last.north}:{e:0,n:0};c.last={east:h.east,north:h.north},Math.hypot(i.e,i.n)>100&&(i.e=0,i.n=0);let j=Math.sin(c.dir??0),k=Math.cos(c.dir??0),l=1+a.position.length()/q/220;c.shift?.length!==p.length&&(c.shift=p.map((a,b)=>[731*b,1217*b]));let m=a.position.length(),r=e.rB.smoothstep(Math.log(m),Math.log(180),Math.log(1400)),s=Math.min(14e3,Math.max(2500,4*m));c.shown=Math.min(1,c.shown+d/.8),y.forEach((a,b)=>{let e=c.shift[b];e[0]=(e[0]+i.e*j+i.n*k-g*t*p[b].rate*l*d)%307200,e[1]=(e[1]-i.e*k+i.n*j)%307200,a.uniforms.uShift.value.set(e[0],e[1]),a.uniforms.uDir.value.set(j,k);let h=Number.isFinite(v)?v:c.dir??0;a.uniforms.uWake.value.set(Math.sin(h),Math.cos(h)),a.uniforms.uBoat.value.set(f.east,f.north),a.uniforms.uHigh.value=r,a.uniforms.uReach.value=s,a.uniforms.uOpacity.value=w*p[b].opacity*c.shown})}),p.map((a,c)=>(0,b.jsx)("mesh",{geometry:z,material:y[c],position:[0,0,a.z*q],renderOrder:x+c,frustumCulled:!1},a.z))}])},54983,a=>{var b=a.i(90072);let c={thermal:.28,magma:.3,dense:.15,deep:0,haline:.1,turbo:.08},d=a=>[parseInt(a.slice(1,3),16),parseInt(a.slice(3,5),16),parseInt(a.slice(5,7),16)],e=Object.fromEntries(Object.entries({speed:["#fffdcd","#f4eaab","#e9d889","#dbc866","#c9ba45","#b2af28","#98a512","#7c9c06","#5f920c","#448818","#287c23","#126e2a","#0b602d","#11512c","#174127","#19321e","#172313"],thermal:["#042333","#082e54","#19337c","#39339e","#563b9c","#6d4694","#83508f","#995889","#b15f82","#c76676","#de7065","#ef7e52","#f99242","#fcaa3c","#f9c441","#f3df4c","#e8fa5b"],haline:["#2a186c","#2e1d93","#2034a2","#0f4a98","#0f5b90","#1c6a8c","#297789","#338588","#3c9387","#44a184","#4faf7e","#5fbe75","#78cb68","#9bd55c","#c1dd64","#e1e57c","#fdef9a"],deep:["#fdfecc","#ddf2ba","#bbe6ac","#98daa4","#78cea3","#62bfa4","#55aea3","#4e9ea1","#488e9e","#437f9a","#3f6f97","#3e5f93","#404d8c","#413e76","#3b325c","#322643","#281a2c"],ice:["#040613","#13132a","#212041","#2e2c5a","#383975","#3e478f","#3f57a3","#3e69b0","#427bb7","#4b8bbd","#579cc3","#67adc9","#79bed0","#92ced7","#afdde1","#cdecef","#eafdfd"],dense:["#e6f1f1","#cbe4e8","#b1d6e3","#9ac8e2","#86b9e3","#79a9e4","#7397e4","#7584df","#7871d5","#7960c7","#784eb3","#753d9d","#6f2e85","#66216c","#5a1851","#491238","#360e24"],magma:["#000004","#0a0822","#1d1147","#36106b","#51127c","#6a1c81","#832681","#9c2e7f","#b73779","#cf4070","#e55064","#f4695c","#fb8761","#fea571","#fec287","#fde0a1","#fcfdbf"],viridis:["#440154","#48186a","#472d7b","#424086","#3b528b","#33638d","#2c728e","#26828e","#21918c","#1f9f88","#27ad81","#3dbc74","#5cc863","#81d34d","#aadc32","#d5e21a","#fde725"],turbo:["#30123b","#4040a2","#466be3","#4294ff","#28bceb","#18ddc2","#32f298","#6dfe62","#a4fc3c","#cbed34","#ecd13a","#fdae35","#fb8122","#ec530f","#d23105","#ac1701","#7a0403"]}).map(([a,b])=>[a,b.map(d)])),f=(a,b)=>{let c=e[a]||e.speed,d=Math.min(1,Math.max(0,Number.isFinite(b)?b:0))*(c.length-1),f=Math.min(c.length-2,Math.floor(d)),g=d-f;return c[f].map((a,b)=>a+(c[f+1][b]-a)*g)};a.s(["Y",0,a=>{let d=new Uint8Array(1024),e=c[a]||0;for(let b=0;b<256;b++){let[c,g,h]=f(a,e+(1-e)*b/255);d.set([Math.round(c),Math.round(g),Math.round(h),255],4*b)}let g=new b.U7(d,256,1,b.W1);return g.magFilter=b.VV,g.minFilter=b.VV,g.colorSpace=b.nj,g.needsUpdate=!0,g},"b",0,a=>{let b=c[a]||0,d=Array.from({length:9},(c,d)=>{let[e,g,h]=f(a,b+(1-b)*d/8);return`rgb(${Math.round(e)},${Math.round(g)},${Math.round(h)})`});return`linear-gradient(to right, ${d.join(", ")})`},"t",0,f])},33227,a=>{var b=a.i(3950),c=a.i(34186);let d={key:null,at:0,field:null},e=.5/1.943844,f=null,g=new Set,h=(a,b,c,d)=>({lat:a+(d/8*2-1)*12e3/6371e3*180/Math.PI,lon:b+(c/8*2-1)*12e3/(6371e3*Math.cos(a*Math.PI/180))*180/Math.PI}),i=(a,b)=>{let c=[],d=[];for(let e=0;e<9;e++)for(let f=0;f<9;f++){let g=h(a,b,f,e);c.push(g.lat.toFixed(4)),d.push(g.lon.toFixed(4))}return`https://marine-api.open-meteo.com/v1/marine?latitude=${c.join(",")}&longitude=${d.join(",")}&hourly=ocean_current_velocity,ocean_current_direction&forecast_hours=48&timezone=GMT`};a.s(["I",0,()=>f,"_",0,a=>(g.add(a),()=>g.delete(a)),"b",0,a=>{let b=1.943844*Math.max(e,a?.max||0);return f=a?Math.ceil(4*b)/4/1.943844:null,g.forEach(a=>a(f)),f},"n",0,(a,b,c,d)=>{let e=new Float32Array(81).fill(c*Math.sin(d)),f=new Float32Array(81).fill(c*Math.cos(d));return{origin:{lat:a,lon:b},start:Date.now(),hours:1,grid:9,half:12e3,u:[e],v:[f],max:c,source:"boat"}},"o",0,async(a,e)=>{let f=`${a.toFixed(1)},${e.toFixed(1)}`;if(d.field&&d.key===f&&Date.now()-d.at<18e5)return(0,c.f)(d.field);let g=await (0,b.t)(i(a,e),{kind:"forecast"});if(!g.ok)throw Error(`Open-Meteo marine ${g.status}`);let h=await g.json(),j=Array.isArray(h)?h:[h],k=j[0]?.hourly?.time||[],l=k.length,m=[],n=[];for(let a=0;a<l;a++){let b=new Float32Array(81),c=new Float32Array(81);j.forEach((d,e)=>{let f=(d.hourly.ocean_current_velocity[a]??0)/3.6,g=(d.hourly.ocean_current_direction[a]??0)*Math.PI/180;b[e]=f*Math.sin(g),c[e]=f*Math.cos(g)}),m.push(b),n.push(c)}let o=0;m.forEach((a,b)=>a.forEach((a,c)=>{o=Math.max(o,Math.hypot(a,n[b][c]))}));let p=(0,c.f)({origin:{lat:a,lon:e},start:Date.parse(`${k[0]}Z`),hours:l,grid:9,half:12e3,u:m,v:n,max:o,source:"open-meteo"});return d={key:f,at:Date.now(),field:p},p},"w",0,i])},69435,a=>{var b=a.i(71645),c=a.i(90072),d=a.i(3666);let e=40,f=`
    uniform sampler2D uField;
    uniform float uFieldHalf;
    uniform float uFieldRange;
    vec2 flowAt(vec2 g) {
        vec2 t = g / (2.0 * uFieldHalf) + 0.5;
        return (texture2D(uField, t).rg - 0.5) * 2.0 * uFieldRange;
    }
    // 1 inside the field, fading to 0 over its outer tenth
    float fieldMask(vec2 g) {
        vec2 a = abs(g) / uFieldHalf;
        return 1.0 - smoothstep(0.85, 1.0, max(a.x, a.y));
    }
`;a.s(["K",0,(a,f,g=e)=>{let h=(0,b.useMemo)(()=>{let a=new c.U7(new Uint8Array(16384),64,64,c.W1);return a.magFilter=c.VV,a.minFilter=c.VV,a.wrapS=c.Jr,a.wrapT=c.Jr,a},[]);return(0,b.useEffect)(()=>{if(!a)return;let b=h.image.data,c=a.half??d.q;for(let e=0;e<64;e++)for(let h=0;h<64;h++){let i=(0,d.N)(a,(h/63*2-1)*c,(e/63*2-1)*c,f),j=(64*e+h)*4;b[j]=Math.round(255*Math.min(1,Math.max(0,.5+i.u/(2*g)))),b[j+1]=Math.round(255*Math.min(1,Math.max(0,.5+i.v/(2*g)))),b[j+2]=0,b[j+3]=255}h.needsUpdate=!0},[h,a,f,g]),(0,b.useEffect)(()=>()=>h.dispose(),[h]),h},"S",0,e,"u",0,f])},88608,a=>{let b=0,c=new Set,d={},e=new Set;a.s(["D",0,a=>(c.add(a),()=>c.delete(a)),"G",0,()=>b,"J",0,a=>(e.add(a),()=>e.delete(a)),"T",0,(a,b)=>{d={...d,[a]:b},e.forEach(a=>a(d))},"f",0,()=>d,"w",0,a=>{b=Math.max(0,a),c.forEach(a=>a(b))}])},18032,a=>{var b=a.i(90072);a.s(["H",0,({cx:a,cy:b,radius:c,step:d,near:e,originE:f=0,originN:g=0,max:h=60})=>{let i=[],j=Math.ceil((f-c)/d),k=Math.floor((f+c)/d),l=Math.ceil((g-c)/d),m=Math.floor((g+c)/d);for(let h=j;h<=k;h++)for(let j=l;j<=m;j++){let k=h*d,l=j*d;if(Math.hypot(k-f,l-g)>c)continue;let m=Math.hypot(k-a,l-b),n=m<=e?0:Math.ceil(Math.log2(m/e)),o=2**n;h%o==0&&j%o==0&&i.push({e:k,n:l,d:m})}return i.sort((a,b)=>a.d-b.d).slice(0,h)},"X",0,(a,b)=>a.length===b.length&&a.every((a,c)=>{let d=b[c];return a.key===d.key&&.005>Math.abs(a.speed-d.speed)&&Math.sign(Math.round(20*a.trend))===Math.sign(Math.round(20*d.trend))&&.001>Math.abs(a.len-d.len)&&a.x===d.x&&a.y===d.y}),"z",0,(a,c,d,e=.9,f=60)=>{let g=new b.cE;a.updateWorldMatrix(!0,!1);let h=d.getBoundingClientRect(),i="u"<typeof document?[]:[...document.querySelectorAll("[data-hud-solid]")].filter(a=>null!==a.offsetParent).map(a=>a.getBoundingClientRect()).filter(a=>a.width>0&&a.height>0);return(b,d,j)=>{if(g.set(b,d,j),a.localToWorld(g).project(c),g.z>=1||Math.abs(g.x)>e||Math.abs(g.y)>e)return!1;let k=h.left+(g.x+1)/2*h.width,l=h.top+(1-g.y)/2*h.height;return!i.some(a=>k>a.left-f&&k<a.right+f&&l>a.top-f&&l<a.bottom+f)}}])},54735,a=>{var b=a.i(71645),c=a.i(85709),d=a.i(33227),e=a.i(88608),f=a.i(3666),g=a.i(86091),h=a.i(54983),i=a.i(18032),j=a.i(58567);let k=["navigation.position","environment.current"];a.s(["F",0,.018,"G",0,()=>{let a=(0,c.K)(k),h=a["navigation.position"],i=a["environment.current"],j=(0,b.useSyncExternalStore)(e.D,e.G,e.G),[l,m]=(0,b.useState)(1),n=h?.latitude,o=h?.longitude,p=Number.isFinite(n)?`${n.toFixed(1)},${o.toFixed(1)}`:null,q=(0,g.f)(p,d.o,(a,b)=>Number.isFinite(i?.drift)&&Number.isFinite(i?.setTrue)?(0,d.n)(a,b,i.drift,i.setTrue):null);(0,b.useEffect)(()=>{m((0,d.b)(q)??1)},[q]),(0,b.useEffect)(()=>()=>(0,d.b)(null),[]);let r=Number.isFinite(n)?Math.round(100*n):null,s=Number.isFinite(o)?Math.round(100*o):null;return(0,b.useEffect)(()=>{if(!q||null===r)return;let a=(o-q.origin.lon)*Math.PI/180*6371e3*Math.cos(q.origin.lat*Math.PI/180),b=(n-q.origin.lat)*Math.PI/180*6371e3,c=Array.from({length:q.hours},(c,d)=>{let e=(0,f.N)(q,a,b,d);return Math.hypot(e.u,e.v)});return(0,e.T)("current",{start:q.start,values:c,top:q.max}),()=>(0,e.T)("current",null)},[q,r,s]),{field:q,hour:j,top:l,lat:n,lon:o}},"K",0,({field:a,hour:b,top:c,mapName:d,refE:e,refN:g,cx:k,cy:l,heightM:m,scale:n,radius:o,z:p,isWater:q=()=>!0,onScreen:r=()=>!0})=>{let s=Math.min(1e3,Math.max(60,10*Math.round(2.4*m/10))),t="pi"===(0,j.Z)().id?5:8,u=(0,i.H)({cx:k,cy:l,radius:o,step:s,near:3*s,originE:e,originN:g,max:400}),v=[];return u.forEach(({e:i,n:j})=>{if(v.length>=t||15>Math.hypot(i-e,j-g))return;let k=(i-e)*n,l=(j-g)*n;if(!r(k,l,p)||!q(k,l))return;let m=(0,f.N)(a,i,j,b),o=Math.hypot(m.u,m.v);if(o<.005)return;let s=(0,f.N)(a,i,j,b+1),u=Math.min(1,o/c),[w,x,y]=(0,h.t)(d,.28+.72*u);v.push({key:`${i},${j}`,x:k,y:l,z:p,u:m.u,v:m.v,speed:o,trend:Math.hypot(s.u,s.v)-o,color:[w/255,x/255,y/255],len:.11*(.4+.6*u)})}),v},"N",0,"thermal"])},86091,a=>{var b=a.i(71645),c=a.i(34186);a.s(["f",0,(a,d,e)=>{let[f,g]=(0,b.useState)(null),h=(0,b.useRef)(e);return(0,b.useEffect)(()=>{h.current=e}),(0,b.useEffect)(()=>{if(!a)return;let b=!1,e=null,[f,i]=a.split(",").map(Number),j=()=>d(f,i).then(a=>{b||g(a)}).catch(()=>{if(b)return;let a=h.current(f,i);g(b=>{let d=(a=>{try{return a&&(0,c.f)(a)}catch{return null}})(b);return d&&"boat"!==d.source&&d.origin.lat===f&&d.origin.lon===i?d:a??d}),clearTimeout(e),e=setTimeout(j,18e4)});j();let k=setInterval(j,6e5);return()=>{b=!0,clearInterval(k),clearTimeout(e)}},[a,d]),f}])},3666,34186,a=>{var b=a.i(3950);let c=(a,b=Date.now())=>{let c=Math.floor((b-a.start)/36e5);if(!(c>0))return a;if(c>=a.hours)throw Error("The forecast kept on this display is over");let d={...a,start:a.start+36e5*c,hours:a.hours-c};for(let b of["u","v","rain"])a[b]&&(d[b]=a[b].slice(c));return d};a.s(["f",0,c],34186);let d={key:null,at:0,field:null},e=(a,b,c,d)=>({lat:a+(d/8*2-1)*4e4/6371e3*180/Math.PI,lon:b+(c/8*2-1)*4e4/(6371e3*Math.cos(a*Math.PI/180))*180/Math.PI}),f=(a,b)=>{let c=[],d=[];for(let f=0;f<9;f++)for(let g=0;g<9;g++){let h=e(a,b,g,f);c.push(h.lat.toFixed(4)),d.push(h.lon.toFixed(4))}return`https://api.open-meteo.com/v1/forecast?latitude=${c.join(",")}&longitude=${d.join(",")}&hourly=wind_speed_10m,wind_direction_10m&wind_speed_unit=ms&forecast_hours=48&timezone=GMT`},g=[[0,[98,113,183]],[1,[57,97,159]],[3,[74,148,169]],[5,[77,141,123]],[7,[83,165,83]],[9,[53,159,53]],[11,[167,157,81]],[13,[159,127,58]],[15,[161,108,92]],[17,[129,58,78]],[19,[175,80,136]],[21,[117,74,147]],[24,[109,97,163]],[27,[68,105,141]],[29,[92,144,152]],[36,[125,68,165]]];a.s(["A",0,async(a,e)=>{let g=`${a.toFixed(1)},${e.toFixed(1)}`;if(d.field&&d.key===g&&Date.now()-d.at<18e5)return c(d.field);let h=f(a,e),i=await (0,b.t)(h,{kind:"forecast"});if(!i.ok)throw Error(`Open-Meteo ${i.status}`);let j=await i.json(),k=Array.isArray(j)?j:[j],l=k[0]?.hourly?.time||[],m=l.length,n=[],o=[];for(let a=0;a<m;a++){let b=new Float32Array(81),c=new Float32Array(81);k.forEach((d,e)=>{let f=d.hourly.wind_speed_10m[a]??0,g=(d.hourly.wind_direction_10m[a]??0)*Math.PI/180;b[e]=-f*Math.sin(g),c[e]=-f*Math.cos(g)}),n.push(b),o.push(c)}let p=c({origin:{lat:a,lon:e},start:Date.parse(`${l[0]}Z`),hours:m,u:n,v:o,source:"open-meteo"});return d={key:g,at:Date.now(),field:p},p},"N",0,(a,b,c,d=0)=>{let e=a.grid??9,f=a.half??4e4,g=Math.min(e-1.001,Math.max(0,(b/f+1)/2*(e-1))),h=Math.min(e-1.001,Math.max(0,(c/f+1)/2*(e-1))),i=Math.floor(g),j=Math.floor(h),k=g-i,l=h-j,m=Math.min(a.hours-1,Math.max(0,Math.floor(d))),n=Math.min(a.hours-1,m+1),o=Math.min(1,Math.max(0,d-m)),p=(a,b)=>{let c=a[b],d=j*e+i;return(c[d]*(1-k)+c[d+1]*k)*(1-l)+(c[d+e]*(1-k)+c[d+e+1]*k)*l};return{u:p(a.u,m)*(1-o)+p(a.u,n)*o,v:p(a.v,m)*(1-o)+p(a.v,n)*o}},"S",0,g,"m",0,(a,b,c,d)=>{let e=new Float32Array(81).fill(-c*Math.sin(d)),f=new Float32Array(81).fill(-c*Math.cos(d));return{origin:{lat:a,lon:b},start:Date.now(),hours:1,u:[e],v:[f],source:"boat"}},"q",0,4e4,"u",0,a=>{if(a<=g[0][0])return g[0][1];for(let b=1;b<g.length;b++)if(a<=g[b][0]){let[c,d]=g[b-1],[e,f]=g[b],h=(a-c)/(e-c);return d.map((a,b)=>a+(f[b]-a)*h)}return g[g.length-1][1]},"x",0,f],3666)},44729,a=>{var b=a.i(90072);let c=null;a.s(["N",0,()=>{if(c)return c;let a=1,d=()=>(a=16807*a%0x7fffffff)/0x7fffffff,e=new Float32Array(262144);for(let a=0,b=.5;a<4;a++,b/=2){let c=32*2**a,f=Float32Array.from({length:c*c},d);for(let a=0;a<512;a++){let d=a/512*c,g=Math.floor(d),h=(d-g)**2*(3-2*(d-g));for(let d=0;d<512;d++){let i=d/512*c,j=Math.floor(i),k=(i-j)**2*(3-2*(i-j)),l=(a,b)=>f[b%c*c+a%c];e[512*a+d]+=b*((l(j,g)*(1-k)+l(j+1,g)*k)*(1-h)+(l(j,g+1)*(1-k)+l(j+1,g+1)*k)*h)}}}let f=Uint16Array.from(e,b.km.toHalfFloat);return(c=new b.U7(f,512,512,b.Tr,b.HN)).wrapS=b.FP,c.wrapT=b.FP,c.magFilter=b.VV,c.minFilter=b.Q4,c.generateMipmaps=!0,c.anisotropy=4,c.needsUpdate=!0,c},"t",0,32])},3950,a=>{let b="ocearo-offline-v2",c=["ocearo-offline-v1"],d=!1,e=async(a,{kind:e="tile",priority:f="auto"}={})=>{if(!("u">typeof caches))return fetch(a,{referrerPolicy:"strict-origin-when-cross-origin"});d||(d=!0,c.forEach(a=>caches.delete(a).catch(()=>{})));let g=await caches.open(b);if("tile"===e){let b=await g.match(a);if(b)return b}try{let b=await fetch(a,{mode:"cors",priority:f,referrerPolicy:"strict-origin-when-cross-origin"});if(b.ok)await g.put(a,b.clone());else{let b=await g.match(a);if(b)return b}return b}catch(c){let b=await g.match(a);if(b)return b;throw c}},f=(a,b,c,d)=>{if(a.includes("{bbox}")){let e=40075016.68557849/2**b,f=-20037508.342789244+c*e,g=20037508.342789244-d*e,h=[f,g-e,f+e,g].map(a=>a.toFixed(2)).join(",");return a.replace("{bbox}",h)}return a.replace("{z}",b).replace("{x}",c).replace("{y}",d)},g=(a,b,c,d)=>{let e=2**d,f=(a,b)=>({x:Math.floor((b+180)/360*e),y:Math.floor((1-Math.log(Math.tan(a*Math.PI/180)+1/Math.cos(a*Math.PI/180))/Math.PI)/2*e)}),g=c/111320,h=c/(111320*Math.cos(a*Math.PI/180)),i=f(a+g,b-h),j=f(a-g,b+h),k=[];for(let a=i.x;a<=j.x;a++)for(let b=i.y;b<=j.y;b++)k.push({z:d,x:a,y:b});return k};a.s(["F",0,async(a,{priority:b}={})=>{let c=await e(a,{kind:"tile",priority:b});if(!c.ok)throw Error(`${c.status} ${a}`);return createImageBitmap(await c.blob())},"K",0,async({lat:a,lon:b,radiusM:c,layers:d,urls:h=[],onProgress:i})=>{let j=[];for(let{template:e,zooms:h}of d)for(let d of h)for(let h of g(a,b,c,d))j.push(f(e,h.z,h.x,h.y));j.push(...h);let k=0,l=0,m=[...j];return await Promise.all(Array.from({length:4},async()=>{for(;m.length;){let a=m.shift();try{!(await e(a,{kind:a.includes("forecast")?"forecast":"tile"})).ok&&l++}catch{l++}k++,i?.(k,j.length,l)}})),{done:k,failed:l,total:j.length}},"Y",0,async a=>{if(!("u">typeof caches))return null;let c=await caches.open(b);return await c.match(a)||null},"d",0,f,"q",0,()=>"u">typeof caches?caches.delete(b):Promise.resolve(!1),"t",0,e,"u",0,async()=>{if(navigator.storage?.estimate){let{usage:a}=await navigator.storage.estimate();return a}return null},"v",0,async(a,c)=>{if(!("u">typeof caches))return!1;let d=await caches.open(b);return await d.put(a,c),!0}])}]);})()