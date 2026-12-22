(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,43758,a=>{var b=a.i(43476),c=a.i(71645),d=a.i(90072),e=a.i(38408),f=a.i(92923),g=f,h=a.i(30728);class i extends h.f{constructor(){super(),this.isLineGeometry=!0,this.type="LineGeometry"}setPositions(a){let b=a.length-3,c=new Float32Array(2*b);for(let d=0;d<b;d+=3)c[2*d]=a[d],c[2*d+1]=a[d+1],c[2*d+2]=a[d+2],c[2*d+3]=a[d+3],c[2*d+4]=a[d+4],c[2*d+5]=a[d+5];return super.setPositions(c),this}setColors(a){let b=a.length-3,c=new Float32Array(2*b);for(let d=0;d<b;d+=3)c[2*d]=a[d],c[2*d+1]=a[d+1],c[2*d+2]=a[d+2],c[2*d+3]=a[d+3],c[2*d+4]=a[d+4],c[2*d+5]=a[d+5];return super.setColors(c),this}setFromPoints(a){let b=a.length-1,c=new Float32Array(6*b);for(let d=0;d<b;d++)c[6*d]=a[d].x,c[6*d+1]=a[d].y,c[6*d+2]=a[d].z||0,c[6*d+3]=a[d+1].x,c[6*d+4]=a[d+1].y,c[6*d+5]=a[d+1].z||0;return super.setPositions(c),this}fromLine(a){let b=a.geometry;return this.setPositions(b.attributes.position.array),this}}var j=a.i(27530);class k extends g.f{constructor(a=new i,b=new j.f({color:0xffffff*Math.random()})){super(a,b),this.isLine2=!0,this.type="Line2"}}let l=a=>a instanceof d.cE||a instanceof d.$i?[a.x,a.y,a.z]:a instanceof d.wq?[a.x,a.y,0]:Array.isArray(a)?2===a.length?[a[0],a[1],0]:[a[0],a[1],a[2]]:[a,0,0],m=a=>a instanceof d.Es?a.toArray():a,n=(0,c.forwardRef)(function({points:a,color:d=0xffffff,vertexColors:g,linewidth:n,lineWidth:o,segments:p,dashed:q,...r},s){let t=(0,e.f)(a=>a.size),u=(0,c.useMemo)(()=>p?new f.f:new k,[p]),[v]=(0,c.useState)(()=>new j.f),w=g?.[0]?.length===4?4:3,x=a.flatMap(l),y=x.join(","),z=g?g.flatMap(m):null,A=z?z.join(","):"",B=(0,c.useMemo)(()=>{let a=p?new h.f:new i;return a.setPositions(x),z&&a.setColors(z,w),a},[y,A,p,w]);return(0,c.useLayoutEffect)(()=>{u.computeLineDistances()},[B,u]),(0,c.useLayoutEffect)(()=>{q?v.defines.USE_DASH="":delete v.defines.USE_DASH,v.needsUpdate=!0},[q,v]),(0,c.useEffect)(()=>()=>B.dispose(),[B]),(0,c.useEffect)(()=>()=>v.dispose(),[v]),(0,b.jsxs)("primitive",{object:u,ref:s,...r,children:[(0,b.jsx)("primitive",{object:B,attach:"geometry"}),(0,b.jsx)("primitive",{object:v,attach:"material",color:g?0xffffff:d,vertexColors:!!g,resolution:[t.width,t.height],linewidth:n??o??1,dashed:q,transparent:4===w,...r})]})});a.s(["f",0,n],43758)},83646,a=>{var b=a.i(67561);a.s(["f",0,()=>(0,b.w)().tokens])},58567,a=>{let b;var c=a.i(83402);let d=/v3d|videocore|llvmpipe|swiftshader/i,e=/android|iphone|ipad|ipod|mobile/i;a.s(["Z",0,()=>{let a=c.default.get("renderQuality")||"auto";return"pi"===a||"auto"===a&&(()=>{if("u"<typeof navigator)return!1;if(d.test((()=>{if(void 0!==b)return b;b="";try{let a=document.createElement("canvas").getContext("webgl"),c=a?.getExtension("WEBGL_debug_renderer_info");b=String(a?.getParameter(c?c.UNMASKED_RENDERER_WEBGL:a.RENDERER)||""),a?.getExtension("WEBGL_lose_context")?.loseContext()}catch{}return b})()))return!0;if(e.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Macintosh/.test(navigator.userAgent))return!1;if(/aarch64|armv7|armv8|arm64|raspbian|raspberry/i.test(navigator.userAgent))return!0;let a=navigator.hardwareConcurrency||8,c=navigator.deviceMemory||8;return a<=4&&c<=4})()?{id:"pi",fps:30,dpr:.75,antialias:!1}:{id:"high",fps:60,dpr:Math.min(window.devicePixelRatio||1,2.5),antialias:!0}},"p",0,["auto","high","pi"]])},60099,31067,a=>{let b,c;function d(){return(d=Object.assign.bind()).apply(null,arguments)}a.s(["f",()=>d],31067);var e=a.i(71645),f=a.i(88014),g=a.i(90072),h=a.i(38408),i=a.i(98903);let j=new g.cE,k=new g.cE,l=new g.cE,m=new g.wq;function n(a,b,c){let d=j.setFromMatrixPosition(a.matrixWorld);d.project(b);let e=c.width/2,f=c.height/2;return[d.x*e+e,-(d.y*f)+f]}let o=a=>1e-10>Math.abs(a)?0:a;function p(a,b,c=""){let d="matrix3d(";for(let c=0;16!==c;c++)d+=o(b[c]*a.elements[c])+(15!==c?",":")");return c+d}let q=(b=[1,-1,1,1,1,-1,1,1,1,-1,1,1,1,-1,1,1],a=>p(a,b)),r=(c=a=>[1/a,1/a,1/a,1,-1/a,-1/a,-1/a,-1,1/a,1/a,1/a,1,1,1,1,1],(a,b)=>p(a,c(b),"translate(-50%,-50%)")),s=e.forwardRef(({children:a,eps:b=.001,style:c,className:p,prepend:s,center:t,fullscreen:u,portal:v,distanceFactor:w,sprite:x=!1,transform:y=!1,occlude:z,onOcclude:A,castShadow:B,receiveShadow:C,material:D,geometry:E,zIndexRange:F=[0x1000037,0],calculatePosition:G=n,as:H="div",wrapperClass:I,pointerEvents:J="auto",...K},L)=>{let{gl:M,camera:N,scene:O,size:P,raycaster:Q,events:R,viewport:S}=(0,h.f)(),[T]=e.useState(()=>document.createElement(H)),U=e.useRef(null),V=e.useRef(null),W=e.useRef(0),X=e.useRef([0,0]),Y=e.useRef(null),Z=e.useRef(null),$=(null==v?void 0:v.current)||R.connected||M.domElement.parentNode,_=e.useRef(null),aa=e.useRef(!1),ab=e.useMemo(()=>{var a;return z&&"blending"!==z||Array.isArray(z)&&z.length&&(a=z[0])&&"object"==typeof a&&"current"in a},[z]);e.useLayoutEffect(()=>{let a=M.domElement;z&&"blending"===z?(a.style.zIndex=`${Math.floor(F[0]/2)}`,a.style.position="absolute",a.style.pointerEvents="none"):(a.style.zIndex=null,a.style.position=null,a.style.pointerEvents=null)},[z]),e.useLayoutEffect(()=>{if(V.current){let a=U.current=f.createRoot(T);if(O.updateMatrixWorld(),y)T.style.cssText="position:absolute;top:0;left:0;pointer-events:none;overflow:hidden;";else{let a=G(V.current,N,P);T.style.cssText=`position:absolute;top:0;left:0;transform:translate3d(${a[0]}px,${a[1]}px,0);transform-origin:0 0;`}return $&&(s?$.prepend(T):$.appendChild(T)),()=>{$&&$.removeChild(T),a.unmount()}}},[$,y]),e.useLayoutEffect(()=>{I&&(T.className=I)},[I]);let ac=e.useMemo(()=>y?{position:"absolute",top:0,left:0,width:P.width,height:P.height,transformStyle:"preserve-3d",pointerEvents:"none"}:{position:"absolute",transform:t?"translate3d(-50%,-50%,0)":"none",...u&&{top:-P.height/2,left:-P.width/2,width:P.width,height:P.height},...c},[c,t,u,P,y]),ad=e.useMemo(()=>({position:"absolute",pointerEvents:J}),[J]);e.useLayoutEffect(()=>{var b,d;aa.current=!1,y?null==(b=U.current)||b.render(e.createElement("div",{ref:Y,style:ac},e.createElement("div",{ref:Z,style:ad},e.createElement("div",{ref:L,className:p,style:c,children:a})))):null==(d=U.current)||d.render(e.createElement("div",{ref:L,style:ac,className:p,children:a}))});let ae=e.useRef(!0);(0,i.f)(a=>{if(V.current){N.updateMatrixWorld(),V.current.updateWorldMatrix(!0,!1);let a=y?X.current:G(V.current,N,P);if(y||Math.abs(W.current-N.zoom)>b||Math.abs(X.current[0]-a[0])>b||Math.abs(X.current[1]-a[1])>b){var c;let b,d,e,f,h=(c=V.current,b=j.setFromMatrixPosition(c.matrixWorld),d=k.setFromMatrixPosition(N.matrixWorld),e=b.sub(d),f=N.getWorldDirection(l),e.angleTo(f)>Math.PI/2),i=!1;ab&&(Array.isArray(z)?i=z.map(a=>a.current):"blending"!==z&&(i=[O]));let n=ae.current;i?ae.current=function(a,b,c,d){let e=j.setFromMatrixPosition(a.matrixWorld),f=e.clone();f.project(b),m.set(f.x,f.y),c.setFromCamera(m,b);let g=c.intersectObjects(d,!0);if(g.length){let a=g[0].distance;return e.distanceTo(c.ray.origin)<a}return!0}(V.current,N,Q,i)&&!h:ae.current=!h,n!==ae.current&&(A?A(!ae.current):T.style.display=ae.current?"block":"none");let p=Math.floor(F[0]/2),s=z?ab?[F[0],p]:[p-1,0]:F;if(T.style.zIndex=`${function(a,b,c){if(b instanceof g.zm||b instanceof g.Sc){let d=j.setFromMatrixPosition(a.matrixWorld),e=k.setFromMatrixPosition(b.matrixWorld),f=d.distanceTo(e),g=(c[1]-c[0])/(b.far-b.near),h=c[1]-g*b.far;return Math.round(g*f+h)}}(V.current,N,s)}`,y){let[a,b]=[P.width/2,P.height/2],c=N.projectionMatrix.elements[5]*b,{isOrthographicCamera:d,top:e,left:f,bottom:g,right:h}=N,i=q(N.matrixWorldInverse),j=d?`scale(${c})translate(${o(-(h+f)/2)}px,${o((e+g)/2)}px)`:`translateZ(${c}px)`,k=V.current.matrixWorld;x&&((k=N.matrixWorldInverse.clone().transpose().copyPosition(k).scale(V.current.scale)).elements[3]=k.elements[7]=k.elements[11]=0,k.elements[15]=1),T.style.width=P.width+"px",T.style.height=P.height+"px",T.style.perspective=d?"":`${c}px`,Y.current&&Z.current&&(Y.current.style.transform=`${j}${i}translate(${a}px,${b}px)`,Z.current.style.transform=r(k,1/((w||10)/400)))}else{let b=void 0===w?1:function(a,b){if(b instanceof g.Sc)return b.zoom;if(!(b instanceof g.zm))return 1;{let c=j.setFromMatrixPosition(a.matrixWorld),d=k.setFromMatrixPosition(b.matrixWorld);return 1/(2*Math.tan(b.fov*Math.PI/180/2)*c.distanceTo(d))}}(V.current,N)*w;T.style.transform=`translate3d(${a[0]}px,${a[1]}px,0) scale(${b})`}X.current=a,W.current=N.zoom}}if(!ab&&_.current&&!aa.current)if(y){if(Y.current){let a=Y.current.children[0];if(null!=a&&a.clientWidth&&null!=a&&a.clientHeight){let{isOrthographicCamera:b}=N;if(b||E)K.scale&&(Array.isArray(K.scale)?K.scale instanceof g.cE?_.current.scale.copy(K.scale.clone().divideScalar(1)):_.current.scale.set(1/K.scale[0],1/K.scale[1],1/K.scale[2]):_.current.scale.setScalar(1/K.scale));else{let b=(w||10)/400,c=a.clientWidth*b,d=a.clientHeight*b;_.current.scale.set(c,d,1)}aa.current=!0}}}else{let b=T.children[0];if(null!=b&&b.clientWidth&&null!=b&&b.clientHeight){let a=1/S.factor,c=b.clientWidth*a,d=b.clientHeight*a;_.current.scale.set(c,d,1),aa.current=!0}_.current.lookAt(a.camera.position)}});let af=e.useMemo(()=>({vertexShader:y?void 0:`
          /*
            This shader is from the THREE's SpriteMaterial.
            We need to turn the backing plane into a Sprite
            (make it always face the camera) if "transfrom"
            is false.
          */
          #include <common>

          void main() {
            vec2 center = vec2(0., 1.);
            float rotation = 0.0;

            // This is somewhat arbitrary, but it seems to work well
            // Need to figure out how to derive this dynamically if it even matters
            float size = 0.03;

            vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
            vec2 scale;
            scale.x = length( vec3( modelMatrix[ 0 ].x, modelMatrix[ 0 ].y, modelMatrix[ 0 ].z ) );
            scale.y = length( vec3( modelMatrix[ 1 ].x, modelMatrix[ 1 ].y, modelMatrix[ 1 ].z ) );

            bool isPerspective = isPerspectiveMatrix( projectionMatrix );
            if ( isPerspective ) scale *= - mvPosition.z;

            vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale * size;
            vec2 rotatedPosition;
            rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
            rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
            mvPosition.xy += rotatedPosition;

            gl_Position = projectionMatrix * mvPosition;
          }
      `,fragmentShader:`
        void main() {
          gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
        }
      `}),[y]);return e.createElement("group",d({},K,{ref:V}),z&&!ab&&e.createElement("mesh",{castShadow:B,receiveShadow:C,ref:_},E||e.createElement("planeGeometry",null),D||e.createElement("shaderMaterial",{side:g.Vs,vertexShader:af.vertexShader,fragmentShader:af.fragmentShader})))});a.s(["f",0,s],60099)},98903,a=>{var b=a.i(30353);a.s(["f",()=>b.F])},92923,30728,27530,a=>{let b,c;var d=a.i(90072),e=d;let f=new e.VQ,g=new e.cE;class h extends e.Kx{constructor(){super(),this.isLineSegmentsGeometry=!0,this.type="LineSegmentsGeometry",this.setIndex([0,2,1,2,3,1,2,4,3,4,5,3,4,6,5,6,7,5]),this.setAttribute("position",new e.ki([-1,2,0,1,2,0,-1,1,0,1,1,0,-1,0,0,1,0,0,-1,-1,0,1,-1,0],3)),this.setAttribute("uv",new e.ki([-1,2,1,2,-1,1,1,1,-1,-1,1,-1,-1,-2,1,-2],2))}applyMatrix4(a){let b=this.attributes.instanceStart,c=this.attributes.instanceEnd;return void 0!==b&&(b.applyMatrix4(a),c.applyMatrix4(a),b.needsUpdate=!0),null!==this.boundingBox&&this.computeBoundingBox(),null!==this.boundingSphere&&this.computeBoundingSphere(),this}setPositions(a){let b;a instanceof Float32Array?b=a:Array.isArray(a)&&(b=new Float32Array(a));let c=this.attributes.instanceStart;if(void 0!==c&&c.count===b.length/6)c.data.array=b,c.data.needsUpdate=!0;else{let a=new e.hC(b,6,1);this.setAttribute("instanceStart",new e.Zq(a,3,0)),this.setAttribute("instanceEnd",new e.Zq(a,3,3))}return this.instanceCount=this.attributes.instanceStart.count,this.computeBoundingBox(),this.computeBoundingSphere(),this}setColors(a){let b;a instanceof Float32Array?b=a:Array.isArray(a)&&(b=new Float32Array(a));let c=this.attributes.instanceColorStart;if(void 0!==c&&c.count===b.length/6)c.data.array=b,c.data.needsUpdate=!0;else{let a=new e.hC(b,6,1);this.setAttribute("instanceColorStart",new e.Zq(a,3,0)),this.setAttribute("instanceColorEnd",new e.Zq(a,3,3))}return this}fromWireframeGeometry(a){return this.setPositions(a.attributes.position.array),this}fromEdgesGeometry(a){return this.setPositions(a.attributes.position.array),this}fromMesh(a){return this.fromWireframeGeometry(new e.nw(a.geometry)),this}fromLineSegments(a){let b=a.geometry;return this.setPositions(b.attributes.position.array),this}computeBoundingBox(){null===this.boundingBox&&(this.boundingBox=new e.VQ);let a=this.attributes.instanceStart,b=this.attributes.instanceEnd;void 0!==a&&void 0!==b&&(this.boundingBox.setFromBufferAttribute(a),f.setFromBufferAttribute(b),this.boundingBox.union(f))}computeBoundingSphere(){null===this.boundingSphere&&(this.boundingSphere=new e.L0),null===this.boundingBox&&this.computeBoundingBox();let a=this.attributes.instanceStart,b=this.attributes.instanceEnd;if(void 0!==a&&void 0!==b){let c=this.boundingSphere.center;this.boundingBox.getCenter(c);let d=0;for(let e=0,f=a.count;e<f;e++)g.fromBufferAttribute(a,e),d=Math.max(d,c.distanceToSquared(g)),g.fromBufferAttribute(b,e),d=Math.max(d,c.distanceToSquared(g));this.boundingSphere.radius=Math.sqrt(d),isNaN(this.boundingSphere.radius)&&console.error("THREE.LineSegmentsGeometry.computeBoundingSphere(): Computed radius is NaN. The instanced position data is likely to have NaN values.",this)}}toJSON(){}}a.s(["f",0,h],30728);var i=a.i(8560),j=d;i.O.line={worldUnits:{value:1},linewidth:{value:1},resolution:{value:new j.wq},dashOffset:{value:0},dashScale:{value:1},dashSize:{value:1},gapSize:{value:1}},i._.line={uniforms:j.SP.merge([i.O.common,i.O.fog,i.O.line]),vertexShader:`
		#include <common>
		#include <color_pars_vertex>
		#include <fog_pars_vertex>
		#include <logdepthbuf_pars_vertex>
		#include <clipping_planes_pars_vertex>

		uniform float linewidth;
		uniform vec2 resolution;

		attribute vec3 instanceStart;
		attribute vec3 instanceEnd;

		attribute vec3 instanceColorStart;
		attribute vec3 instanceColorEnd;

		#ifdef WORLD_UNITS

			varying vec4 worldPos;
			varying vec3 worldStart;
			varying vec3 worldEnd;

			#ifdef USE_DASH

				varying vec2 vUv;

			#endif

		#else

			varying vec2 vUv;

		#endif

		#ifdef USE_DASH

			uniform float dashScale;
			attribute float instanceDistanceStart;
			attribute float instanceDistanceEnd;
			varying float vLineDistance;

		#endif

		float trimSegmentAlpha( const in vec4 start, const in vec4 end ) {

			// compute the interpolation factor needed to trim the segment so it terminates
			// between the camera plane and the near plane

			// conservative estimate of the near plane
			float a = projectionMatrix[ 2 ][ 2 ]; // 3nd entry in 3th column
			float b = projectionMatrix[ 3 ][ 2 ]; // 3nd entry in 4th column

			// we need different nearEstimate formula for reversed and default depth buffer
			// a is positive with a reversed depth buffer so it can be used for controlling the code flow
			float nearEstimate = ( a > 0.0 ) ? ( - b / ( a + 1.0 ) ) : ( - 0.5 * b / a );

			return ( nearEstimate - start.z ) / ( end.z - start.z );

		}

		void main() {

			#ifdef USE_COLOR

				vColor.xyz = ( position.y < 0.5 ) ? instanceColorStart : instanceColorEnd;

			#endif

			float aspect = resolution.x / resolution.y;

			// camera space
			vec4 start = modelViewMatrix * vec4( instanceStart, 1.0 );
			vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );

			#ifdef USE_DASH

				float lineDistanceStart = dashScale * instanceDistanceStart;
				float lineDistanceEnd = dashScale * instanceDistanceEnd;

			#endif

			#ifdef WORLD_UNITS

				worldStart = start.xyz;
				worldEnd = end.xyz;

			#else

				vUv = uv;

			#endif

			// special case for perspective projection, and segments that terminate either in, or behind, the camera plane
			// clearly the gpu firmware has a way of addressing this issue when projecting into ndc space
			// but we need to perform ndc-space calculations in the shader, so we must address this issue directly
			// perhaps there is a more elegant solution -- WestLangley

			bool perspective = ( projectionMatrix[ 2 ][ 3 ] == - 1.0 ); // 4th entry in the 3rd column

			if ( perspective ) {

				if ( start.z < 0.0 && end.z >= 0.0 ) {

					float alpha = trimSegmentAlpha( start, end );
					end.xyz = mix( start.xyz, end.xyz, alpha );

					#ifdef USE_DASH

						lineDistanceEnd = mix( lineDistanceStart, lineDistanceEnd, alpha );

					#endif

				} else if ( end.z < 0.0 && start.z >= 0.0 ) {

					float alpha = trimSegmentAlpha( end, start );
					start.xyz = mix( end.xyz, start.xyz, alpha );

					#ifdef USE_DASH

						lineDistanceStart = mix( lineDistanceEnd, lineDistanceStart, alpha );

					#endif

				}

			}

			#ifdef USE_DASH

				vLineDistance = ( position.y < 0.5 ) ? lineDistanceStart : lineDistanceEnd;
				vUv = uv;

			#endif

			// clip space
			vec4 clipStart = projectionMatrix * start;
			vec4 clipEnd = projectionMatrix * end;

			// ndc space
			vec3 ndcStart = clipStart.xyz / clipStart.w;
			vec3 ndcEnd = clipEnd.xyz / clipEnd.w;

			// direction
			vec2 dir = ndcEnd.xy - ndcStart.xy;

			// account for clip-space aspect ratio
			dir.x *= aspect;
			dir = normalize( dir );

			#ifdef WORLD_UNITS

				vec3 worldDir = normalize( end.xyz - start.xyz );
				vec3 tmpFwd = perspective ? normalize( mix( start.xyz, end.xyz, 0.5 ) ) : vec3( 0.0, 0.0, - 1.0 );
				vec3 worldUp = normalize( cross( worldDir, tmpFwd ) );
				vec3 worldFwd = cross( worldDir, worldUp );
				worldPos = position.y < 0.5 ? start: end;

				// height offset
				float hw = linewidth * 0.5;
				worldPos.xyz += position.x < 0.0 ? hw * worldUp : - hw * worldUp;

				// don't extend the line if we're rendering dashes because we
				// won't be rendering the endcaps
				#ifndef USE_DASH

					// cap extension
					worldPos.xyz += position.y < 0.5 ? - hw * worldDir : hw * worldDir;

					// add width to the box
					worldPos.xyz += worldFwd * hw;

					// endcaps
					if ( position.y > 1.0 || position.y < 0.0 ) {

						worldPos.xyz -= worldFwd * 2.0 * hw;

					}

				#endif

				// project the worldpos
				vec4 clip = projectionMatrix * worldPos;

				// shift the depth of the projected points so the line
				// segments overlap neatly
				vec3 clipPose = ( position.y < 0.5 ) ? ndcStart : ndcEnd;

				// only shift the depth of vertices in front of the camera (#35137)
				if ( clip.w > 0.0 ) clip.z = clipPose.z * clip.w;

			#else

				vec2 offset = vec2( dir.y, - dir.x );
				// undo aspect ratio adjustment
				dir.x /= aspect;
				offset.x /= aspect;

				// sign flip
				if ( position.x < 0.0 ) offset *= - 1.0;

				// endcaps
				if ( position.y < 0.0 ) {

					offset += - dir;

				} else if ( position.y > 1.0 ) {

					offset += dir;

				}

				// adjust for linewidth
				offset *= linewidth;

				// adjust for clip-space to screen-space conversion // maybe resolution should be based on viewport ...
				offset /= resolution.y;

				// select end
				vec4 clip = ( position.y < 0.5 ) ? clipStart : clipEnd;

				// back to clip space
				offset *= clip.w;

				clip.xy += offset;

			#endif

			gl_Position = clip;

			vec4 mvPosition = ( position.y < 0.5 ) ? start : end; // this is an approximation

			#include <logdepthbuf_vertex>
			#include <clipping_planes_vertex>
			#include <fog_vertex>

		}
		`,fragmentShader:`
		uniform vec3 diffuse;
		uniform float opacity;
		uniform float linewidth;

		#ifdef USE_DASH

			uniform float dashOffset;
			uniform float dashSize;
			uniform float gapSize;

		#endif

		varying float vLineDistance;

		#ifdef WORLD_UNITS

			varying vec4 worldPos;
			varying vec3 worldStart;
			varying vec3 worldEnd;

			#ifdef USE_DASH

				varying vec2 vUv;

			#endif

		#else

			varying vec2 vUv;

		#endif

		#include <common>
		#include <color_pars_fragment>
		#include <fog_pars_fragment>
		#include <logdepthbuf_pars_fragment>
		#include <clipping_planes_pars_fragment>

		vec2 closestLineToLine(vec3 p1, vec3 p2, vec3 p3, vec3 p4) {

			float mua;
			float mub;

			vec3 p13 = p1 - p3;
			vec3 p43 = p4 - p3;

			vec3 p21 = p2 - p1;

			float d1343 = dot( p13, p43 );
			float d4321 = dot( p43, p21 );
			float d1321 = dot( p13, p21 );
			float d4343 = dot( p43, p43 );
			float d2121 = dot( p21, p21 );

			float denom = d2121 * d4343 - d4321 * d4321;

			float numer = d1343 * d4321 - d1321 * d4343;

			mua = numer / denom;
			mua = clamp( mua, 0.0, 1.0 );
			mub = ( d1343 + d4321 * ( mua ) ) / d4343;
			mub = clamp( mub, 0.0, 1.0 );

			return vec2( mua, mub );

		}

		void main() {

			float alpha = opacity;
			vec4 diffuseColor = vec4( diffuse, alpha );

			#include <clipping_planes_fragment>

			#ifdef USE_DASH

				if ( vUv.y < - 1.0 || vUv.y > 1.0 ) discard; // discard endcaps

				if ( mod( vLineDistance + dashOffset, dashSize + gapSize ) > dashSize ) discard; // todo - FIX

			#endif

			#ifdef WORLD_UNITS

				float len;

				if ( isOrthographic ) {

					// View rays are parallel to the z axis so the distance reduces to camera-space XY
					vec2 lineDir = worldEnd.xy - worldStart.xy;
					float t = clamp( dot( worldPos.xy - worldStart.xy, lineDir ) / dot( lineDir, lineDir ), 0.0, 1.0 );
					len = length( worldStart.xy + lineDir * t - worldPos.xy );

				} else {

					// Find the closest points on the view ray and the line segment
					vec3 rayEnd = normalize( worldPos.xyz ) * 1e5;
					vec3 lineDir = worldEnd - worldStart;
					vec2 params = closestLineToLine( worldStart, worldEnd, vec3( 0.0, 0.0, 0.0 ), rayEnd );

					vec3 p1 = worldStart + lineDir * params.x;
					vec3 p2 = rayEnd * params.y;
					vec3 delta = p1 - p2;
					len = length( delta );

				}

				float norm = len / linewidth;

				#ifndef USE_DASH

					#ifdef USE_ALPHA_TO_COVERAGE

						float dnorm = fwidth( norm );
						alpha = 1.0 - smoothstep( 0.5 - dnorm, 0.5 + dnorm, norm );

					#else

						if ( norm > 0.5 ) {

							discard;

						}

					#endif

				#endif

			#else

				#ifdef USE_ALPHA_TO_COVERAGE

					// artifacts appear on some hardware if a derivative is taken within a conditional
					float a = vUv.x;
					float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
					float len2 = a * a + b * b;
					float dlen = fwidth( len2 );

					if ( abs( vUv.y ) > 1.0 ) {

						alpha = 1.0 - smoothstep( 1.0 - dlen, 1.0 + dlen, len2 );

					}

				#else

					if ( abs( vUv.y ) > 1.0 ) {

						float a = vUv.x;
						float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
						float len2 = a * a + b * b;

						if ( len2 > 1.0 ) discard;

					}

				#endif

			#endif

			#include <logdepthbuf_fragment>
			#include <color_fragment>

			gl_FragColor = vec4( diffuseColor.rgb, alpha );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>
			#include <fog_fragment>
			#include <premultiplied_alpha_fragment>

		}
		`};class k extends j.Zg{constructor(a){super({type:"LineMaterial",uniforms:j.SP.clone(i._.line.uniforms),vertexShader:i._.line.vertexShader,fragmentShader:i._.line.fragmentShader,clipping:!0}),this.isLineMaterial=!0,this.setValues(a)}get color(){return this.uniforms.diffuse.value}set color(a){this.uniforms.diffuse.value=a}get worldUnits(){return"WORLD_UNITS"in this.defines}set worldUnits(a){!0===a!==this.worldUnits&&(this.needsUpdate=!0),!0===a?this.defines.WORLD_UNITS="":delete this.defines.WORLD_UNITS}get linewidth(){return this.uniforms.linewidth.value}set linewidth(a){this.uniforms.linewidth&&(this.uniforms.linewidth.value=a)}get dashed(){return"USE_DASH"in this.defines}set dashed(a){!0===a!==this.dashed&&(this.needsUpdate=!0),!0===a?this.defines.USE_DASH="":delete this.defines.USE_DASH}get dashScale(){return this.uniforms.dashScale.value}set dashScale(a){this.uniforms.dashScale.value=a}get dashSize(){return this.uniforms.dashSize.value}set dashSize(a){this.uniforms.dashSize.value=a}get dashOffset(){return this.uniforms.dashOffset.value}set dashOffset(a){this.uniforms.dashOffset.value=a}get gapSize(){return this.uniforms.gapSize.value}set gapSize(a){this.uniforms.gapSize.value=a}get opacity(){return this.uniforms.opacity.value}set opacity(a){this.uniforms&&(this.uniforms.opacity.value=a)}get resolution(){return this.uniforms.resolution.value}set resolution(a){this.uniforms.resolution.value.copy(a)}get alphaToCoverage(){return"USE_ALPHA_TO_COVERAGE"in this.defines}set alphaToCoverage(a){this.defines&&(!0===a!==this.alphaToCoverage&&(this.needsUpdate=!0),!0===a?this.defines.USE_ALPHA_TO_COVERAGE="":delete this.defines.USE_ALPHA_TO_COVERAGE)}}a.s(["f",0,k],27530);let l=new d.$i,m=new d.cE,n=new d.cE,o=new d.$i,p=new d.$i,q=new d.$i,r=new d.cE,s=new d.nd,t=new d._i,u=new d.cE,v=new d.VQ,w=new d.L0,x=new d.$i;function y(a,b,d){return x.set(0,0,-b,1).applyMatrix4(a.projectionMatrix),x.multiplyScalar(1/x.w),x.x=c/d.width,x.y=c/d.height,x.applyMatrix4(a.projectionMatrixInverse),x.multiplyScalar(1/x.w),Math.abs(Math.max(x.x,x.y))}class z extends d.kE{constructor(a=new h,b=new k({color:0xffffff*Math.random()})){super(a,b),this.isLineSegments2=!0,this.type="LineSegments2"}computeLineDistances(){let a=this.geometry,b=a.attributes.instanceStart,c=a.attributes.instanceEnd,e=new Float32Array(2*b.count);for(let a=0,d=0,f=b.count;a<f;a++,d+=2)m.fromBufferAttribute(b,a),n.fromBufferAttribute(c,a),e[d]=0===d?0:e[d-1],e[d+1]=e[d]+m.distanceTo(n);let f=a.attributes.instanceDistanceStart;if(void 0!==f&&f.count===b.count)f.data.array=e,f.data.needsUpdate=!0;else{let b=new d.hC(e,2,1);a.setAttribute("instanceDistanceStart",new d.Zq(b,1,0)),a.setAttribute("instanceDistanceEnd",new d.Zq(b,1,1))}return this}raycast(a,e){let f,g,h=this.material.worldUnits,i=a.camera;if(null!==i||h||console.error('LineSegments2: "Raycaster.camera" needs to be set in order to raycast against LineSegments2 while worldUnits is set to false.'),!1===h&&(0===this.material.resolution.x||0===this.material.resolution.y))return;let j=void 0!==a.params.Line2&&a.params.Line2.threshold||0;b=a.ray;let k=this.matrixWorld,l=this.geometry,m=this.material;if(c=m.linewidth+j,null===l.boundingSphere&&l.computeBoundingSphere(),w.copy(l.boundingSphere).applyMatrix4(k),h)f=.5*c;else{let a=Math.max(i.near,w.distanceToPoint(b.origin));f=y(i,a,m.resolution)}if(w.radius+=f,!1!==b.intersectsSphere(w)){if(null===l.boundingBox&&l.computeBoundingBox(),v.copy(l.boundingBox).applyMatrix4(k),h)g=.5*c;else{let a=Math.max(i.near,v.distanceToPoint(b.origin));g=y(i,a,m.resolution)}v.expandByScalar(g),!1!==b.intersectsBox(v)&&(h?function(a,e){let f=a.matrixWorld,g=a.geometry,h=g.attributes.instanceStart,i=g.attributes.instanceEnd,j=Math.min(g.instanceCount,h.count);for(let g=0;g<j;g++){t.start.fromBufferAttribute(h,g),t.end.fromBufferAttribute(i,g),t.applyMatrix4(f);let j=new d.cE,k=new d.cE;b.distanceSqToSegment(t.start,t.end,k,j),k.distanceTo(j)<.5*c&&e.push({point:k,pointOnLine:j,distance:b.origin.distanceTo(k),object:a,face:null,faceIndex:g,uv:null,uv1:null})}}(this,e):function(a,e,f){let g=e.projectionMatrix,h=a.material.resolution,i=a.matrixWorld,j=a.geometry,k=j.attributes.instanceStart,l=j.attributes.instanceEnd,m=Math.min(j.instanceCount,k.count),n=-e.near;b.at(1,q),q.w=1,q.applyMatrix4(e.matrixWorldInverse),q.applyMatrix4(g),q.multiplyScalar(1/q.w),q.x*=h.x/2,q.y*=h.y/2,q.z=0,r.copy(q),s.multiplyMatrices(e.matrixWorldInverse,i);for(let e=0;e<m;e++){if(o.fromBufferAttribute(k,e),p.fromBufferAttribute(l,e),o.w=1,p.w=1,o.applyMatrix4(s),p.applyMatrix4(s),o.z>n&&p.z>n)continue;if(o.z>n){let a=o.z-p.z,b=(o.z-n)/a;o.lerp(p,b)}else if(p.z>n){let a=p.z-o.z,b=(p.z-n)/a;p.lerp(o,b)}o.applyMatrix4(g),p.applyMatrix4(g),o.multiplyScalar(1/o.w),p.multiplyScalar(1/p.w),o.x*=h.x/2,o.y*=h.y/2,p.x*=h.x/2,p.y*=h.y/2,t.start.copy(o),t.start.z=0,t.end.copy(p),t.end.z=0;let j=t.closestPointToPointParameter(r,!0);t.at(j,u);let m=d.rB.lerp(o.z,p.z,j),q=m>=-1&&m<=1,v=r.distanceTo(u)<.5*c;if(q&&v){t.start.fromBufferAttribute(k,e),t.end.fromBufferAttribute(l,e),t.start.applyMatrix4(i),t.end.applyMatrix4(i);let c=new d.cE,g=new d.cE;b.distanceSqToSegment(t.start,t.end,g,c),f.push({point:g,pointOnLine:c,distance:b.origin.distanceTo(g),object:a,face:null,faceIndex:e,uv:null,uv1:null})}}}(this,i,e))}}onBeforeRender(a){let b=this.material.uniforms;b&&b.resolution&&(a.getViewport(l),this.material.uniforms.resolution.value.set(l.z,l.w))}}a.s(["f",0,z],92923)},55838,(a,b,c)=>{var d=a.r(71645),e="function"==typeof Object.is?Object.is:function(a,b){return a===b&&(0!==a||1/a==1/b)||a!=a&&b!=b},f=d.useState,g=d.useEffect,h=d.useLayoutEffect,i=d.useDebugValue;function j(a){var b=a.getSnapshot;a=a.value;try{var c=b();return!e(a,c)}catch(a){return!0}}var k="u"<typeof window||void 0===window.document||void 0===window.document.createElement?function(a,b){return b()}:function(a,b){var c=b(),d=f({inst:{value:c,getSnapshot:b}}),e=d[0].inst,k=d[1];return h(function(){e.value=c,e.getSnapshot=b,j(e)&&k({inst:e})},[a,c,b]),g(function(){return j(e)&&k({inst:e}),a(function(){j(e)&&k({inst:e})})},[a]),i(c),c};c.useSyncExternalStore=void 0!==d.useSyncExternalStore?d.useSyncExternalStore:k},52822,(a,b,c)=>{var d=a.r(71645),e=a.r(2239),f="function"==typeof Object.is?Object.is:function(a,b){return a===b&&(0!==a||1/a==1/b)||a!=a&&b!=b},g=e.useSyncExternalStore,h=d.useRef,i=d.useEffect,j=d.useMemo,k=d.useDebugValue;c.useSyncExternalStoreWithSelector=function(a,b,c,d,e){var l=h(null);if(null===l.current){var m={hasValue:!1,value:null};l.current=m}else m=l.current;var n=g(a,(l=j(function(){function a(a){if(!i){if(i=!0,g=a,a=d(a),void 0!==e&&m.hasValue){var b=m.value;if(e(b,a))return h=b}return h=a}if(b=h,f(g,a))return b;var c=d(a);return void 0!==e&&e(b,c)?(g=a,b):(g=a,h=c)}var g,h,i=!1,j=void 0===c?null:c;return[function(){return a(b())},null===j?void 0:function(){return a(j())}]},[b,c,d,e]))[0],l[1]);return i(function(){m.hasValue=!0,m.value=n},[n]),k(n),n}},2239,(a,b,c)=>{b.exports=a.r(55838)},30224,(a,b,c)=>{b.exports=a.r(52822)}]);})()