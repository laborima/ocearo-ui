(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,78461,a=>{var b=a.i(71645),c=a.i(85709),d=a.i(67561);let e=["navigation.headingTrue","navigation.headingMagnetic","navigation.courseOverGroundTrue","navigation.courseOverGroundMagnetic","navigation.position"],f=null;a.s(["I",0,()=>f,"U",0,()=>{let{convertLatLonToXY:a}=(0,d.w)(),g=(0,c.K)(e),h=g["navigation.headingTrue"]??g["navigation.headingMagnetic"]??g["navigation.courseOverGroundTrue"]??g["navigation.courseOverGroundMagnetic"],i=Number.isFinite(h),j=g["navigation.position"],k=Number.isFinite(j?.latitude)&&Number.isFinite(j?.longitude);return{heading:i?h:0,offset:(0,b.useMemo)(()=>{if(!k)return{x:0,y:0};let b={lat:j.latitude,lon:j.longitude};return a(b,(f||(f=b),f))},[j,k,a]),hasFix:k,hasHeading:i}}])},38408,a=>{var b=a.i(30353);a.s(["f",()=>b.D])},66936,(a,b,c)=>{function d(a,b){var c=a.length;for(a.push(b);0<c;){var d=c-1>>>1,e=a[d];if(0<g(e,b))a[d]=b,a[c]=e,c=d;else break}}function e(a){return 0===a.length?null:a[0]}function f(a){if(0===a.length)return null;var b=a[0],c=a.pop();if(c!==b){a[0]=c;for(var d=0,e=a.length,f=e>>>1;d<f;){var h=2*(d+1)-1,i=a[h],j=h+1,k=a[j];if(0>g(i,c))j<e&&0>g(k,i)?(a[d]=k,a[j]=c,d=j):(a[d]=i,a[h]=c,d=h);else if(j<e&&0>g(k,c))a[d]=k,a[j]=c,d=j;else break}}return b}function g(a,b){var c=a.sortIndex-b.sortIndex;return 0!==c?c:a.id-b.id}if(c.unstable_now=void 0,"object"==typeof performance&&"function"==typeof performance.now){var h,i=performance;c.unstable_now=function(){return i.now()}}else{var j=Date,k=j.now();c.unstable_now=function(){return j.now()-k}}var l=[],m=[],n=1,o=null,p=3,q=!1,r=!1,s=!1,t=!1,u="function"==typeof setTimeout?setTimeout:null,v="function"==typeof clearTimeout?clearTimeout:null,w="u">typeof setImmediate?setImmediate:null;function x(a){for(var b=e(m);null!==b;){if(null===b.callback)f(m);else if(b.startTime<=a)f(m),b.sortIndex=b.expirationTime,d(l,b);else break;b=e(m)}}function y(a){if(s=!1,x(a),!r)if(null!==e(l))r=!0,z||(z=!0,h());else{var b=e(m);null!==b&&H(y,b.startTime-a)}}var z=!1,A=-1,B=5,C=-1;function D(){return!!t||!(c.unstable_now()-C<B)}function E(){if(t=!1,z){var a=c.unstable_now();C=a;var b=!0;try{a:{r=!1,s&&(s=!1,v(A),A=-1),q=!0;var d=p;try{b:{for(x(a),o=e(l);null!==o&&!(o.expirationTime>a&&D());){var g=o.callback;if("function"==typeof g){o.callback=null,p=o.priorityLevel;var i=g(o.expirationTime<=a);if(a=c.unstable_now(),"function"==typeof i){o.callback=i,x(a),b=!0;break b}o===e(l)&&f(l),x(a)}else f(l);o=e(l)}if(null!==o)b=!0;else{var j=e(m);null!==j&&H(y,j.startTime-a),b=!1}}break a}finally{o=null,p=d,q=!1}}}finally{b?h():z=!1}}}if("function"==typeof w)h=function(){w(E)};else if("u">typeof MessageChannel){var F=new MessageChannel,G=F.port2;F.port1.onmessage=E,h=function(){G.postMessage(null)}}else h=function(){u(E,0)};function H(a,b){A=u(function(){a(c.unstable_now())},b)}c.unstable_IdlePriority=5,c.unstable_ImmediatePriority=1,c.unstable_LowPriority=4,c.unstable_NormalPriority=3,c.unstable_Profiling=null,c.unstable_UserBlockingPriority=2,c.unstable_cancelCallback=function(a){a.callback=null},c.unstable_forceFrameRate=function(a){0>a||125<a?console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported"):B=0<a?Math.floor(1e3/a):5},c.unstable_getCurrentPriorityLevel=function(){return p},c.unstable_next=function(a){switch(p){case 1:case 2:case 3:var b=3;break;default:b=p}var c=p;p=b;try{return a()}finally{p=c}},c.unstable_requestPaint=function(){t=!0},c.unstable_runWithPriority=function(a,b){switch(a){case 1:case 2:case 3:case 4:case 5:break;default:a=3}var c=p;p=a;try{return b()}finally{p=c}},c.unstable_scheduleCallback=function(a,b,f){var g=c.unstable_now();switch(f="object"==typeof f&&null!==f&&"number"==typeof(f=f.delay)&&0<f?g+f:g,a){case 1:var i=-1;break;case 2:i=250;break;case 5:i=0x3fffffff;break;case 4:i=1e4;break;default:i=5e3}return i=f+i,a={id:n++,callback:b,priorityLevel:a,startTime:f,expirationTime:i,sortIndex:-1},f>g?(a.sortIndex=f,d(m,a),null===e(l)&&a===e(m)&&(s?(v(A),A=-1):s=!0,H(y,f-g))):(a.sortIndex=i,d(l,a),r||q||(r=!0,z||(z=!0,h()))),a},c.unstable_shouldYield=D,c.unstable_wrapCallback=function(a){var b=p;return function(){var c=p;p=b;try{return a.apply(this,arguments)}finally{p=c}}}},89499,(a,b,c)=>{b.exports=a.r(66936)},92923,30728,27530,a=>{let b,c;var d=a.i(90072),e=d;let f=new e.VQ,g=new e.cE;class h extends e.Kx{constructor(){super(),this.isLineSegmentsGeometry=!0,this.type="LineSegmentsGeometry",this.setIndex([0,2,1,2,3,1,2,4,3,4,5,3,4,6,5,6,7,5]),this.setAttribute("position",new e.ki([-1,2,0,1,2,0,-1,1,0,1,1,0,-1,0,0,1,0,0,-1,-1,0,1,-1,0],3)),this.setAttribute("uv",new e.ki([-1,2,1,2,-1,1,1,1,-1,-1,1,-1,-1,-2,1,-2],2))}applyMatrix4(a){let b=this.attributes.instanceStart,c=this.attributes.instanceEnd;return void 0!==b&&(b.applyMatrix4(a),c.applyMatrix4(a),b.needsUpdate=!0),null!==this.boundingBox&&this.computeBoundingBox(),null!==this.boundingSphere&&this.computeBoundingSphere(),this}setPositions(a){let b;a instanceof Float32Array?b=a:Array.isArray(a)&&(b=new Float32Array(a));let c=this.attributes.instanceStart;if(void 0!==c&&c.count===b.length/6)c.data.array=b,c.data.needsUpdate=!0;else{let a=new e.hC(b,6,1);this.setAttribute("instanceStart",new e.Zq(a,3,0)),this.setAttribute("instanceEnd",new e.Zq(a,3,3))}return this.instanceCount=this.attributes.instanceStart.count,this.computeBoundingBox(),this.computeBoundingSphere(),this}setColors(a){let b;a instanceof Float32Array?b=a:Array.isArray(a)&&(b=new Float32Array(a));let c=this.attributes.instanceColorStart;if(void 0!==c&&c.count===b.length/6)c.data.array=b,c.data.needsUpdate=!0;else{let a=new e.hC(b,6,1);this.setAttribute("instanceColorStart",new e.Zq(a,3,0)),this.setAttribute("instanceColorEnd",new e.Zq(a,3,3))}return this}fromWireframeGeometry(a){return this.setPositions(a.attributes.position.array),this}fromEdgesGeometry(a){return this.setPositions(a.attributes.position.array),this}fromMesh(a){return this.fromWireframeGeometry(new e.nw(a.geometry)),this}fromLineSegments(a){let b=a.geometry;return this.setPositions(b.attributes.position.array),this}computeBoundingBox(){null===this.boundingBox&&(this.boundingBox=new e.VQ);let a=this.attributes.instanceStart,b=this.attributes.instanceEnd;void 0!==a&&void 0!==b&&(this.boundingBox.setFromBufferAttribute(a),f.setFromBufferAttribute(b),this.boundingBox.union(f))}computeBoundingSphere(){null===this.boundingSphere&&(this.boundingSphere=new e.L0),null===this.boundingBox&&this.computeBoundingBox();let a=this.attributes.instanceStart,b=this.attributes.instanceEnd;if(void 0!==a&&void 0!==b){let c=this.boundingSphere.center;this.boundingBox.getCenter(c);let d=0;for(let e=0,f=a.count;e<f;e++)g.fromBufferAttribute(a,e),d=Math.max(d,c.distanceToSquared(g)),g.fromBufferAttribute(b,e),d=Math.max(d,c.distanceToSquared(g));this.boundingSphere.radius=Math.sqrt(d),isNaN(this.boundingSphere.radius)&&console.error("THREE.LineSegmentsGeometry.computeBoundingSphere(): Computed radius is NaN. The instanced position data is likely to have NaN values.",this)}}toJSON(){}}a.s(["f",0,h],30728);var i=a.i(8560),j=d;i.O.line={worldUnits:{value:1},linewidth:{value:1},resolution:{value:new j.wq},dashOffset:{value:0},dashScale:{value:1},dashSize:{value:1},gapSize:{value:1}},i._.line={uniforms:j.SP.merge([i.O.common,i.O.fog,i.O.line]),vertexShader:`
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
		`};class k extends j.Zg{constructor(a){super({type:"LineMaterial",uniforms:j.SP.clone(i._.line.uniforms),vertexShader:i._.line.vertexShader,fragmentShader:i._.line.fragmentShader,clipping:!0}),this.isLineMaterial=!0,this.setValues(a)}get color(){return this.uniforms.diffuse.value}set color(a){this.uniforms.diffuse.value=a}get worldUnits(){return"WORLD_UNITS"in this.defines}set worldUnits(a){!0===a!==this.worldUnits&&(this.needsUpdate=!0),!0===a?this.defines.WORLD_UNITS="":delete this.defines.WORLD_UNITS}get linewidth(){return this.uniforms.linewidth.value}set linewidth(a){this.uniforms.linewidth&&(this.uniforms.linewidth.value=a)}get dashed(){return"USE_DASH"in this.defines}set dashed(a){!0===a!==this.dashed&&(this.needsUpdate=!0),!0===a?this.defines.USE_DASH="":delete this.defines.USE_DASH}get dashScale(){return this.uniforms.dashScale.value}set dashScale(a){this.uniforms.dashScale.value=a}get dashSize(){return this.uniforms.dashSize.value}set dashSize(a){this.uniforms.dashSize.value=a}get dashOffset(){return this.uniforms.dashOffset.value}set dashOffset(a){this.uniforms.dashOffset.value=a}get gapSize(){return this.uniforms.gapSize.value}set gapSize(a){this.uniforms.gapSize.value=a}get opacity(){return this.uniforms.opacity.value}set opacity(a){this.uniforms&&(this.uniforms.opacity.value=a)}get resolution(){return this.uniforms.resolution.value}set resolution(a){this.uniforms.resolution.value.copy(a)}get alphaToCoverage(){return"USE_ALPHA_TO_COVERAGE"in this.defines}set alphaToCoverage(a){this.defines&&(!0===a!==this.alphaToCoverage&&(this.needsUpdate=!0),!0===a?this.defines.USE_ALPHA_TO_COVERAGE="":delete this.defines.USE_ALPHA_TO_COVERAGE)}}a.s(["f",0,k],27530);let l=new d.$i,m=new d.cE,n=new d.cE,o=new d.$i,p=new d.$i,q=new d.$i,r=new d.cE,s=new d.nd,t=new d._i,u=new d.cE,v=new d.VQ,w=new d.L0,x=new d.$i;function y(a,b,d){return x.set(0,0,-b,1).applyMatrix4(a.projectionMatrix),x.multiplyScalar(1/x.w),x.x=c/d.width,x.y=c/d.height,x.applyMatrix4(a.projectionMatrixInverse),x.multiplyScalar(1/x.w),Math.abs(Math.max(x.x,x.y))}class z extends d.kE{constructor(a=new h,b=new k({color:0xffffff*Math.random()})){super(a,b),this.isLineSegments2=!0,this.type="LineSegments2"}computeLineDistances(){let a=this.geometry,b=a.attributes.instanceStart,c=a.attributes.instanceEnd,e=new Float32Array(2*b.count);for(let a=0,d=0,f=b.count;a<f;a++,d+=2)m.fromBufferAttribute(b,a),n.fromBufferAttribute(c,a),e[d]=0===d?0:e[d-1],e[d+1]=e[d]+m.distanceTo(n);let f=a.attributes.instanceDistanceStart;if(void 0!==f&&f.count===b.count)f.data.array=e,f.data.needsUpdate=!0;else{let b=new d.hC(e,2,1);a.setAttribute("instanceDistanceStart",new d.Zq(b,1,0)),a.setAttribute("instanceDistanceEnd",new d.Zq(b,1,1))}return this}raycast(a,e){let f,g,h=this.material.worldUnits,i=a.camera;if(null!==i||h||console.error('LineSegments2: "Raycaster.camera" needs to be set in order to raycast against LineSegments2 while worldUnits is set to false.'),!1===h&&(0===this.material.resolution.x||0===this.material.resolution.y))return;let j=void 0!==a.params.Line2&&a.params.Line2.threshold||0;b=a.ray;let k=this.matrixWorld,l=this.geometry,m=this.material;if(c=m.linewidth+j,null===l.boundingSphere&&l.computeBoundingSphere(),w.copy(l.boundingSphere).applyMatrix4(k),h)f=.5*c;else{let a=Math.max(i.near,w.distanceToPoint(b.origin));f=y(i,a,m.resolution)}if(w.radius+=f,!1!==b.intersectsSphere(w)){if(null===l.boundingBox&&l.computeBoundingBox(),v.copy(l.boundingBox).applyMatrix4(k),h)g=.5*c;else{let a=Math.max(i.near,v.distanceToPoint(b.origin));g=y(i,a,m.resolution)}v.expandByScalar(g),!1!==b.intersectsBox(v)&&(h?function(a,e){let f=a.matrixWorld,g=a.geometry,h=g.attributes.instanceStart,i=g.attributes.instanceEnd,j=Math.min(g.instanceCount,h.count);for(let g=0;g<j;g++){t.start.fromBufferAttribute(h,g),t.end.fromBufferAttribute(i,g),t.applyMatrix4(f);let j=new d.cE,k=new d.cE;b.distanceSqToSegment(t.start,t.end,k,j),k.distanceTo(j)<.5*c&&e.push({point:k,pointOnLine:j,distance:b.origin.distanceTo(k),object:a,face:null,faceIndex:g,uv:null,uv1:null})}}(this,e):function(a,e,f){let g=e.projectionMatrix,h=a.material.resolution,i=a.matrixWorld,j=a.geometry,k=j.attributes.instanceStart,l=j.attributes.instanceEnd,m=Math.min(j.instanceCount,k.count),n=-e.near;b.at(1,q),q.w=1,q.applyMatrix4(e.matrixWorldInverse),q.applyMatrix4(g),q.multiplyScalar(1/q.w),q.x*=h.x/2,q.y*=h.y/2,q.z=0,r.copy(q),s.multiplyMatrices(e.matrixWorldInverse,i);for(let e=0;e<m;e++){if(o.fromBufferAttribute(k,e),p.fromBufferAttribute(l,e),o.w=1,p.w=1,o.applyMatrix4(s),p.applyMatrix4(s),o.z>n&&p.z>n)continue;if(o.z>n){let a=o.z-p.z,b=(o.z-n)/a;o.lerp(p,b)}else if(p.z>n){let a=p.z-o.z,b=(p.z-n)/a;p.lerp(o,b)}o.applyMatrix4(g),p.applyMatrix4(g),o.multiplyScalar(1/o.w),p.multiplyScalar(1/p.w),o.x*=h.x/2,o.y*=h.y/2,p.x*=h.x/2,p.y*=h.y/2,t.start.copy(o),t.start.z=0,t.end.copy(p),t.end.z=0;let j=t.closestPointToPointParameter(r,!0);t.at(j,u);let m=d.rB.lerp(o.z,p.z,j),q=m>=-1&&m<=1,v=r.distanceTo(u)<.5*c;if(q&&v){t.start.fromBufferAttribute(k,e),t.end.fromBufferAttribute(l,e),t.start.applyMatrix4(i),t.end.applyMatrix4(i);let c=new d.cE,g=new d.cE;b.distanceSqToSegment(t.start,t.end,g,c),f.push({point:g,pointOnLine:c,distance:b.origin.distanceTo(g),object:a,face:null,faceIndex:e,uv:null,uv1:null})}}}(this,i,e))}}onBeforeRender(a){let b=this.material.uniforms;b&&b.resolution&&(a.getViewport(l),this.material.uniforms.resolution.value.set(l.z,l.w))}}a.s(["f",0,z],92923)}]);})()