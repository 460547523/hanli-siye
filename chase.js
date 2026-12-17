'use strict';
const T=THREE,$=s=>document.querySelector(s),canvas=$('#world'),V=(...a)=>new T.Vector3(...a),PI=Math.PI,TAU=PI*2,
{sin,cos,abs,max,min,exp,sqrt,pow}=Math, sat=a=>min(1,max(0,a)),mix=(a,b,t)=>a+(b-a)*t,
smooth=(a,b,t)=>{let f=sat((t-a)/(b-a));return f*f*(3-2*f)}, damp=(a,b,r,dt)=>mix(a,b,1-exp(-dt*r));
let seed=1977;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),range=(a,b)=>mix(a,b,rnd());
const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
renderer.autoClear=true;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(63,1,.025,3600);
scene.add(cam);cam.rotation.order='YXZ';
let tier=light12?2:0,W,H,elapsed=0,wind=0,impact=0,stepAge=0,surge=0,bank=0,view=0,tilt=0;
const uni={ambient15:{value:V()},cloud11v:{value:0},day10:{value:1},wet10:{value:0},storm10:{value:0},sand10:{value:0},luna10:{value:V()},clock:{value:0},dawn:{value:0},flash:{value:0},sun:{value:V(.32,.32,-1).normalize()},noiseMap:{value:null},wind:{value:0},fine:{value:1}};
const albedo=(color,opt={})=>new T.MeshStandardMaterial({color,side:T.DoubleSide,...opt}),flat=(color,opt={})=>new T.MeshBasicMaterial({color,side:T.DoubleSide,...opt});
const add=(par,obj,x=0,y=0,z=0)=>{par.add(obj);obj.position.set(x,y,z);return obj};
const group=(par,...a)=>add(par,new T.Group(),...a),mesh=(par,g,m,...a)=>add(par,new T.Mesh(g,m),...a);
const sphere=new T.SphereGeometry(1,32,20);
function ellipse(parent,m,x,y,z,w,h,d){let o=mesh(parent,sphere,m,x,y,z);o.scale.set(w,h,d);return o}
function tube(par,m,pts,rad,segs=10,rs=6){return mesh(par,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>V(...v))),segs,rad,rs,false),m)}
function geo(pos,uv,idx){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(idx)g.setIndex(idx);g.computeVertexNormals();return g}
function grid(n,k,fn){
 let p=[],uv=[],i=[];for(let j=0;j<=k;j++)for(let a=0;a<=n;a++){
 let u=a/n,v=j/k,b=fn(u,v,a,j);p.push(b[0],b[1],b[2]);uv.push(b[3]??u,b[4]??v);
 if(j*a){let d=j*(n+1)+a;i.push(d-n-2,d-n-1,d,d-n-2,d,d-1)}}
 return geo(p,uv,i)
}
const images={},ready=[],loader=new T.TextureLoader();
for(let f in assets)if(f!='air'){
 ready.push(new Promise((ok,no)=>{texture23(f,ok,no)}))
}
const N=512,raw=new Uint8Array(N*N*4);
for(let i=0;i<raw.length;i++)raw[i]=rnd()*256;
let noise=new T.DataTexture(raw,N,N);noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipMapLinearFilter;noise.generateMipmaps=true;noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.needsUpdate=true;uni.noiseMap.value=noise;
const common=`uniform vec3 ambient15;uniform float cloud11v,clock,dawn,flash,wind,fine,day10,wet10,sand10,storm10; uniform vec3 luna10; uniform vec3 sun; uniform sampler2D noiseMap;
float nv(vec2 p){return textureLod(noiseMap,(p+.5)/512.,0.).r;}
float fb(vec2 p){return nv(p)*.51+nv(p*2.07)*.26+nv(p*4.37)*.13+nv(p*8.74)*.067+nv(p*17.33)*.033;}
vec3 horizon(vec3 d){
 float s=max(dot(d,sun),0.);
 vec3 cold=mix(vec3(.344,.571,.868),vec3(.427,.303,.288),dawn);
 vec3 air=mix(cold,vec3(.653,.42,.216),sand10*.74);
 air+=vec3(.91,.43,.121)*pow(s,6.)*(.17+dawn*.81)+vec3(.281,.22,.194)*pow(s,2.);
 return mix(vec3(.009,.025,.063),air,day10)+storm10*vec3(.157,.307,.46);
}`;
function mat(v,f,opts={}){return new T.ShaderMaterial({uniforms:uni,vertexShader:common+v,fragmentShader:common+f,side:T.DoubleSide,...opts})}
let hdr,post=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
const composite=new T.ShaderMaterial({uniforms:{Flow22:{value:new T.Vector4()},Funnel17:{value:V()},Fw17:{value:V()},Right17:{value:V()},Up17:{value:V()},depth17:{value:null},focus17:{value:0},Threat16:{value:V()},front15:{value:new T.Vector4()},light15:{value:new T.Vector4()},cloud15:{value:new T.Vector4()},action15:{value:new T.Vector4()},N15:{value:noise},tex:{value:null},strength:{value:0},pulse:{value:0},stamp:{value:0}},
vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
fragmentShader:`varying vec2 v;uniform sampler2D tex;uniform float strength,pulse,stamp;
uniform vec4 Flow22;uniform vec3 Funnel17,Fw17,Right17,Up17;
uniform sampler2D depth17; uniform float focus17;uniform vec3 Threat16; uniform vec4 front15,light15,cloud15,action15; uniform sampler2D N15;
float fb15(vec2 p){
 vec2 q=p*.00195312;
 float a=textureLod(N15,q,0.).r*.495;
 mat2 R=mat2(1.63,-1.253,1.253,1.63);
 q=R*q+.37;a+=textureLod(N15,q,0.).r*.27;
 q=R*q+.19;a+=textureLod(N15,q,0.).r*.134;
 q=R*q-.61;a+=textureLod(N15,q,0.).r*.067;
 q=R*q+.87;a+=textureLod(N15,q,0.).r*.034;return a;
}
vec2 bend15(vec2 p){
 float radius=length(p*vec2(1.63,1.)),front=front15.x;
 float wave=exp(-64.*pow(abs(radius-front),2.))*front15.y;
 float speed=light15.x;
 float t=action15.z,k=Threat16.y,sign22=(k>1.5&&k<2.5)?-1.:1.;
 float swirl22=sign22*speed*(.071+.037*k)*smoothstep(.11,.87,radius)*sin(t*7.7-12.1*radius+1.1*k);
 float shift=speed*(.136+.084*sin(17.*radius-9.*t))+wave*.031+front15.w*.061;
 vec2 focus=vec2(-Flow22.z*.25,.038*Flow22.y);
 vec2 d22=p-focus;
 float w22=Flow22.x*smoothstep(.19,.89,radius);
 vec2 bend=vec2(-p.y*.627,p.x*1.63)*swirl22+d22*.0031*w22*sin(t*6.3+52.*radius);
 return clamp(p*(1.-shift)-bend+.5,.001,.999);
}
float n17(vec2 q){return textureLod(N15,q*.00195312,0.).r;}
vec3 air15(vec2 p,vec3 c){
 vec2 uv=p*vec2(1.7,1.);
 float radius=length(uv),front=front15.x,t=action15.z,blood=light15.x,cover=light15.y;
 float f=front15.y;
 float shadow=dot(uv,action15.xy),rr=radius+.076*shadow;


// Scene depth limits mountain haze to the space between the eye and the wall.
// The cloud horizon follows the camera ray while the vapor rolls down the valley.
if(action15.z>8.1&&Flow22.w>.0){
 float d=texture2D(depth17,v).r;
 float depth22=.025/max(.0000001,1.-.999993055*d);
 float autumn22=1.-smoothstep(.01,.5,abs(Threat16.y-1.));
 float sand22=1.-smoothstep(.02,.5,abs(Threat16.y-2.));
 float refuge22=step(2.51,Threat16.y)*smoothstep(43.2,51.,Threat16.z);
 vec3 ray22=normalize(Fw17+p.x*Right17+p.y*Up17);
 float k=clamp(cloud15.y,0.,1.);
 float cover22=1.-smoothstep(.011,.428,abs(ray22.z-.061));
 float aerial22=(1.-exp(-max(0.,depth22-5.)*.00217))*(.66+.34*cover22);
 float obstacle22=(1.-smoothstep(890.,3500.,depth22))*(.42+.58*cover22);
 float distant22=1.-smoothstep(1131.,3410.,depth22);
 float wind22=action15.z;
 float g22=fb15(vec2(27.*ray22.z,4.1*ray22.y+ray22.x*2.7)+vec2(-wind22*.146,wind22*.091));
 float low22=fb15(vec2(48.*ray22.z+g22*1.7,18.7*ray22.y+ray22.x*14.)+vec2(-wind22*.21,-wind22*.17));
 float veil22=smoothstep(.29,.81,.691*g22+.355*low22);
 vec3 cool22=mix(vec3(.016,.046,.078),vec3(.281,.418,.524),k);
 cool22=mix(cool22,vec3(.38,.224,.116)*(.16+.84*k),sand22*.74+cloud15.z*.19);
 cool22+=vec3(.162,.082,.021)*cloud15.z*k;
 float haze22=aerial22*(.618+.177*autumn22+.143*sand22)*(1.-.53*refuge22);
 c=mix(c,cool22*(.81+veil22*.361),haze22*(.29*distant22+.66*obstacle22));
 float wisp22=smoothstep(16.,86.,depth22)*exp(-abs(ray22.z+.141-.37*(g22-.5))*6.471);
 c+=cool22*.247*veil22*wisp22*(1.-.48*refuge22)*obstacle22;
}
// Mist spilling through the cleft and displaced by the two impacts.
if(t<7.98){
 vec2 q17=uv+vec2(0.,.121);
 float d17=length(q17);
 float first17=1.-step(.64,t);
 float cleft17=1.-smoothstep(.63,.65,t)+smoothstep(1.055,1.075,t);
 float mask17=(.35+.56*smoothstep(.05,.41,d17));
 vec2 wisps17=uv*vec2(2.61,5.17)+vec2(.32*t,-.284*t+.91*sin(t*1.12));
 float n17=fb15(wisps17);
 float ribbon17=fb15(wisps17*1.68+2.94*n17+vec2(.46*t,.67*t));
 float a17=smoothstep(.322,.86,.62*n17+.44*ribbon17);
 float drift17=mask17*cleft17*(.37+.63*a17);
 float cut17=exp(-abs(t-1.28)*2.9)+.73*exp(-abs(t-5.58)*2.29);
 c+=vec3(.021,.059,.085)*drift17*(1.-.7*first17);
 c+=vec3(.428,.224,.116)*cut17*a17*drift17;
 if(first17>.5){
   float spin17=atan(q17.y,q17.x+.0001);
   vec2 arc17=vec2(spin17*2.62,5.43*d17-1.97*t);
   float shape17=fb15(arc17+vec2(.14*t,ribbon17*1.12));
   float tuft17=fb15(arc17*vec2(2.21,3.23)+1.64*shape17);
   float f17=abs(d17-.223-.242*(shape17-.41)-.082*(tuft17-.5));
   float flame17=exp(-13.*f17)*smoothstep(.18,.79,shape17*.43+tuft17*.83);
   float edge17=pow(max(0.,sin(32.*spin17+1.42*tuft17+.54*sin(11.*d17+1.72*t))),9.);
   float root17=exp(-46.*abs(q17.x)-9.*abs(q17.y+.025));
   c+=vec3(.027,.164,.128)*flame17*(.78+.4*edge17);
   c+=vec3(.82,.673,.347)*root17*.11;
 }
}
if(Threat16.y>1.5&&Threat16.y<2.5&&Threat16.z>5.5&&Threat16.z<54.){
 // Thin, oblique sheets of wind-borne dust crossing the ravine.
 float wind17=smoothstep(5.5,12.,Threat16.z)*(1.-smoothstep(49.,54.,Threat16.z));
 float side17=1.-2.*smoothstep(28.8,34.,Threat16.z);
 vec2 at17=vec2(uv.x*side17,uv.y);
 vec2 q17=vec2(5.19*at17.x-9.7*at17.y-.65*t,1.96*at17.y+t*.84);
 float a17=fb15(q17*.64);
 float b17=fb15(q17*2.38+a17*2.38);
 float v17=fb15(q17*vec2(.86,9.74)-vec2(0.,3.8*t)+a17*4.12+b17*2.2);
 float wall17=1.-smoothstep(-.52,.13,at17.x+.11*at17.y+.348*(b17-.47)+.153*sin(t*1.92));
 float sail17=wind17*wall17*(.074+.916*front15.y)*Threat16.x;
 float dust17=sail17*smoothstep(.235,.936,.37*a17+.39*b17+v17*.48);
 float noon17=.163+.837*cloud15.y;
 c=mix(c,vec3(.644,.402,.242)*noon17*(.73+v17*.83),dust17*.438);
 c+=vec3(.882,.513,.193)*noon17*(dust17*.16+pow(max(0.,v17),8.)*sail17);
}

// Wind column in route coordinates. Limit the integral at opaque geometry.
if(Funnel17.x>-820.&&Funnel17.x<701.){
 vec3 rayW17=normalize(Fw17+p.x*Right17+p.y*Up17);
 float depthW17=.025*length(Fw17+p.x*Right17+p.y*Up17)/max(.00001,1.-texture2D(depth17,p+.5).r*.999993055);
 float iced17=step(2.5,Threat16.y);
 float sideW17=1.-2.*step(31.,Threat16.z);
 vec3 origin17=-Funnel17;
 vec2 centerW17=Funnel17.xy;
 float dotXY17=max(.023,dot(rayW17.xy,rayW17.xy));
 float proj17=dot(centerW17,rayW17.xy)/dotXY17;
 float off17=length(centerW17-proj17*rayW17.xy);
 if(off17<129.&&proj17>-115.&&proj17<depthW17+133.&&depthW17>3.81){
  float span17=112./sqrt(dotXY17);
  float nearW17=max(3.41,proj17-span17),farW17=min(depthW17,proj17+span17);
  float thick17=max(.0,farW17-nearW17);
  float al17=.0,radiant17=.0;
  float jitter17=.16*fract(52.982*fract(dot(uv*vec2(1920.,1080.),vec2(.06711,.005838))));
  float stepW17=thick17/${light12?7:14}.;
  for(int u17=0;u17<${light12?7:14};u17++){
    float dep17=(float(u17)+.421+jitter17)*stepW17+nearW17;
    vec3 loc17=origin17+rayW17*dep17;
    float ht17=loc17.z;
    float y17=clamp(ht17/217.,0.,1.);
    loc17.xy-=vec2(4.2*sin(ht17*.039-t*1.71)+.093*ht17,sideW17*(5.3*sin(ht17*.042+t*.87)-27.*y17*y17))*(1.-iced17);
    float a17=length(loc17.xy);
    float rho17=mix(6.37+21.*y17+27.*y17*y17+22.*exp(-abs(ht17)*.041),75.,iced17);
    if(a17>rho17*1.69||ht17< -6.||ht17>254.)continue;
    float swirl17=(sideW17*t*1.92-ht17*.056)/(1.+.0066*a17);
    vec2 rot17=vec2(cos(swirl17),sin(swirl17));
    vec2 tang17=vec2(dot(loc17.xy,rot17),dot(loc17.xy,vec2(-rot17.y,rot17.x)));
    float coarse17=n17(tang17*.047+vec2(ht17*.022-t,ht17*.045));
    float spray17=n17(tang17*.086+vec2(.136*ht17-1.97*t,2.12*coarse17+ht17*.041));
    float fiber17=n17(tang17*.174+vec2(ht17*.337-3.41*t,3.416*spray17));
    float wave17=coarse17*.53+spray17*.34+.13*fiber17;
    float salt17=1.-smoothstep(.41,1.36,a17/rho17-.92*(wave17-.5));
    float roof17=mix(1.-smoothstep(171.,243.,ht17),1.-smoothstep(79.,149.,ht17-66.*(wave17-.55)),iced17);
    float sweep17=salt17*roof17*smoothstep(-5.,6.,ht17)*(.15+1.27*wave17);
    float col17=exp(-abs(.61-a17/rho17)*3.83)*.37+wave17*.42+.613+.139*loc17.y*sideW17/rho17;
    float absorb17=(1.-al17)*(1.-exp(-stepW17*sweep17*(.054-.025*iced17)));
    radiant17+=absorb17*col17;
    al17+=absorb17;
  }
  float fade17=smoothstep(-179.,-48.,Funnel17.x)*(1.-smoothstep(328.,527.,Funnel17.x));
  vec3 color17=mix(vec3(.524,.319,.163),vec3(.691,.828,.897),iced17)*(.221+.779*cloud15.y);
  color17=color17*.61;
  c=c*(1.-al17*fade17*.877)+color17*radiant17*fade17*.867;
 }
}
if(front15.y+front15.w>.001){
 vec2 dive16=action15.xy;
 float along16=dot(uv,dive16);
 float side16=dot(uv,vec2(dive16.y,-dive16.x));
 float cross16=Threat16.z;
 float split16=step(2.5,Threat16.y)*step(28.,cross16);
 float frost16=step(2.5,Threat16.y);
 float sand16=step(1.5,Threat16.y)*(1.-frost16);
 along16=mix(along16,abs(uv.x)-.185,split16);
 float wind16=fb15(vec2(3.2*side16-1.71*along16,along16*8.1-1.4*t));
 float ca16=fb15(vec2(side16*9.+.51*t+wind16*1.4,along16*22.-1.1*t+wind16*2.1));
 float vane16=fb15(vec2(side16*5.21+wind16,along16*54.13-2.7*t+wind16*9.7));
 float wave16=along16+.44*front15.x+.394*radius*radius-.132+.13*(wind16-.48)+.0315*(ca16-.49)+.09*sin(4.21*side16-1.63*t);
 float fray16=exp(-104.*abs(wave16))*.92+exp(-57.*abs(wave16-.071*ca16))*.43;
 float veil16=exp(-9.21*abs(wave16));
 float shadow16=1.-smoothstep(-.24,.17,wave16);
 float glow16=.177+smoothstep(.31,.83,.33*ca16+.46*vane16+.34*wind16);
 vec3 hue16=mix(vec3(1.71,.813,.201),vec3(1.52,.67,.258),sand16);
 float fiss16=pow(clamp(.44+1.34*(vane16-.43)+.71*(ca16-.5),0.,1.),5.);
 vec3 cold16=mix(vec3(.524,.431,.347),vec3(.47,.761,1.13),frost16);
 float safety16=front15.y*Threat16.x;
 float fade16=safety16*(.16+.74*glow16);
 float danger16=(.7+.5*radius)*shadow16*fade16;
 float dark16=front15.y*(.047+.237*radius*radius);
 c*=1.-min(.56,dark16+danger16*.364);
 c+=hue16*(.61*fray16*fade16+.154*veil16*fade16+.21*danger16*fiss16);
 c+=cold16*(.02+.29*frost16+.037*sand16)*danger16*(.38+wind16+fiss16);
 c+=vec3(.953,.647,.296)*front15.w*(.067+.37*radius)*ca16;
}
 if(cloud15.x>.001){
   float mask=cloud15.x,wind=action15.w;
   vec2 q=uv*(2.76-.67*mask)+vec2(wind*.27,-wind*1.4);
   float a=fb15(q),b=fb15(q*2.1+vec2(a*2.7,wind*1.06)),h=fb15(q*5.7+b*2.);
   float nu=(a*.61+b*.31+h*.08);
   float vol=smoothstep(.015,.91,mask*1.29+(nu-.52)*1.71+radius*.27-.23);
   vol=max(vol,smoothstep(.78,.997,mask));
   float k=cloud15.y,s=cloud15.z;
   vec3 n=mix(vec3(.064,.129,.21),vec3(.56,.689,.789),k);
   n*=.24+1.64*nu+.37*p.y;
   n+=vec3(.74,.392,.185)*s*(.17+.82*nu)*(.6+.6*p.x);
   n+=smoothstep(.4,.82,nu)*mix(vec3(.089,.114,.148),vec3(.73,.82,.84),k);
   c=mix(c,n,vol);
 }
 if(blood+cover>.001){
   float angle=atan(uv.y,uv.x);
   vec2 q=vec2(angle*3.67+sin(t*6.+radius*7.5)*.39,radius*3.-t*3.7);
   float a=fb15(q),b=fb15(q*vec2(3.41,1.7)+a*1.81);
   float k=pow(.5+.5*sin(angle*27.+1.7*t+b*28.),4.);
   vec3 red=vec3(1.29,.021,.012),hot=vec3(4.37,1.79,.45);
   vec3 flame=mix(red*(.39+a),hot,smoothstep(.53,.79,.47*a+.38*b+.15*k));
   c=mix(c,flame,blood*(.19+.49*radius));
   c+=red*pow(radius,1.72)*blood*1.5+hot*k*blood*.19*radius;
   c=mix(c,flame*(1.89+7.*exp(-radius*6.))+.29*hot*exp(-radius*5.),cover);
 }
 return c+vec3(1.,.722,.337)*light15.w*.59;
}
vec3 tonemap(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
vec2 p=v-.5;float r=dot(p,p);vec2 fringe=p*r*(.0026+strength*.014+pulse*.016);
vec2 l=bend15(p);vec3 col=textureLod(tex,l,0.).rgb;col.r=textureLod(tex,l+fringe,0.).r;col.b=textureLod(tex,l-fringe,0.).b;
if(focus17>.02){
 float d17=texture2D(depth17,l).r;
 float z17=.025/max(.00001,1.-d17*.999993055);
 float amount17=focus17*smoothstep(2.68,7.92,z17);
 if(amount17>.006){
  float level17=clamp(1.94+1.41*amount17+log2(float(textureSize(tex,0).x)/1900.),1.91,4.18);
  vec3 defocus17=textureLod(tex,l,level17).rgb;
  vec2 half17=vec2(2.4)/vec2(textureSize(tex,0));
  for(int j=0;j<6;j++){
   float angle17=float(j)*1.04719755;
   defocus17+=textureLod(tex,l+vec2(cos(angle17),sin(angle17))*half17,level17-.46).rgb;
  }
  col=mix(col,defocus17/7.,.939*amount17);
 }
}
if(Flow22.x>.03){
 float z22=texture2D(depth17,l).r;
 float outdoor22=smoothstep(.9911,.99937,z22);
 float magnitude=Flow22.x*outdoor22*smoothstep(.031,.292,r);
 vec2 axis22=l-.5-vec2(-Flow22.z*.21,.041*Flow22.y);
 vec3 streak22=textureLod(tex,l-axis22*magnitude*.011,.32).rgb;
 streak22+=textureLod(tex,l-axis22*magnitude*.029,.61).rgb;
 streak22+=textureLod(tex,l-axis22*magnitude*.054,.83).rgb;
 col=mix(col,streak22/3.,.375*magnitude);
}
vec3 bloom=vec3(0.);
for(int i=2;i<8;i++){vec3 b=textureLod(tex,l,float(i)).rgb;bloom+=clamp(b-.53,vec3(0.),vec3(1.7))*.074;}
if(strength+pulse>.025){vec3 blur=vec3(0.);for(int i=1;i<=7;i++)blur+=textureLod(tex,l-p*float(i)*.016*(strength+pulse)*r,0.).rgb;col=mix(col,blur/7.,min(.65,r*2.2*(strength+pulse)));}
col=clamp(col,vec3(0.),vec3(12.))+bloom; col=air15(p,col); col*=1.-r*.39;col=tonemap(col*.907);col=pow(col,vec3(.465));
col+=.014*(fract(52.982*fract(dot(gl_FragCoord.xy+stamp,vec2(.06711,.005838))))-.5);
gl_FragColor=vec4(mix(col,vec3(.002,.004,.008),light15.z),1.);}`});
mesh(post,new T.PlaneGeometry(2,2),composite);

let renderStep21=0,hold21=0,debt21=0,frames21=0,clear21=0,changes21=0;
function budget21(delta){
 // Use the dimensions of the display for the controls even when GPU fill is limited.
 if(!(delta>1)||delta>330||document.hidden)return;
 if(hold21>0){hold21-=delta;return}
 debt21+=Math.min(120,delta);frames21++;
 if(debt21<2270||frames21<22)return;
 let mean=debt21/frames21,target=light12?37:29;
 frames21=0;debt21=0;
 if(mean>target){
  clear21=0;
  if(renderStep21<3){renderStep21++;changes21++;hold21=2600;resize()}
 }else if(renderStep21&&mean<target*.55){
  if(++clear21>=5){clear21=0;renderStep21--;changes21++;hold21=5300;resize()}
 }else clear21=0
}

function resize(){
 let w=innerWidth,h=innerHeight,s=Math.min((tier===0?1.32:1)*devicePixelRatio,(tier===0?3840:tier===1?2560:1440)/Math.max(1,w,h));
 s*=[1,.838,.718,.613][renderStep21]; W=Math.max(2,Math.floor(w*s));H=Math.max(2,Math.floor(h*s));renderer.setSize(W,H,false);cam.aspect=w/h;cam.updateProjectionMatrix();
 if(hdr)hdr.dispose();hdr=new T.WebGLRenderTarget(W,H,{type:renderer.extensions.has("EXT_color_buffer_float")?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter,samples:tier===0&&renderStep21<2?2:0});
 hdr.depthTexture=new T.DepthTexture(W,H,T.UnsignedIntType);
 composite.uniforms.depth17.value=hdr.depthTexture||null;
 composite.uniforms.tex.value=hdr.texture;uni.fine.value=tier==2?0:1;
}
addEventListener('resize',resize);resize();
function render(){renderer.setRenderTarget(hdr);renderer.render(scene,cam);renderer.setRenderTarget(null);composite.uniforms.stamp.value=elapsed*31;composite.uniforms.strength.value=surge;composite.uniforms.pulse.value=impact;renderer.render(post,ortho)}
const ambient=add(scene,new T.HemisphereLight(0xdbeaff,0x709cc9,1.36)),key=add(scene,new T.DirectionalLight(0xe2f7ff,2.15),-6,10,-6),
rim=add(scene,new T.DirectionalLight(0x67cdff,1.9),7,3,7);
const glowC=document.createElement('canvas');glowC.width=glowC.height=128;let ctx=glowC.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);
for(let [t,a] of [[0,1],[.09,.78],[.2,.4],[.46,.114],[.8,.024],[1,0]])grad.addColorStop(t,'rgba(255,255,255,'+a+')');
ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);let glowMap=new T.CanvasTexture(glowC);
function glow(parent,color,x,y,z,size,opacity=1){let m=new T.SpriteMaterial({color,map:glowMap,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false});let o=add(parent,new T.Sprite(m),x,y,z);o.scale.setScalar(size);return o}





function metres22(d){
 const ramp=v=>v<=0?0:v<270?v*v/540:v-135;
 if(d<7180)return d-4380+.695*ramp(d-891);
 if(d<14800)return d;
 if(d<23300)return d+.94*Math.max(0,d-17500);
 if(d<31500)return d+3950+.82*ramp(d-963-25400);
 return d+9210+.693*ramp(d-951-33100)
}
// Rework the entire height field, not its projected outline. Consecutive tiles
// share a row. Their normals and footing heights use the same relaxed samples.
const massifs22=[];
function ridgeField22(tiles,cheap){
 const {abs,min,max,sqrt,exp,sin,cos,floor}=Math;
 let n=tiles[0][4][2]-1,rows=1;
 for(let [,p]of tiles)rows+=p.length/(3*n)-1;
 let y=new Float32Array(n*rows),height=new Float32Array(y.length);
 let sx=new Float32Array(n),station=new Float64Array(rows),slide=new Float32Array(rows),baseR=0;
 for(let [,p]of tiles){
  for(let j=0;j<p.length/(3*n);j++){
   let id=j*n,K=baseR+j;
   station[K]=-p[id*3+2];slide[K]=p[(id+(n>>1))*3];
   for(let i=0;i<n;i++){
    if(!K)sx[i]=p[(id+i)*3]-slide[0];
    y[K*n+i]=p[(id+i)*3+1]
   }
  }baseR+=p.length/(3*n)-1
 }
 let first=station[0]<7180,morning=!first&&station[0]<14800,night=station[0]>15100&&station[0]<23100;
 const smooth=(a,b,x)=>{let e=max(0,min(1,(x-a)/(b-a)));return e*e*(3-2*e)};
 // Fuse basalt outcrops with the valley. A connected skirt also eliminates
 // backfacing rock shells and isolated shadow patches over the ground.
 for(let [k,z0,x0,top,r,l,skew,phase,az] of massifs22){
  if(z0<station[0]-1.55*l||z0>station[rows-1]+1.55*l)continue;
  let baseRock=k===2?35:k===0?57:-12;
  for(let j=0;j<rows;j++){
   let z=station[j],q=(z-z0)/l;if(abs(q)>1.61)continue;
   for(let i=0;i<n;i++){
    let X=sx[i],x=X+slide[j],p=(x-x0-q*skew*.53)/r;
    if(abs(p)>1.63)continue;
    let b=j*n+i,old=y[b],a=Math.atan2(q,p);
    let outcrop=1.-.107*sin(a*3.0+.55*q+az)-.061*cos(5.*a+phase)-.036*cos(a*7.+phase*2.);
    let d=(abs(p)**2.76+abs(q)**2.67)**.376*outcrop;
    if(d>1.49)continue;
    let clear=smooth(27,51,abs(X));
    if(first)clear*=smooth(42,75,abs(X));
    let granite=k===3||k===1;
    let cut=.11*sin(x*.063+phase)*sin(.04*z+az)+.033*cos(x*.315-.126*z)+.015*sin(.36*z+phase);
    let core=d+cut*min(1,d*2);
    let wall=.78*smooth(granite?.39:.62,granite?.947:.891,core)+.22*smooth(.39,1.33,core);
    let strata=sin(az+z*.153+sin(.18*x))*.64+.45*sin(phase+.13*x+.046*z);
    let cap=top-3.9+(6.7+3.3*sin(phase))*strata-5.2*core-10.8*q;
    let ripple=sin(core*44.+phase)*sin(5.31*core)*smooth(.27,.63,d);
    let bank=baseRock+(cap-baseRock)*(1.-wall)+7.3*ripple;
    if(first&&abs(z-2068)>128&&abs(z-3563)>140)bank*=.762;
    // Preserve the town terraces, waterfall lips and their foundation volumes.
    if(first&&old<121&&abs(x)>128&&abs(z-2068)>128&&abs(z-3563)>140)clear*=.12;
    if(first&&old<96&&abs(x)<89)clear*=.52;
    let delta=max(0,bank-old);
    y[b]=old+delta*clear*smooth(0,17,delta)
   }
  }
 }
 let frac=new Float32Array(y.length),near=new Float32Array(y.length);
 for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
  let index=j*n+i,dist=abs(sx[i]),t=y[index];
  let breadth=morning?smooth(42,280,t):first?smooth(34,129,t)*smooth(47,122,dist):night?smooth(16,99,t)*smooth(32,89,dist):smooth(48,156,t)*smooth(29,110,dist);
  frac[index]=min(1,breadth+.117*smooth(17,43,t));
  near[index]=smooth(0,1,breadth);
 }
 if(morning){
  // Transport limestone to the flanks of the eroded domes. Conserve the
  // waterline, the central flight corridor and the meadow on the landing shelf.
  const stride=cheap?2:4;
  height.set(y);
  for(let j=stride*2;j<rows-stride*2;j++)for(let i=stride*2;i<n-stride*2;i++){
    let b=j*n+i,x=sx[i],t=y[b],z=station[j];
    if(t<7||Math.abs(x)<45)continue;
    let nearBank=smooth(7,85,t)*smooth(45,112,Math.abs(x))*(1.-smooth(730,2290,Math.abs(x)));
    let cross=0,top=t;
    for(let l=-2;l<=2;l++)for(let r=-2;r<=2;r++){
     let q=y[b+l*n*stride+r*stride];
     let reach=Math.hypot((sx[i+r*stride]-x)*.91,(station[j+l*stride]-z)*1.27);
     top=Math.max(top,q-1.432*reach);
     cross+=q;
    }
    let agg=cross/25;
    let ledge=t+.297*(agg-t)+.412*(top-t);
    let pt=Math.sin(x*.031+z*.027)+.82*Math.sin(x*.023-z*.043);
    let joint= .94*t+x*.156-z*.0291+3.34*pt;
    ledge+=6.43*Math.sin(joint*.0792)+4.77*Math.cos(.116*joint+.33*pt);
    height[b]=t+nearBank*(ledge-t);
  }
  let tmp=y;y=height;height=tmp;
 }
 let loops=morning?(cheap?2:4):(cheap?4:9);
 for(let it=0;it<loops;it++){
  height.set(y);
  const gap=it==1||it==2?(cheap?1:2):it===3&&(!cheap)?3:1;
  for(let j=gap;j<rows-gap;j++){
   let dh=Math.abs(station[j+gap]-station[j-gap])*.5;
   for(let i=gap;i<n-gap;i++){
    let k=j*n+i,w=frac[k];if(w<.009)continue;
    let t=y[k],l=y[k-gap],r=y[k+gap],f=y[k+n*gap],b=y[k-n*gap];
    let d=gap*n,v=(y[k+d-gap]+y[k+d+gap]+y[k-d-gap]+y[k-d+gap])*.25;
    let left=(r+l)*.5,front=(f+b)*.5;
    let dx=(sx[i+gap]-sx[i-gap])*.5,wx=min(.68,max(.16,dh/(dh+dx)));
    let blur=(wx*left+(1-wx)*front)*.78+.22*v;
    let cap=min(max(l,r),max(f,b));
    let clip=(t-cap)-1.88*min(dx,dh);
    // Material transported off exposed edges forms a softer talus apron.
    let erosion=(blur-t)*(t>blur?.69:.43)-max(0,clip)*.146;
    let influence=gap>1?near[k]*.927:w;
    height[k]=t+erosion*influence;
   }
  }let tmp=y;y=height;height=tmp;
 }
 // Multi-scale weathering, limited by local spacing. Taper the amplitude at the
 // waterline and along playable corridors so it cannot introduce new collisions.
 function chip22(x,z){
  let i=floor(x),j=floor(z),u=x-i,v=z-j;
  u=u*u*(3.-2.*u);v=v*v*(3.-2.*v);
  const h=(a,b)=>{let q=Math.imul(a,127819671)^Math.imul(b,73320293);q=Math.imul(q^q>>>15,2246822519);q=Math.imul(q^q>>>13,3266489917);return ((q^q>>>16)>>>0)/4294967296-.5};
  return ((1-u)*h(i,j)+u*h(i+1,j))*(1-v)+((1-u)*h(i,j+1)+u*h(i+1,j+1))*v
 }
 const ice22=station[0]>31000,sand22=station[0]>23000&&!ice22;
 for(let j=1;j<rows-1;j++){
  let z=station[j],dz=.5*(station[j+1]-station[j-1]);
  for(let i=1;i<n-1;i++){
   let b=j*n+i,t=y[b],u=sx[i],a=abs(u),x=u+slide[j];
   if(t<5||a<(morning?26:36))continue;
   let dx=.5*(sx[i+1]-sx[i-1]);
   let co=chip22(.0094*x+.0019*z,.0063*z-.0028*x);
   let r=x*.841+(z%1e6)*.389+co*26.,v=z*.717-.361*x+co*13.;
   let shelves=chip22(r*.0291,v*.0314);
   let joint=chip22((r+t*.176)*.0877,v*.0611);
   let stratum=Math.sin(t*.287+z*.037-x*.116+2.97*shelves+3.41*co);
   let rough=24*co+13.2*shelves+5.81*joint+1.52*stratum;
   let cap=smooth(5.1,78,t)*smooth(morning?27:38,morning?76:93,a);
   if(ice22&&a<105&&t<187)cap*=.22;
   if(sand22)cap*=.71;
   let gain=morning?1.37:first?.78:.86;
   let dam=1.-.63*smooth(12,48,max(dx,dz));
   let delta=rough*cap*gain*dam;
   let high=max(y[b+1],y[b-1],y[b+n],y[b-n]);
   y[b]+=min(delta,max(0,high-t)+min(dx,dz)*.471);
  }
 }
 if(morning){
  // Differential erosion in dipping beds. Sample several adjacent fault blocks
  // across the gradient of the *same* height field to keep the pass continuous.
  // Also preserve shoreline, safe flight column and the near landing meadow.
  height.set(y);
  for(let j=6;j<rows-6;j++)for(let i=6;i<n-6;i++){
    let b=j*n+i,x=sx[i],z=station[j],t=y[b],a=abs(x);
    if(t<6||a<41)continue;
    let cov=smooth(6,96,t)*smooth(41,96,a)*(1.-smooth(950,2310,a))*(1.-smooth(1650,2530,abs(z-11010)));
    if(cov<.006)continue;
    let r=x*.752+z*.658,v=z*.752-x*.658;
    let scar=chip22(.0132*r,.0233*v);
    let fault=chip22((r+7.9*scar)/76.,v/43.);
    let t1=chip22((v-t*.033)/29.17,(r-v*.037)/73.2);
    let to=chip22((v+26.)/191,(r+21.)/132);
    let valueA=altitude(x+36.*fault+39.7*to+11.7*t1,z+18.*scar-21.*to+6.1*t1);
    let valueB=altitude(x+(57.6+12.*to)*(to>.007?1:-.76)+18.*fault,z+31.*to+27.*fault);
    let reach=Math.min(t*1.41+21.,Math.max(valueA,valueB-46.-57*abs(fault)));
    let block=t*.58+.42*reach;
    let cut=smooth(.073,.28,abs(fault-.35*t1+.091));
    let bank=t-7.-16.*t1+27*scar+31*fault-23*to;
    // Small horizontal shelves make places for wind-shaped crowns.
    let spacing=36.+15*to;
    let strut=block/spacing+.43*scar+.026*r*.19;
    let step=strut-floor(strut);
    let bed=(smooth(.17,.74,step)-step)*spacing;
    let level=block+bed*.82+37*to+22.*t1-23.*(1-cut)+21.6*scar;
    let stone=.73*level+.27*bank;
    if(a<74)stone=min(stone,212);
    height[b]=Math.max(4.,t+cov*(stone-t));
  }
  let tmp=y;y=height;height=tmp;
 }
 let ridges=0,change=0,start=0;
 for(let [k,p,uv,col,ix]of tiles){
  for(let j=0;j<p.length/(3*n);j++)for(let i=0;i<n;i++){
   let q=(j*n+i)*3,b=(start+j)*n+i,h0=p[q+1],h1=y[b];
   if(h0-h1>8)ridges++;change=Math.max(change,Math.abs(h0-h1));
   p[q+1]=h1;
   if(i&&i+1<n&&start+j>0&&start+j<rows-1){
    let shade=Math.max(.0,Math.min(.24,(.25*(y[b-1]+y[b+1]+y[b-n]+y[b+n])-h1)*.021));
    let broad=.923+.19*chip22(sx[i]*.032,station[j+start]*.032)+.042*Math.sin(h1*.13+sx[i]*.043+station[j+start]*.022);
    for(let a=q;a<q+3;a++)col[a]*=(broad-shade);
   }
  }
  start+=p.length/(3*n)-1
 }
 function bracket(arr,d){let i=0,k=arr.length-1;while(k-i>1){let m=(i+k)>>1;if(arr[m]>d)k=m;else i=m}return i}
 function altitude(x,d){
   let j=bracket(station,d),v=(d-station[j])/(station[j+1]-station[j]),D=x-slide[j]-(slide[j+1]-slide[j])*v;
   let i=bracket(sx,D),u=(D-sx[i])/(sx[i+1]-sx[i]),K=j*n+i;
   if(u<-.01||u>1.01||v<-.01||v>1.01)return -1e5;
   // Both triangles use (i,j) -- (i+1,j+1) as their common edge.
   return (1-max(u,v))*y[K]+min(u,v)*y[K+n+1]+(u>v?(u-v)*y[K+1]:(v-u)*y[K+n])
 }
 if(typeof process!=='undefined')console.log('Ridge22',station[0],n,rows,'crests removed',ridges,'max delta',change.toFixed(1));
 return {lo:station[0],hi:station[rows-1],altitude}
}
// Contact penumbrae for the WebGL renderer. Scatter visibility is computed
// in physical units once, after crown and rock sizes and footings are final.
function webFooting22(anchors,batch){
 const {abs,min,max,exp,floor}=Math, cells=new Map(),size=19;
 for(let i=0;i<anchors.length;i+=9){
   let k=anchors[i],x=anchors[i+2],y=anchors[i+3],z=anchors[i+4],w=anchors[i+6],d=anchors[i+7],H=anchors[i+8];
   if(k>6)continue;
   let tree=k<4,rx=min(17.,max(2.67,(tree?.541:.467)*w)),rz=min(18.,max(3.,(tree?.59:.466)*d));
   let bar=tree?.248:.294,ground=tree?y+1.71:y+H*.4;
   for(let b=floor((z-1.56*rz)/size);b<=floor((z+1.56*rz)/size);b++)for(let a=floor((x-1.56*rx)/size);a<=floor((x+1.56*rx)/size);a++){
     let key=a+16384*b;if(!cells.has(key))cells.set(key,[]);
     cells.get(key).push(x,ground,z,1/(rx*rx),1/(rz*rz),bar)
   }
 }
 for(const [k,p,tex,col]of batch)if(k<4){
   for(let j=0;j<p.length;j+=3){
    let x=p[j],z=metres22(-p[j+2]),y=p[j+1];
    let cell=cells.get(floor(x/size)+16384*floor(z/size));
    if(!cell)continue;
    let m=1;
    for(let i=0;i<cell.length;i+=6){
     let a=cell[i]-x,b=cell[i+2]-z,c=cell[i+1]-y;
     let d=a*a*cell[i+3]+b*b*cell[i+4]+c*c*.022;
     if(d<2.43)m*=1-cell[i+5]*exp(-1.73*d)
    }
    m=max(.59,m);col[j]*=m;col[j+1]*=m;col[j+2]*=.23+.77*m
   }
 }
}
// Resolve an authored section before passing its physical positions to both renderers.
function district22(generator,emit,sites,cheap){
 if(!massifs22.length)crags16(()=>{},[],cheap,true);
 let base=sites.length,grids=[],batch=[],deckN=0;
 generator(function(k,p,uv,c,ix,fade){
  let n=ix[2]-1;
  if(k<4&&p.length>300&&n>50&&p[0]<-700&&p[(n-1)*3]>700&&-p[2]<-p[p.length-1]&&p.length%(n*3)===0){
   let t=grids[grids.length-1];
   if(!t||t[t.length-1][4][2]!=ix[2]||Math.abs(t[t.length-1][1].at(-1)-p[2])>.0001){t=[];grids.push(t)}
   t.push([k,p,uv,c,ix,fade])
  }
  batch.push([k,p,uv,c,ix,fade]);
 },sites,cheap)
 const fields=grids.filter(t=>t[0][1][0]>-2130||t[0][1][0]<-2620).map(t=>ridgeField22(t,cheap));
 const anchors=[];
 let deleted=0,matched=0;
 for(let i=base;i<sites.length;i+=9){
  let k=sites[i],x=sites[i+2],h=sites[i+3],d=sites[i+4],H=sites[i+8];
  let field=fields.find(f=>d>=f.lo-.01&&d<=f.hi+.01);
  let bridge=generator===makeRoad15&&d<7100;
  let G=field?field.altitude(x,d):-1e5;
  if(!bridge&&G<-9999){deleted++;continue}
  if(!bridge){
   let steep=Math.hypot(field.altitude(x+.91,d)-field.altitude(x-.91,d),field.altitude(x,d+.92)-field.altitude(x,d-.92))*.55;
   if(k<4){
    if(steep>2.14||(d>15100&&d<23100&&G<1.07)||(d>7179&&d<14800&&G<1.16)){deleted++;continue}
    h=G-Math.min(H*.17,Math.max(.41,.071*H+.53*steep));
   }else if(k<7){
    if(steep>1.57||((d>23000&&d<31500)&&steep>.837)){deleted++;continue}
    if(d>23100&&d<31400&&Math.sin(d*751.138+x*19.87)>.11){deleted++;continue}
    // Low, broad anchored talus, never a random cliff scan on its own.
    if(d>24000&&d<31500||H<5.7||Math.sin(x*1.19+d*.3)>.03){
     k=6;H=Math.min(H*.69,9.07);
     sites[i+6]=Math.min(2.18*H,sites[i+6]);sites[i+7]=Math.min(1.86*H,sites[i+7])
    }else{H=Math.min(H,18.);sites[i+6]=Math.min(1.45*H,sites[i+6]);sites[i+7]=Math.min(1.57*H,sites[i+7])}
    h=G-H*(k===6?.41:.697)-Math.min(H*.116,steep*.46);
   }else{if(steep>1.32)continue;h=G-.126*H}
   matched++;
  }
  anchors.push(k,sites[i+1],x,h,metres22(d),sites[i+5],sites[i+6],sites[i+7],H);
 }
 if(typeof window!=='undefined')webFooting22(anchors,batch);
 sites.length=base;for(let a of anchors)sites.push(a);
 if(typeof process!=='undefined')console.log('Foot22',generator.name,'grounded',matched,'discard',deleted,'total',anchors.length/9);
 for(let [k,p,uv,c,ix,fade] of batch){
   for(let j=0;j<p.length;j+=3){
    let oldZ=-p[j+2];
    p[j+2]=-metres22(oldZ);
    if(k===22||k===26)p[j]+=Math.sign(p[j])*10;
   }
   emit(k,p,uv,c,ix,fade)
 }
}
// Landscape cross-sections share the same authored centreline as the flight controller.
function bend15(k,q){
 return k===0?27*Math.sin(.0061*q)+12*Math.sin(.0112*q+.71)+8*Math.cos(.0164*q-.32):
 k===1?54*Math.sin(.0041*q+.54)+23*Math.cos(.0075*q):44*Math.sin(q*.0038+.73)-23*Math.sin(q*.00677)
}
function snowBed15(q){return 73+38*Math.sin(.00365*q+.61)+27*Math.cos(.00751*q-.5)}
function duneBed15(q){return 27+10*Math.sin(.0042*q)+9*Math.cos(.0091*q+.31)}
// Natural bridges, spires and suspended stone shelves are built in metres.
// Keep a clear guide volume for the assisted route and the two outer pursuit lines.
function crags16(emit,sites,cheap,collect22=false){
 const {sin,cos,PI,exp,abs,pow,max,min,floor,sign}=Math;
 let seed=78124;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>0)/4294967296;
 const smooth=(a,b,x)=>{let f=max(0,min(1,(x-a)/(b-a)));return f*f*(3-2*f)};
 const cub=(v,t)=>sign(v)*pow(abs(v),t);
 const jungle=[.68,.77,.746],red=[1.08,.652,.48],high=[.48,.679,.887];
 function rock(k,n,h,tone,point){
  let p=[],c=[],uv=[],ix=[],fade=[];
  if(cheap){n=max(7,floor(n*.46));h=max(6,floor(h*.48))}
  for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
   let u=i/n,v=j/h,idx=p.length/3;
   let [d,x,y,shade]=point(u*2*PI,v);
   p.push(x,y,-d);uv.push((x+y*.29)/38,(d+.37*y)/26);fade.push(1);
   let m=shade*(.85+.09*sin(x*.73+y*.31+d*.046)+.08*cos(y*1.27+.21*d)+rnd()*.12);
   c.push(tone[0]*m,tone[1]*m,tone[2]*m);
   if(i*j)ix.push(idx-n-2,idx-n-1,idx,idx-n-2,idx,idx-1)
  }
  emit(k,p,uv,c,ix,fade);return [p,ix]
 }
 function tower(k,tone,d,x,top,r,l,floorY=-42,skew=0){
  let phase=rnd()*9,az=rnd()*2*PI;
  // Preserve the original seeds for all terrain, footings and tree sites.
  let tall=top-floorY,sand=k===2,granite=k===3;
  let steep=granite&&tall>120;
  let carve=steep&&(abs(d-1841)<107||abs(d-4030)<94);
  if(carve){
   // The old overhang cut through the view of two shrines on this bank.
   x+=sign(x)*29.2;r*=.833;l*=.851;tall*=.84;
  }
  if(collect22&&floorY<38)massifs22.push([k,d,x,floorY+tall,r,l,skew,phase,az]);
  // Advance the authored pseudo-random stream by the original azimuth samples.
  for(let iter22=0;iter22<(cheap?19*19:43*40);iter22++)rnd();
 }
 function bridge(d,h,depth,height,slope,type,phase){
  let w=type===3?147:119;
  let snapshot=seed;
  let deck17=rock(type,98,193,type===3?jungle:high,(a,v)=>{
   let r=2*v-1,x=w*r,arch=h-34*r*r-114*pow(abs(r),4.2);
   let wave=sin(8.1*r+phase)+.42*cos(r*19.34+phase*.7)+.15*sin(a*6+r*23);
   let bedding=.81*sin(r*31+2.117*sin(a*3+phase))+.427*cos(15*a-16.72*r)+.421*sin(45*r+6*a+phase);
   let buttress=smooth(.295,.875,abs(r)),crest=smooth(.023,.818,sin(a));
   let width=(1+.113*wave+.033*cos(a*7+r*19)+.191*r*r+.061*sin(4*a+v*13.4+phase));
   let d0=d+.183*x+6*cos(4*r+phase)+depth*width*cub(cos(a),.681)+bedding*.72;
   let y=arch+slope*(d0-d)+3.61*wave+height*(.397+width*cub(sin(a),.645))+2*sin(a*3+v*26);
   let lith=sin(.118*x+phase+.082*(d0-d))+.39*cos(.20*x-.205*(d0-d)+phase);
   y+=bedding*.894+2.21*lith+crest*(smooth(-1.05,1.17,lith)*(3.4+2.1*phase)+2.57*wave+3.21);
   y-=buttress*11.92*(1.-crest);
   if(sin(a)>.19){
    let top=h+.273*x*slope+height*(1.439+.049*cos(7.42*r+phase))+5.9*wave+5.3+3.13*sin(.039*x+phase)-37.*r*r;
    if(y>top-5.)y-=smooth(-5.,5.,y-top)*Math.max(0,y-top)*.82;
   }
   if(abs(x)<49)y=max(y,h-.97*height+slope*(d0-d)-1.44*abs(x/40));
   return [d0,x,y,.88+.12*wave+.21*sin(a)]
  })
  // Preserve the downstream deterministic seed despite the denser natural bridge.
  seed=snapshot;for(let i=0;i<(cheap?23*54:49*113);i++)rnd();
  // Root trees on the upper surface of the actual tessellated arch, including the reduced mobile mesh.
  function foot17(x,dz,fallback){
    let [p,ix]=deck17,highY=-Infinity;
    for(let j=0;j<ix.length;j+=3){
      let a=ix[j]*3,b=ix[j+1]*3,c=ix[j+2]*3;
      let x1=p[b]-p[a],x2=p[c]-p[a],z1=p[b+2]-p[a+2],z2=p[c+2]-p[a+2];
      let dx=x-p[a],dz0=-dz-p[a+2],det=x1*z2-x2*z1;
      if(abs(det)<1e-6)continue;
      let u=(dx*z2-dz0*x2)/det,v=(dz0*x1-dx*z1)/det;
      if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)highY=max(highY,p[a+1]+u*(p[b+1]-p[a+1])+v*(p[c+1]-p[a+1]));
    }
    return Number.isFinite(highY)?highY-1.25:fallback;
  }
  if(!collect22)for(let j=0;j< (cheap?21:57);j++){
    let x=107*sin(j*4.717+phase+.79*sin(.39*j)),r=x/w;
    let dz=d+.183*x+6*cos(4*r+phase)+.41*depth*cos(.817*j+2.11);
    let y=foot17(x,dz,-1e4),H=6.4+4.73*(.9+.71*sin(13.17*j+phase));
    if(y>-9999&&abs(x)>7&&sin(.036*x+phase)<.841)sites.push(j%5===1?1:0,j%4===1?1:0,x,y-.031*H,dz,(73.194*j+38.6)%360,H*.962,H*1.14,H);
  }
  for(let j=0;j<18;j++){
   let x=(rnd()*2-1)*106,r=x/w,h0=h-34*r*r-114*pow(abs(r),4.2);
   let dz=d+.183*x+6*cos(4*r+phase),y=h0+height*1.1;
   if(abs(x)>52)sites.push(floor(rnd()*2),1,x,foot17(x,dz,y-9),dz,360*rnd(),11,13,11+rnd()*10);
   if(j%2===0){
    let a=h0+height*.41;
    tower(type,jungle,dz,x,a+19+25*rnd(),12+12*rnd(),9+8*rnd(),a-6,11*rnd());
   }
  }
  for(let dir of [-1,1]){
   tower(type,jungle,d+dir*21,dir*112,h+13+dir*27,56,65,-47,dir*12);
   tower(type,jungle,d-57,dir*126,h-31+dir*21,49,46,-59,-dir*9)
  }
 }
 // The second bridge is a tilted talus roof rising above the player's climbing path.
 bridge(2068,194,32,26,.13,3,.16);
 bridge(3563,213,44,37,.416,3,2.13);
 for(let j=0;j<20;j++){
   let s=j%2?1:-1,d=130+226*(j+rnd()*.53),span=71+65*rnd(),w=26+46*rnd();
   tower(3,jungle,d,s*(span+.74*w),89+174*rnd(),w,54+67*rnd(),-37,s*rnd()*32)
 }
 for(let j=0;j<34;j++){
   let s=j%2?1:-1,q=180+142*(j+rnd()*.7),w=17+34*rnd(),x=bend15(1,q)+s*(49+122*rnd()+w*.98);
   tower(2,red,25400+q,x,duneBed15(q)+113+110*rnd(),w,41+33*rnd(),-5,24*rnd()-12)
 }
 for(let n=0;n<26;n++){
   let q=142+n*155+rnd()*78,s=n%2?1:-1,w=26+44*rnd();
   let x=bend15(2,q)+s*(63+79*rnd()+w);
   tower(0,high,33100+q,x,snowBed15(q)+103+164*rnd(),w,58+54*rnd(),-15,-s*31)
 }
 // A broken line of basalt columns rising around the moonlit pass.
 for(let n=0;n<28;n++){
   let q=-244+n*129+rnd()*100,s=n%2?1:-1,w=12+24*rnd(),x=bend15(0,q)+s*(max(39,26+38*rnd())+w);
   let clear=true;
   for(let [dir,v] of [[1,324],[-1,857],[1,1508],[-1,2007],[1,2726],[-1,3116]])if(s===dir&&abs(q-v)<91)clear=false;
   if(clear)tower(1,high,17500+q,x,59+rnd()*144,w,20+23*rnd(),-18,-s*15)
 }
}

// Outlying ridges continue beyond the two ends of the crossing.
// They are independent of the player's path and remain in place when the camera turns.
function border20(emit,cheap){
 const {sin,cos,exp,pow,abs,PI}=Math;
 function mound(x,d,w,seed){
  let y=0;
  for(let i=-4;i<=4;i++){
   let a=i*491+181*sin(i*36.59+seed);
   let z=d-289*sin(i*76.3+seed);
   let q=147+143*(.5+.5*cos(i*8.173+seed));
   let h=w*(.43+.73*(.5+.5*sin(i*5.34+seed)));
   let dx=(x-a)/q,dz=z/(310+51*sin(seed+i));
   y+=h*exp(-dx*dx-dz*dz)/(1.+abs(dx)*.24)
  }
  let f=sin(x*.024+d*.017)*.21+.16*cos(x*.0215+d*.027)+cos(.037*x-.018*d)*.061;
  let crag=.069*sin(.075*x+sin(.037*d)*.74)+.033*cos(x*.134-d*.021)+.024*sin(.156*x+d*.057);
  let skirt=1.-Math.min(1.,Math.abs(d)/738.);return -76+(.923+.43*f+.236*crag)*Math.min(498+144*seed*.12,y)+71*skirt;
 }
 for(let front of [-1,1]){
  for(let wall=0;wall<2;wall++){
   let nx=cheap?104:256,ny=cheap?13:41,p=[],uv=[],co=[],ix=[],fade=[];let seed=front+Math.PI*wall;
   for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    let x=4520*(i/nx-.5),q=(j/ny-.5)*1410;
    let z=(front>0?5680:-1610)+front*(790*wall+q);
    let id=p.length/3,h=mound(x,q,476.+384*wall,seed);
    if(j===0||j===ny)h=-265;
    p.push(x,h,-z);uv.push(x/31+h/55,z/38);fade.push(1);co.push(.645,.79,.93);
    if(i*j)ix.push(id-nx-2,id-nx-1,id,id-nx-2,id,id-1)
   }
   emit(front>0?3:0,p,uv,co,ix,fade)
  }
 }
}
function makeRoad15(emit,sites,cheap=false){
 crags16(emit,sites,cheap);
 border20(emit,cheap);
 const {sin,cos,abs,min,max,floor,ceil,sqrt,exp,pow,PI}=Math;
 const sat=x=>min(1,max(0,x)),s=(a,b,t)=>{let x=sat((t-a)/(b-a));return x*x*(3-2*x)},blend=(a,b,t)=>a+(b-a)*t;
 const hash=(x,y)=>{let v=Math.imul(x,424121)^Math.imul(y,152579);v=Math.imul(v^v>>>17,223971517);return((v^v>>>11)>>>0)/4294967296};
 function n(x,y){
  let i=floor(x),j=floor(y),u=s(0,1,x-i),v=s(0,1,y-j);
  return blend(blend(hash(i,j),hash(i+1,j),u),blend(hash(i,j+1),hash(i+1,j+1),u),v)
 }
 function fold(x,y){let v=0,a=.636;for(let j=0;j<4;j++){let b=n(x,y)*2-1,t=1.043-sqrt(.039+b*b);v+=t*(.52+.48*t)*a;let p=x;x=1.68*x-1.19*y;y=1.19*p+1.68*y;a*=.406}return v}
 for(let k=0;k<3;k++){
  let origin=[17500,25400,33100][k],end=[4290,5790,4780][k],klass=[1,2,0][k],rng=19283+145729*k;
  function rand(){return(rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296}
  let falls=k===0?[[1,324,56,106,31],[-1,857,65,141,43],[1,1508,74,83,33],[-1,2007,57,126,23],[1,2726,62,174,29],[-1,3116,73,118,38],[1,659,51,48,12],[-1,2414,82,75,17]]:[];
  const bars16=Array.from({length:46},(_,j)=>[(j%2?1:-1)*(16+8*hash(j,752)),66+90*j+29*hash(j,238),4.51+10*hash(j,920),10+26*hash(j,54),4.34+6.72*hash(j,751)]);
  function bank16(q,u){
   let a=u>0?1:-1;
   return max(17,28.72+6.66*sin(q*.0096)+5.71*cos(q*.0153)+a*(6.2*sin(q*.0207+.61)+5.43*cos(q*.0317))+13.8*(n(15+a,q*.034)-.5)+3.5*(n(19+a,q*.182)-.5)+5.51*(n(151+a,q*.0041)-.51))
  }
  let peaks=Array.from({length:k?52:64},(_,i)=>[(i%2?1:-1)*(86+rand()*338),-575+(end+1070)*(i+rand()*.86)/(k?52:64),52+rand()*127,117+rand()*153,71+rand()*(k===2?302:167),rand()*.83-.4]);
  let xcount=cheap?(k===0?112:98):(k===0?262:216),step=cheap?(k===0?5.66:8.31):(k===0?2.08:3.65);
  let rows=ceil((end+1360)/step),width=xcount+1,each=cheap?108:136;
  let vec=new Float32Array((rows+1)*width),plane=new Float32Array(vec.length),colour=new Uint8Array(vec.length);
  let dist0=j=>-1360+j*step,side0=i=>{let u=2*i/xcount-1;return u*(108+294*u**2+1310*u**8)};
  for(let j=0;j<=rows;j++){
   let q=dist0(j),bend=bend15(k,q),width0=32+5.1*sin(q*.0096)+4*cos(q*.0153),open=n(39+k,q*.0032);
   let nearby=peaks.filter(p=>abs(q-p[1])<p[3]*1.33);
   for(let i=0;i<=xcount;i++){
    let u=side0(i),x=u+bend,d=abs(u),c=n(x/95+7,q/131),silt=n(x/36+.51,q/56);
    let mass=fold((x+11*silt+43*c)/187,q/215),crag=fold((x+3*silt)/53,q/87);
    let ramp=s(34,105+94*c,d),far=s(235,1150,d);
    let peak=0;
    for(let pt of nearby){
     let dz=q-pt[1],dx=x-pt[0]+dz*pt[5]+18*(c-.41)+9*(silt-.39);
     let r=(dx/pt[2])**2+(dz/pt[3])**2;
     if(r<1.63)peak=max(peak,(1-s(.035,1.63,r))*pt[4])
    }
    let range=far*(58+148*c+198*fold(x/367,q/491)+49*n(x/525+14,q/290)),steep=.87+mass*.15+.13*(silt-.5),y;
    if(k===0){
     // A sinuous gravel bar, bank cuts, small islets and eroded outcrops.
     let bank=bank16(q,u),edge=d-bank;
     let cliff=s(12+open*29,43+73*open,edge+12*silt+15*crag);
     let cap=4.41*sin(q*.029+5*mass)+13*c+6.3*crag;
     let scree=n(x/6.1,q/11.35),ledge=fold((x+2.4*silt)/11,q/18);
     y=-7+1.63*silt+6.8*s(-17,1.8,edge)+s(-3,18,edge)*(6+4.41*crag+5.93*n(x/19,q/33));
     y+=s(-7,3,edge)*(1.61*ledge+1.94*scree-1.527);
     y+=cliff*(22+(1-open)*56+53*c+36*crag+16*mass)+ramp*(peak*steep+cap+48*mass);
     let fin=(.12+.76*n(x/47,q/73))*s(.41,.74,n(x/19,q/58));
     y+=s(26,73,d)*fin*(11+24*crag)+s(14,41,d)*s(-3,26,edge)*sin(2.1*mass+u*.79)*.8;
     y+=far*(59+107*mass)+range;
     for(let stone of bars16){
       let dz=q-stone[1];if(abs(dz)>stone[3]*1.24)continue;
       let dis=((u-stone[0]+.11*dz-4*silt+2)/stone[2])**2+(dz/stone[3])**2;
       let bar=(1-s(.023,1.24,dis))*(stone[4]+1.61*crag+.73*scree);
       if(bar>.01)y=max(y,bar-3.74);
     }
     for(let [dir,z0,r,h,w]of falls){
      let dz=q-z0;if(abs(dz)>w+58)continue;
      let dx=dir*u;
      let weight=s(22,46,dx)*(1-s(r+12,r+81,dx))*(1-s(w*.48,w*.54+50,abs(dz)));
      let lip=s(r-7,r+2,dx+1.8*silt+4*crag);
      let shelf=-3+lip*(h+3+6*mass)+23*s(w*.39,w*.58,abs(dz))*crag;
      y=blend(y,shelf,weight);
     }
    }else if(k===1){
     let h=duneBed15(q);
     let dunes=(.65+.35*n(x/128,q/146))*(17+32*pow(1-abs(sin(.031*x+.014*q+3*c+.34*silt)),1.16)+15*silt);
     let gorge=.5+.5*sin(q*.0041+1.8*sin(q*.0015)),stone=s(.22,.72,c*.54+.56*gorge);
     let terrace=13+54*s(42,73,d+31*mass+17*silt)+43*s(98,117,d+18*c)+53*s(137,175,d+47*mass);
     let floor=h+6.7*(silt-.52)+4*sin(.108*x-.019*q+3*n(x/62,q/41));
     y=floor+ramp*(blend(dunes,terrace*(.63+.53*c)+12*crag,stone)+.82*peak*steep)+range;
     y+=ramp*stone*(2.61*sin(y*.48+x*.014+q*.012)+10.3*mass)
    }else{
     let base=snowBed15(q),fan=s(29,162+42*open,d+16*silt);
     y=base-14+8*silt+6*mass+7*cos(q*.031+6*c)+ramp*(42*crag+94*mass+65*open)+fan*(peak*steep+93*c)+range*1.38;
     y+=ramp*(6*sin(q*.083+2*silt)+21*fold(x/32,q/48));
    }
    let idx=j*width+i;
    vec[idx]=y;plane[idx]=x;colour[idx]=min(253,floor((.51+.28*c+.16*n(x/13,q/16)+.19*crag)*207))
   }
  }
  for(let start=0;start<rows;start+=each){
   let p=[],uv=[],field=[],ix=[],bl=[];
   for(let j=start;j<=min(rows,start+each);j++){
    let q=dist0(j),z=q+origin;
    for(let i=0;i<=xcount;i++){
     let id=j*width+i,x=plane[id],y=vec[id],u=side0(i),d=abs(u);
     let dx=(vec[id+(i<xcount?1:0)]-vec[id-(i>0?1:0)])/max(1,side0(i+1)-side0(i-1));
     let dz=(vec[id+(j<rows?width:0)]-vec[id-(j>0?width:0)])/(2*step);
     let slope=sqrt(dx*dx+dz*dz),wall=s(.65,2.25,slope),tone=colour[id]/206;
     let lit=max(.42,.91+(.21*dx-.14*dz)/sqrt(1+slope*slope));
     let stones=k===0?[.57,.72,.82]:k===1?[1.41,.76,.39]:[.46,.61,.756];
     let c=k===0?[.635,1.06,.785]:k===1?[1.56,1.12,.72]:[1.31,1.47,1.65];
     let pine=blend(.84,1.12,n(x*.079,q*.083)),v=p.length/3;
     let grain=k===1?1+.117*sin(y*.79-.18*x)+.038*sin(y*3.6+.041*q):1;
     p.push(x,y,-z);uv.push((x+.47*y)/27,(z+.69*y+.16*x)/33);
     for(let a=0;a<3;a++)field.push(blend(c[a],stones[a],wall)*tone*lit*grain*pine);
     bl.push(1);
     if(j>start&&i)ix.push(v-width-1,v-width,v,v-width-1,v,v-1)
     if(j<=0||j>=rows||i===0||i>=xcount||q< -704||d>495||d<(k===0?15.2:34)||slope>1.74||y<(k===0?-.38:3.8))continue;
     let pineDust=n(x*.037+1.18,q*.023+5),canopy=n(x*.021,q*.019),bank0=k===0&&y<5.63;
     let tree=k!==1&&canopy>.349&&y<(k?271:245)&&y>(k?2.2:1.31);
     let density=(tree?.068+(k===0?.068:0)*pineDust:k===0?(bank0?.094:.022):k===1?.024:.024)*step/3.6;
     if(rand()<density){
      let kind=tree?(k===2||rand()<.67?floor(2*rand()):rand()>.47?2:3):4+floor(2*rand());
      let color=tree?(k===2?3:0):k===1?2:0;
      let h=tree?(3.15+8.7*rand()+pow(rand(),2.86)*13*pineDust)*(bank0?.81:k===0?1.23:1.05):bank0?(.59+4.61*pow(rand(),2.22)):min(33,4+19*rand());
      let w=h*(.49+rand()*.68)*(bank0&&!tree?1.27:1);
      if(d<22&&h>4.5)h*=.39;
      sites.push(kind,color,x,tree?max(.09,y-min(1.5,.115*h)):y-h*.46,z,rand()*360,w,w*(.84+.29*rand()),h);
      if(!cheap&&k===0&&!tree&&bank0&&rand()>.34){
       for(let a=0;a<3;a++){
        let x0=x+rand()*3.87-1.87,z0=z+rand()*4.98-2.5,H=.49+rand()*1.29;
        sites.push(4+a%2,0,x0,max(.012,y-H*.73),z0,rand()*360,H*(1.23+rand()),H,H);
       }
      }
     }
    }
   }
   emit(klass,p,uv,field,ix,bl)
  }
  if(k===0){
   let p=[],uv=[],c=[],ix=[],cnt=cheap?16:35;
   for(let j=0;j<=rows;j++){
    let q=dist0(j),b=bend15(k,q);
    for(let i=0;i<=cnt;i++){
     let u=(i/cnt*2-1)*65,x=b+u,id=p.length/3;
     p.push(x,.53+.074*sin(.149*q+.73*u),-origin-q);
     let bank=bank16(q,u)-abs(u),foam=1-s(-1.3,5.5,bank+3*n(x*.3,q*.24)),ed=0;
     for(let bar of bars16)if(abs(q-bar[1])<bar[3]*1.3)ed=max(ed,1-s(.46,1.26,((u-bar[0]+.11*(q-bar[1]))/bar[2])**2+((q-bar[1])/bar[3])**2));
     uv.push(x*.072,q*.042);c.push(.036+.57*max(foam,ed*.92),.089+.25*max(foam,.7*ed),.143+.24*max(foam,ed));
     if(j*i)ix.push(id-cnt-2,id-cnt-1,id,id-cnt-2,id,id-1)
    }
   }
   emit(5,p,uv,c,ix,[]);
   for(let [dir,q0,r,h,w]of falls){
    p=[];uv=[];c=[];ix=[];
    for(let j=0;j<=35;j++)for(let i=0;i<=24;i++){
     let u=i/24-.5,v=j/35,q=q0+w*u+2.7*v*sin(12*u+q0);
     let rad=r+4.9-20*sqrt(v)-4*v*sin(6*u);
     let x=bend15(k,q)+dir*rad,y=2+h*(1-v)+4*cos(6*u)*pow(1-v,7),id=p.length/3;
     p.push(x,y,-origin-q);uv.push(u*2,v*5);let a=(.42+.48*n(u*29,q0))*s(.53,.4,abs(u));
     c.push(.72*a,.885*a,a);if(i*j)ix.push(id-26,id-25,id,id-26,id,id-1)
    }
    emit(14,p,uv,c,ix,[]);
    p=[];uv=[];c=[];ix=[];
    for(let j=0;j<=13;j++)for(let i=0;i<=22;i++){
     let u=i/22-.5,v=j/13,q=q0+u*w*(1.14+v*.31),x=bend15(k,q)+dir*(r-9-v*25);
     let y=1+3.44*(1-v)*n(u*13,q*.141),id=p.length/3,a=(1-v)*s(.51,.33,abs(u));
     p.push(x,y,-origin-q);uv.push(u,v);c.push(.62*a,.83*a,.98*a);if(i*j)ix.push(id-24,id-23,id,id-24,id,id-1)
    }
    emit(15,p,uv,c,ix,[])
   }
  }
 }
}

// 岩鳞。坐标以额顶为参照，破裂时每组岩层有独立的重心和速度。
function rockPass15(out,lite=false){
 let groups=new Map(),seed=1292734;
 const {abs,sqrt,min,max,sin,cos,PI,floor,pow}=Math;
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>0)/4294967296;
 const norm=v=>{let n=sqrt(v[0]**2+v[1]**2+v[2]**2);return v.map(t=>t/n)},cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 function batch(g){if(!groups.has(g))groups.set(g,{p:[],uv:[],c:[],ix:[]});return groups.get(g)}
 function shade(g,pt,tone,wet=1){
  let b=batch(g),[x,y,z]=pt;
  let facet=sin(x*2.31+y*1.5+z*1.84);
  let grain=.71+.11*facet+.076*cos(1.23*z-.53*x)+.14*r()+.074*sin(7.2*z+2*y);
  b.p.push(y,z,-x);b.uv.push(.061*x+.12*y+.01*z,.12*z+.038*x);
  b.c.push(tone[0]*grain,tone[1]*grain,tone[2]*grain*wet)
 }
 const slate=[.82,.94,1.13],cool=[.82,1.,1.03],chalk=[1.58,1.4,.966],moss=[.438,.799,.495],warm=[1.47,1.124,.85];
 const grid=(k,cols,rows,point)=>{
   let b=batch(k),base=b.p.length/3;
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    point(i/cols,j/rows);
    if(i*j){
     let q=base+j*(cols+1)+i;b.ix.push(q-cols-2,q-cols-1,q, q-cols-2,q,q-1);
    }
   }
 };
 function shard(g,head,tail,ra,rb,tone=slate,noise=.13,sides=20,count=10){
  let d=tail.map((v,i)=>v-head[i]),a=norm(d),up=abs(a[2])>.92?[1,0,0]:[0,0,1],b=norm(cross(a,up)),c=norm(cross(a,b)),phase=PI*r()*2;
  if(lite){sides=max(6,floor(sides*.59));count=max(4,floor(count*.57))}
  grid(g,sides,count,(u,v)=>{
   let phi=2*PI*u,sp=sin(v*PI),strength=pow(sp,.27+.32*v);
   let a0=1+noise*(sin(5*phi+phase+v*2)*.57+cos(12*phi+phase-v*3)*.43+.3*sin(21*phi+v*6)+.55*(r()-.5));
   let h=ra*strength*cos(phi)*a0,w=rb*strength*sin(phi)*a0,pt=head.map((x,i)=>x+v*d[i]+b[i]*h+c[i]*w);
   shade(g,pt,tone,.93+.09*cos(phase+phi))
  })
 }
 // Root pillar, nose bridge, parted jaws and a pair of long, eroded horns.
 shard(0,[-7,0,-111],[0,0,-8],19.8,17.9,slate,.27,63,61);
 for(let i=0;i<16;i++){
  let a=i*2.39996,n=12+6*r(),p=n*cos(a),q=n*sin(a);
  shard(0,[p-11,q,-123],[p,q,-17-42*r()],2+7*r(),4+5*r(),i%3?slate:cool,.21,15,23);
 }
 shard(1,[-21,0,-9],[9,0,-13],16.8,13.1,slate,.16,44,28);
 shard(2,[-4,0,-11],[24,0,-10],9.4,5.42,cool,.12,46,23);
 shard(3,[-8,0,-18],[25,0,-24],9.6,3.83,slate,.159,43,19);
 shard(4,[12,0,-9],[27,0,-10],7.95,4.66,slate,.12,32,19);
 for(let s of [-1,1]){
  let k=s===1?5:6;
  shard(k,[-5,8*s,-6],[-21,15*s,13],3.6,3.22,chalk,.11,21,15);
  shard(k,[-19,14.32*s,11],[-32,17*s,17],1.47,1.92,warm,.19,15,12);
  shard(k,[-16,13*s,6.7],[-13,15*s,16],1.27,1.43,chalk,.12,15,12);
  shard(k+2,[7,6*s,-5.15],[-15,17*s,2.76],3.52,2.13,warm,.13,21,15);
  shard(k+2,[1,5*s,-5.3],[11,8*s,-8.5],3.41,1.41,slate,.094,16,10);
  for(let i=0;i<7;i++){
   let x=-9-i*.68,y=9*s;
   shard(9+i,[x,y,-7-i*3.54],[x-12-r()*7,(17-i*.36)*s,-3-i*3.82],4.54,2.51,i%2?cool:slate,.124,14,11)
  }
  shard(2,[20,5.2*s,-11.6],[21,5.2*s,-20.4],1.25,1.7,chalk,.066,13,7);
  for(let j=0;j<4;j++)shard(3,[9+2*j,5.5*s,-22],[10+2*j,5.5*s,-19.4+j*.3],.49,.74,warm,.12,10,6);
  shard(4,[20,3.1*s,-8.6],[19.4,5*s,-5.09],2.05,1.69,cool,.14,17,8);
  for(let i=0;i<22;i++){
   let x=r()*31-17,y=(4+r()*5)*s,H=-4.54-min(4,abs(x)*.15);
   shard(10+i%6,[x,y,H-1],[x-3*r(),y+.8*s,H+1.8*r()],.53+1.31*r(),.5+2*r(),i%3?slate:moss,.23,10,6)
  }
 }
 for(let j=0;j<8;j++)shard(12+j,[-3-j*2,0,-5.61],[-7-j*2.7,0,2.4+3*r()-j*.79],2.9,1.77,j%3?cool:moss,.23,17,12);
 // The first landing is seen from eye height. Generate the cliff, stones, and bent grass separately.
 function lip18(a){return 14.16-2.84*sin(a)+1.46*sin(a*3)+.962*cos(a*8+.42)+.57*sin(a*13)}
 function earth18(x,y){
   let a=Math.atan2(y,x),rad=Math.hypot(x,y)/lip18(a);
   let grass=.54+.192*sin(x*1.82+y*.881)+.24*cos(.547*x-1.53*y)+.14*sin(3.04*x-2.6*y+.51);
   let seam=.107*sin(.664*x+y*1.038)+.032*cos(x*3.19-y*2.73)+.012*sin(x*8.71+y*6.95)+.005*cos(x*14.9+3.8*y);
   let patch=max(.0,grass-.31);
   return [seam+.102*patch-.044-pow(rad,3.2)*(1.34+.57*sin(a*9)+1.42*max(0.,sin(a))),grass,rad]
 }
 grid(60,lite?139:244,lite?59:116,(u,v)=>{
   let a=2*u*PI,D=lip18(a)*v,x=D*cos(a),y=D*sin(a),[z,m]=earth18(x,y);
   shade(60,[x,y,z],[.82+.254*(1-m),.643+.62*m,.511+.14*m])
 });
 grid(60,lite?85:244,lite?19:46,(u,v)=>{
   let a=2*u*PI,D=lip18(a),offset=(4+sin(33*a+3*v))*v;
   let x=(D+offset)*cos(a),y=(D+offset)*sin(a);
   let z=earth18(D*cos(a),D*sin(a))[0];
   shade(60,[x,y,z-.034-373*v*v],slate)
 });
 let nGravel=lite?196:474;
 for(let i=0;i<nGravel;i++){
   let a=i*2.4+r()*.77,dist=1.6+9.4*r(),x=cos(a)*dist,y=sin(a)*dist,[z,m,rd]=earth18(x,y);
   if(rd>.91)continue;
   let pebble=(.028+.187*pow(r(),3)+.37*pow(r(),4)*min(1,abs(x)*.12))*(dist<3?.62:1);
   let tone0=[.422+r()*.37,.449+r()*.26,.436+r()*.135];
   let phase=PI*r()*2,tilt=r()-.5,lobe=.17+.41*r(),span=1.56*r()+.56;
   grid(63,lite?9:15,lite?5:8,(u,v)=>{
    let phi=2*PI*u,st=pow(sin(v*PI),.43)*pebble*(1+.131*sin(phi*3+phase)+.082*cos(v*8-phi*4));
    let xx=st*span*cos(phi),yy=.936*st*sin(phi);
    let h=pebble*(v*1.94-1)*lobe+.148*xx*tilt+.092*yy+.051*st*sin(phi*7);
    shade(63,[x+xx+.096*v*pebble,y+yy,z+h-.087*pebble],tone0)
   })
 }
 // Handfuls of fescue and pale seed heads thin out near the worn trail. The base of each stem is pinned.
 let b18=batch(64);
 for(let t=0;t<(lite?987:2387);t++){
   let x=r()*18-9,y=r()*16-6,[h,m,rd]=earth18(x,y),dist=Math.hypot(x,y),trail=abs(x+sin(y*.81)-.266*y);
   if(rd>.919||dist<1.45||m<.34+.23*r()||trail<1.03&&r()<.93||x< -2&&y< -2&&r()<.71)continue;
   let seed=r(),h0=(.083+.247*r())*(.48+.41*m),k=lite?7:16,cl=.76+.49*r();
   for(let j=0;j<k;j++){
     let a=r()*2*PI,len=(r()*.78+.65)*h0,dx=sin(a),dy=cos(a),radius=.196*r();
     let bx=x+radius*dx,by=y+radius*dy,bz=earth18(bx,by)[0]-.024,grain=j==0&&seed>.43;
     if(grain)len*=1.54;
     let wide=(grain?.0036:.005+.0093*r()),tilt=(.161+.54*r())*(grain?.51:1.);
     let cr=cl*(.23+.162*seed+r()*.095),cg=cl*(.28+.061*seed+r()*.067),cb=cl*.093;
     let base=b18.p.length/3,steps=grain?7:lite?2:4;
     for(let i=0;i<=steps;i++){
       let v=i/steps,sh=v*v,straw=grain&&i>=5,pale=straw?1:.0;
       let width=wide*(1.-v*.933)+(straw?.019*sin((i-4)*PI/3):0);
       let lift=len*v*(1.-tilt*.38*sh),lean=len*tilt*v*(.34+.66*v);
       for(let s of [-1,1]){
        b18.p.push(by+lean*dy+s*width*dx,bz+lift,-bx-lean*dx-s*width*(-dy)-.21*len*sh);
        b18.uv.push(.5+.5*s,v);
        let shade=.147+.881*pow(v,.78);
        b18.c.push(shade*(cr+.54*pale),shade*(cg+.358*pale),shade*(cb+.14*pale));
       }
       if(i){let w=base+2*i;b18.ix.push(w-2,w-1,w,w,w-1,w+1)}
     }
   }
 }
 // Short rear shot only. V3 wrists and wings attach to this inferred silhouette.
 const ink16=[.046,.083,.128],hem16=[.039,.143,.191],brass16=[1.08,.623,.181],blue16=[.081,.238,.273],silk16=[.038,.065,.094],hair16=[.012,.019,.031];
 function lathe16(k,rows,c,ruffle=0,sides=42,phase=0){
  grid(k,sides,rows.length-1,(u,v)=>{
   let a=2*PI*u+phase,t=rows[Math.round(v*(rows.length-1))];
   let [z,x,y,rad,rx]=t;
   let pleat=1+ruffle*(.57*sin(13*a+v*.92)+.31*sin(19*a+v*2.7)+.12*cos(27*a+v*1.1))*(.61+.39*v);
   let flare=.014*ruffle*sin(a*4+7*v);
   let dx=cos(a)*rx*pleat,dy=sin(a)*rad*pleat;
   shade(k,[x+dx,y+dy,z+flare],c.map(m=>m*(1+.071*cos(7*a+v)+.33*(pleat-1))));
   let B=batch(k);B.uv[B.uv.length-2]=u*3;B.uv[B.uv.length-1]=v*2;
  })
 }
 let body=[[-.131,-.081,0,.059,.071],[-.176,-.098,0,.151,.118],[-.202,-.102,0,.201,.145],[-.251,-.109,0,.224,.154],[-.345,-.121,0,.193,.161],[-.423,-.125,0,.181,.142],[-.514,-.144,0,.153,.131],[-.598,-.152,0,.146,.138],[-.68,-.159,0,.161,.127],[-.778,-.174,0,.2,.138]];
 lathe16(61,body,ink16,.081,48);
 lathe16(62,[[-.544,-.15,0,.159,.138],[-.555,-.15,0,.16,.141],[-.566,-.151,0,.161,.142],[-.621,-.156,0,.163,.145],[-.63,-.156,0,.16,.142]],brass16,.016);
 lathe16(61,[[-.564,-.151,0,.164,.145],[-.62,-.156,0,.167,.149]],silk16,.018);
 lathe16(61,[[-.6,-.158,0,.149,.136],[-.661,-.16,0,.171,.152],[-.793,-.176,0,.214,.171],[-.934,-.22,.008,.233,.19],[-1.081,-.298,.041,.283,.226],[-1.231,-.41,.092,.311,.233],[-1.289,-.48,.129,.337,.263]],hem16,.169,62);
 lathe16(62,[[-1.26,-.452,.112,.337,.268],[-1.272,-.469,.121,.342,.27]],brass16,.112);
 for(let s of [-1,1]){
  let x=s===1?-.107:.02,y=s*.114;
  lathe16(61,[[-.74,-.16,s*.092,.086,.084],[-.89,-.167,s*.107,.079,.089],[-1.06,-.142+x*.4,s*.12,.075,.087],[-1.22,-.135+x,s*.131,.074,.078],[-1.31,-.154+x,s*.147,.076,.071],[-1.44,-.212+x,s*.155,.055,.064],[-1.526,-.215+x,s*.151,.046,.056]],silk16,.083,30);
  lathe16(61,[[-1.29,-.14+x,.141*s,.074,.077],[-1.317,-.161+x,.146*s,.074,.079],[-1.39,-.202+x,s*.148,.068,.073],[-1.55,-.242+x,s*.153,.052,.062],[-1.61,-.24+x,s*.153,.063,.064],[-1.672,-.188+x,s*.151,.064,.132],[-1.7,-.183+x,s*.15,.067,.144],[-1.71,-.183+x,s*.15,.063,.134]],hair16,.026,34);
  shard(61,[-.11,s*.112,-.205],[-.063,s*.34,-.336],.114,.122,hem16,.048,31,13);
  shard(62,[-.124,s*.13,-.23],[-.087,s*.329,-.238],.103,.094,brass16,.071,27,9);
  for(let layer=0;layer<3;layer++){
   let w=layer*.057;
   grid(61,12,lite?11:24,(u,v)=>{
    let stretch=(1.026+layer*.12)*v,swirl=sin(v*5.61+u*.66-layer*1.83);
    let side=(.117+u*.118+.19*v+.066*v*swirl-w)*s-.114*v*v;
    let d=-.201-.121*v-v*v*(.52+.15*layer)-w+.026*sin(u*14+v*3.42);
    let z=-.269-stretch+.086*cos(u*3.3+s*layer+v*5)*v*v;
    shade(61,[d,side,z],u>.98&&layer===0?brass16:layer===1?silk16:blue16)
   })
  }
 }
 // Topknot with lacquer comb and loose locks against the flash.
 lathe16(61,[[-.216,-.081,0,.088,.083],[-.164,-.076,0,.092,.09],[-.113,-.033,0,.084,.091],[-.073,-.021,0,.082,.111],[-.018,-.018,0,.093,.125],[.039,-.028,0,.096,.116],[.093,-.039,0,.075,.086],[.128,-.051,0,.04,.048],[.134,-.063,0,.009,.013]],hair16,.026,44);
 shard(61,[-.106,0,.075],[-.117,0,.215],.054,.059,hair16,.044,29,14);
 shard(62,[-.107,-.114,.151],[-.108,.139,.16],.008,.008,brass16,.046,14,9);
 for(let j=0;j<(lite?12:34);j++){
  let x=(r()-.5)*.139,y=.22+.45*r();
  grid(61,4,13,(u,v)=>{
   let a=(j*.115+v*5.68),side=x+v*(.046*sin(a+j*.023)-.092*v);
   shade(61,[-.117-.177*v-.227*v*v-.014*cos(u*2*PI)+.037*sin(a-2),side+.012*sin(2*PI*u),.043-v*y],hair16)
  })
 }

 for(let [i,b] of groups)out(i,b.p,b.uv,b.c,b.ix)
}

// 空山 · 独立湖盆、折叠山脊和孤峰，同一组种子供两端使用。单位为米。
function makeVale14(emit,sites,cheap=false){
 const {abs,min,max,sin,cos,exp,pow,sqrt,floor,PI}=Math,origin=10200;
 let seed=71887;function rand(){return ((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>0)/4294967296}
 const lerp=(a,b,t)=>a+(b-a)*t,sat=x=>max(0,min(1,x)),fade=x=>x*x*(3-2*x),s=(a,b,x)=>fade(sat((x-a)/(b-a)));
 function hash(i,j){let x=(Math.imul(i,12171)^Math.imul(j,799471))>>>0;x=Math.imul(x^x>>>16,2246822519);x=Math.imul(x^x>>>13,3266489917);return ((x^x>>>16)>>>0)/4294967296}
 function noise(x,y){
  let i=floor(x),j=floor(y),u=fade(x-i),v=fade(y-j);return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)
 }
 function crag(x,z){
  let f=0,a=.57;
  for(let j=0;j<5;j++){let v=1-abs(2*noise(x,z)-1);f+=a*v*v;a*=.51;let h=x;x=1.74*x-1.1*z+83;z=1.1*h+1.74*z+21}
  return f
 }
 // Primary silhouettes. The low right saddle exposes pale sky on the last backward turn.
 let peaks=[
 [-344,96,384,174,196,.57],[211,299,268,141,134,.43],[264,-76,225,106,210,.45],
 [-128,399,212,109,127,-.47],[-222,470,185,119,168,-.6],[-272,784,302,156,218,-.57],
 [290,699,237,184,224,.38],[365,745,348,114,177,.28],[-151,933,166,117,126,-.03],
 [192,1053,124,126,130,-.23],[343,1198,274,143,190,-.41],[-369,1382,334,153,211,.19],
 [489,1660,357,172,209,-.28],[99,1737,163,123,182,-.23],[-125,1861,150,104,120,.17],
 [-449,-573,376,225,291,-.48],[591,-715,440,234,285,.36],[189,-1126,286,199,182,.51],
 [-207,-1307,288,286,244,.19],[773,2335,482,286,325,.43],[-633,2365,383,218,331,.24],
 [244,2651,407,216,367,-.66],[-237,2921,457,241,373,.55],
 [-686,656,458,258,268,.65],[704,312,442,226,355,-.47],[-807,1568,518,205,308,.29],
 [1028,1330,581,328,444,-.18]];
 function height(x,z,detail){
  let n=noise(.005*x-33,.0046*z),w=noise(x/73,z/77),v=noise(x/553,z/521);
  let ridge=crag((x+22*w+55*n)/137,(z+33*n)/202);
  let far=s(445,1440,abs(x))+s(1250,2930,abs(z-623));
  let d=abs(x+.56*z+153*sin(.0037*z+1)),river=abs(x-96*sin(.00367*z)-54*cos(.0082*z+.4));
  let floor= -19+21*(n-.29)+7*w+12*ridge+21*(v-.5)+(43+58*w)*s(104,278,river);
  let high=0;
  // Folded limestone shelves. A passing crest has a displaced shoulder, a cut
  // through its upper bed, and a second ridge running diagonally to the shore.
  let jr=noise((x+.39*z)/61+91,(z-.31*x)/78-73),jb=noise(x/114-13,z/139+49);
  let seam=noise((x+.28*z)/28+39,(z-.51*x)/31-11);
  let a=x+27*(n-.47)+11*(w-.36)+14*(jr-.44),b=z+39*(w-.39)+27*(n-.6)+12*(seam-.51);
  for(let i=0;i<peaks.length;i++){
   let q=peaks[i],u=b-q[1];if(abs(u)>q[4]*1.83)continue;
   let h=(a-q[0]+u*q[5])/q[3],v=u/q[4],dist0=h*h+v*v;if(dist0>3.91)continue;
   let phase=sin(i*2.17),tilt=cos(i*1.39),along=.66*v+.32*h*phase;
   let p=h+.171*(jb-.5)+.11*phase*sin(v*5.38+tilt);
   let c=max(0,abs(p)-.107-.159*abs(phase)),f=max(0,abs(v)-.112-.144*abs(tilt));
   let m=Math.hypot(c*.946,f*1.157);
   let l=Math.hypot((p-.441*phase-.193)*1.133,(v+.263*tilt-.322)*1.441);
   let lip=s(1.021,.064,m)*(.86+.142*(w-.42)+.152*jb+.097*(jr-.37)+.086*along);
   let terrace=(.47+.193*jb+.099*phase)*s(1.191,.112,l);
   let toe=s(1.93,.44,Math.hypot(p,1.237*v))*(.167+.171*n+.084*jr);
   let split=s(.267,.013,abs(p-.114*v+.218*tilt+.136*(jr-.53)))*(.063+.159*abs(phase))*s(.713,.19,m);
   let bed=.172*s(1.25,.93,m)+.131*s(.76,.26,m)*(.87+.13*tilt);
   let knee=s(1.04,.26,Math.hypot((p+.25*tilt+.37)*.966,(v-.18*phase)*1.53))*(.644+.105*cos(i*1.03)+.091*w);
   let slope=.78*max(lip,terrace,knee)+.396*toe+.311*bed-.701*split;
   high=max(high,q[2]*min(1.13,max(0,slope))*s(3.91,2.31,dist0))
  }
  high*=.729+.182*ridge+.122*n+.084*jr;
  let summit=high+max(0,high-34)*(.154*crag((x+.17*z)/44,z/57)+.077*(seam-.48)+.053*(w-.41));
  let needles=s(0,125,high);
  let shelves=s(86,649,river)*(24+99*n+48*w)*(.38+ridge*.75);
  let relief=far*(88+183*crag((x+77*w)/364,(z+43*n)/442)+154*v);
  let y=floor+shelves+relief+summit-32*(1-s(0,133,river))*(1-needles);
  // A few strata break up the continuous rock faces.
  y+=needles*(2.6*sin(.22*y+3*n)+(.5-noise(.032*x,.041*z))*11);
  let near=s(2950,2210,abs(z-614))*(1-s(39,175,abs(x)));
  y-=18*(1-s(18,163,river));
  // Descending eastward rock terraces cut a vista to the meandering tributary.
  let az=Math.atan2(x,1002-z),r=Math.hypot(x,z-1002);
  let notch=(1-s(.115,.57,abs(az-.794)))*s(170,461,r);
  let ramp=(1-s(.18,1.31,abs(az-1.21)))*s(85,262,r)*(1-s(1381,2187,r));
  y-=max(0,y-236-83*n-11*w-.019*r-45*ridge)*notch;
  y*=1-.63*ramp;
  let o=x-221-155*sin(z*.0043+1.7)-75*sin(z*.011+1.9),a0=abs(o+22*w-11);
  let bend=abs(1002-z-.624*x+11*w+13-117*sin(x*.0055)-54*cos(x*.0092));
  let w0=61+32*n+19*sin(x*.0083);
  let branch=min(s(32,157,a0),s(w0-28,w0+129,bend));
  let flood=s(73,201,x)*(1-s(1732,2110,x));
  let shelf=s(11,78,bend)*.13;
  y=lerp(y,-11+7*w+3*ridge+branch*(y+4)*(.92+shelf),flood);
  // Tilted bedding with shallow shoulders on the river side.
  let joint=s(58,138,abs(x))*s(13,245,y)*(1-s(1160,2730,abs(x)));
  let fold=.35*x+.82*z,band=noise((x+.62*z)*.013,(z-.29*x)*.011);
  let line=.0246*y+fold*.0093+1.49*band;
  y+=joint*(4.61*sin(line*3.6)+2.97*sin(line*6.4)+17.3*(seam-.39)+18.1*(jr-.57)+21.6*(band-.51));
  let littoral=1-s(13,74,abs(y));
  let bilge=(.37*crag(x/19,z/36)+.24*noise(x/8,z/11)+.39*noise(x/46,z/43));
  y+=littoral*littoral*((bilge-.486)*28+.711*sin(x*.51+z*.93)+2.6*sin(y*.44+3*bilge));
  return min(y,181+33*n+1300*(1-near))
 }
 function axis(n,k=0){
  let a=[];
  for(let j=-n;j<=n;j++){
   let v=j/n;
   a.push(k===0?v*(490+2600*abs(v)**3):631+v*(1450+2200*abs(v)**4))
  }
  return a
 }
 let X=axis(cheap?107:205),Z=axis(cheap?168:331,1),W=X.length,H=Z.length;
 let elev=new Float32Array(W*H),slope=new Float32Array(W*H);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++)elev[j*W+i]=height(X[i],Z[j]);
 function at(i,j){return elev[min(H-1,max(0,j))*W+min(W-1,max(0,i))]}
 // Relax single grid-sample spikes along crags without erasing ridgeline silhouettes.
 let relax=new Float32Array(elev);
 for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++) {
  let q=j*W+i,h=elev[q],mean=(elev[q+1]+elev[q-1]+elev[q+W]+elev[q-W])*.25;
  relax[q]=h+(.36+.51*s(8,38,abs(mean-h)))*(mean-h)
 }
 elev=relax;
 let step=cheap?54:80;
 for(let start=0;start<H-1;start+=step){
  let p=[],uv=[],c=[],ix=[],blend=[];
  for(let j=start;j<=min(start+step,H-1);j++)for(let i=0;i<W;i++){
   let x=X[i],z=Z[j],y=at(i,j),q=p.length/3;
   let sx=(at(i+1,j)-at(i-1,j))/(X[min(i+1,W-1)]-X[max(i-1,0)]),sz=(at(i,j+1)-at(i,j-1))/(Z[min(j+1,H-1)]-Z[max(j-1,0)]);
   let sl=s(.48,1.66,sqrt(sx*sx+sz*sz));slope[j*W+i]=sl;
   let tone=(.49+.33*noise(x/25,z/47)+.32*noise(x/91,z/92)+.23*hash(i,j))*(.57+.43*s(-3,49,y));
   let rim=1+.38*max(0,-sz)*.13;
   let bar=.81+.16*sin(y*.29+x*.016+z*.061+4*noise(x/44,z/69));
   p.push(x,y,-(origin+z));uv.push((x+z*.282)/39,(z+y*.69-x*.33)/43);
   c.push(tone*lerp(.53,.81*bar,sl),tone*lerp(.883,.899*bar,sl),tone*lerp(.716,.98*bar,sl)*rim);blend.push(1);
   if(i>0&&j>start)ix.push(q-W-1,q-W,q,q-W-1,q,q-1)
  }
  emit(1,p,uv,c,ix,blend)
 }
 // Water shares the land grid. A distance field follows the actual islands, with a narrow band of wet rock.
 const tide=.6,edge19=new Float32Array(W*H);
 for(let i=0;i<edge19.length;i++)edge19[i]=elev[i]>=tide?0:210;
 for(let run=0;run<2;run++){
  let sign=run===0?1:-1;
  for(let j=run===0?1:H-2;j>=1&&j<H-1;j+=sign){
   let dz=abs(Z[j]-Z[j-sign]);
   for(let i=run===0?1:W-2;i>=1&&i<W-1;i+=sign){
    let dx=abs(X[i]-X[i-sign]),u=j*W+i,d=sqrt(dx*dx+dz*dz);
    edge19[u]=min(edge19[u],edge19[u-sign]+dx,edge19[u-W*sign]+dz,edge19[u-sign*(W+1)]+d,edge19[u-sign*(W-1)]+d)
   }
  }
 }
 let p=[],uv=[],c=[],ix=[];
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   let x=X[i],z=Z[j],q=p.length/3,y=at(i,j);
   let depth=edge19[q],splay=noise(x*.046,z*.037);
   p.push(x,tide,-(origin+z));uv.push(x/66,z/66);
   c.push(1-s(-.96,17+12*splay,depth),1-s(2,72,depth),splay);
   if(i&&j&&min(y,at(i-1,j),at(i,j-1),at(i-1,j-1))<tide+.06)ix.push(q-W-1,q-W,q,q-W-1,q,q-1);
 }
 emit(5,p,uv,c,ix,[]);
 const kind=[0,1,0,1,3,0,1,2];
 // Anchor trees individually to the sampled land. No villages or lanterns in the refuge.
 for(let j=1;j<H-1;j++){
  let z=Z[j];if(z< -330||z>1845)continue;
  for(let i=1;i<W-1;i++){
   let x=X[i],y=at(i,j);
   if(abs(x)>781||abs(x)<58||y<6||y>440||slope[j*W+i]>.72)continue;
   let den=noise(x*.014,z*.013);
   if(den<.19||rand()>(cheap?.58:.693)*den)continue;
   let h=3.16+rand()*11.36,w=h*(.817+rand()*.66);
   let k=kind[floor(rand()*kind.length)],v=k>1&&den>.77&&rand()>.43?2:0;
   sites.push(k,v,x,y-2.54,origin+z,rand()*360,w,w,h)
  }
 }
 // Shoreline clusters keep the waterline visible in backlight.
 for(let j=2;j<H-2;j++)for(let i=2;i<W-2;i++){
  let x=X[i],z=Z[j],y=at(i,j);
  if(y<-.35||y>7||abs(x)>700||z< -340||z>1911||abs(x)<34||rand()>.278)continue;
  let h=2.16+rand()*5.2;
  sites.push(4+floor(rand()*3),rand()>.57?3:0,x,y-.55*h,z+origin,rand()*360,h*1.48,h*.84,h)
 }
}

// World scale in metres. Outbound is -Z. Floating cloud banks move independently of flight.
// Periodic 3-D cloud density, generated locally; no external texture requests.
const cloudN=96, densityData=new Uint8Array(cloudN**3);
function volumeNoise(){
 let s=2417;const sample=new Float32Array(64**3);
 for(let i=0;i<sample.length;i++)sample[i]=((s=Math.imul(s,1664525)+1013904223>>>0)>>>8)/16777216;
 function per(x,y,z,n){
  let a=x|0,b=y|0,c=z|0,u=x-a,v=y-b,w=z-c;
  u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
  let m=n-1,A=a&m,B=(a+1)&m,C=(b&m)<<6,D=((b+1)&m)<<6,E=(c&m)<<12,F=((c+1)&m)<<12;
  return mix(mix(mix(sample[A+C+E],sample[B+C+E],u),mix(sample[A+D+E],sample[B+D+E],u),v),mix(mix(sample[A+C+F],sample[B+C+F],u),mix(sample[A+D+F],sample[B+D+F],u),v),w)
 }
 let i=0;for(let z=0;z<cloudN;z++)for(let y=0;y<cloudN;y++)for(let x=0;x<cloudN;x++){
 let n=0;for(let j=4,amp=.52;j<=64;j*=2,amp*=.56)n+=amp*per(x*j/cloudN,y*j/cloudN,z*j/cloudN,j);
 densityData[i++]=255*sat((n-.25)*1.57)
 }
}
volumeNoise();
const volume=new T.Data3DTexture(densityData,cloudN,cloudN,cloudN);volume.format=T.RedFormat;volume.wrapR=volume.wrapT=volume.wrapS=T.RepeatWrapping;volume.minFilter=volume.magFilter=T.LinearFilter;volume.unpackAlignment=1;volume.needsUpdate=true;uni.mass={value:volume};
const banks=`
uniform highp sampler3D mass;
float vol(vec3 p){return textureLod(mass,p,0.).r;}
float cl(vec3 p){return vol(p)*.67+vol(p.zxy*3.11)*.23+vol(p.yzx*8.37)*.10;}
vec3 hazeLayer(vec3 d,float farT,vec3 base){
 if(d.y>.085||farT<.01)return base;
 float entry=max(0.,(cameraPosition.y-24.)/max(.028,-d.y));
 if(entry>min(farT,350.))return base;
 float count=16.+13.*fine;
 float span=min(farT-entry,min(310.,26./max(.06,-d.y)));
 float alpha=1.;vec3 sum=vec3(0.);
 vec3 deep=mix(vec3(.002,.008,.022),vec3(.023,.027,.05),dawn);
 vec3 top=mix(vec3(.088,.271,.467),vec3(.51,.4,.32),dawn);
 float S=pow(max(dot(d,sun),0.),7.);
 float jit=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
 for(int j=0;j<29;j++){
  if(float(j)>=count||alpha<.02)break;
  float u=(float(j)+jit)/count,t=entry+span*u*u,ds=span*(2.*u+.01)/count;
  vec3 p=cameraPosition+t*d;
  vec3 q=p*.012+vec3(clock*.003,.33,clock*.001);q.y*=1.45;
  float n=.86*cl(q)+.14*vol(q*17.6);
  float den=smoothstep(.0,.28,n-.6-(p.y-12.)*.019);
  if(den>.001){
    float a=1.-exp(-den*ds*.092);
    float light=clamp(.58+(n-vol(q+vec3(.036,.089,-.065)))*.94+(p.y+7.)*.034-.27*den,0.,1.);
    vec3 col=mix(deep,top,light*light)+S*light*vec3(.27,.28,.32);
    col=mix(col,horizon(d)*.46,1.-exp(-.0032*t));
    sum+=alpha*col*a;alpha*=1.-a;
  }
 }
 return mix(base*alpha+sum,base,smoothstep(.003,.085,d.y));
}`;
const sky=mesh(scene,new T.BoxGeometry(3400,3400,3400),mat(`
varying vec3 rd;void main(){rd=position;vec4 c=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=c.xyww;}`,banks+`varying vec3 rd;
void main(){
 vec3 d=normalize(rd);float h=d.y,st=max(dot(d,sun),0.);
 float up=smoothstep(-.074,.061,sun.y),m=distance(d,luna10),dist=distance(d,sun);
 float twilight=dawn*pow(st,3.);float shadow=1.-day10;
 vec3 hz=horizon(d),zen=mix(vec3(.0016,.0069,.021),mix(vec3(.047,.182,.481),vec3(.066,.147,.268),dawn),day10);
 vec3 c=mix(hz,zen,1.-exp(-max(0.,h+.012)*5.31));
 c+=pow(nv(d.xz*740./(.26+abs(h))),43.)*4.21*smoothstep(.025,.5,h)*shadow;
 vec3 sc=mix(vec3(.93,1.03,1.17),vec3(1.62,.658,.215),dawn);
 c+=sc*up*(.18*pow(st,16.)+.47*pow(st,118.)+1.62*pow(st,1250.)+7.3*(1.-smoothstep(.0155,.0167,dist)));
 float moon=(1.-smoothstep(.018,.0196,m))*(1.24+fb(d.xy*92.)*3.12)+exp(-m*16.)*.58;
 c+=vec3(.48,.75,1.)*moon*shadow*smoothstep(.0,.14,luna10.y);
 vec3 orig=cameraPosition+vec3(clock*1.32,0.,clock*.3);
 float hh=max(.039,h),base=500.-orig.y;
 float start=max(.1,base)/hh,ds=min(25.,6.8/(.32+hh))*(1.55-.55*fine);
 float alpha=1.;vec3 cloud=vec3(0.);
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
 for(int j=0;j<27;j++){
   if((fine<.5&&j>=16)||alpha<.01||h<.012)break;
   float t=start+(float(j)+jitter)*ds;
   vec3 p=(orig+t*d)*.00188;p.xz=mat2(.91,.416,-.416,.91)*p.xz;p.y+=.193*sin(p.x*2.7+p.z*1.4);p.x+=.132*cos(p.z*4.76+p.y*1.9);
   float n=cl(p),level=(float(j)+jitter)/(16.+fine*11.);
   float density=max(0.,n-.497+.052*wet10-.023*day10-abs(level-.57)*.272);
   if(density>.001){
     float a=clamp(density*.139*ds,0.,1.);
     vec3 lightDir=mix(luna10,sun,up);
     float shade=clamp(.66+(n-cl(p+lightDir*.047))*3.6-level*.47,0.,1.);
     vec3 dark=mix(vec3(.004,.011,.025),mix(vec3(.15,.253,.382),vec3(.116,.121,.201),dawn),day10);
     vec3 light=mix(vec3(.045,.089,.139),mix(vec3(1.06,1.21,1.37),vec3(1.25,.613,.354),dawn),day10);
     vec3 l=mix(dark,light,shade*shade)+sc*pow(st,8.)*shade*(.21+1.23*dawn)*up;
     cloud+=l*a*alpha;alpha*=1.-a;
   }
 }
 vec3 fin=mix(c,cloud+c*alpha,.911*smoothstep(.028,.179,h));
 fin+=storm10*vec3(.255,.368,.591)+sc*twilight*up*.088*exp(-abs(h)*7.1);
 gl_FragColor=vec4(fin+flash*vec3(.07,.115,.19),1.);
}`,{side:T.BackSide,depthWrite:false}));sky.renderOrder=-55;sky.frustumCulled=false;
const stone=mat(`varying vec3 w,n;void main(){w=(modelMatrix*vec4(position,1.)).xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
banks+`varying vec3 w,n;void main(){
 vec3 d=w-cameraPosition;float z=length(d);d/=z;
 vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
 vec2 uv=vec2(.91*w.x+.63*w.z,w.y);float a=fb(uv*vec2(.27,.071)),b=fb(uv*vec2(1.66,.46)+a*3.);
 float stone=fb(uv*vec2(5.7,3.8));float lichen=fb(w.xz*.62);a=mix(a,lichen,.31);b=mix(b,fb(vec2(w.x-w.z*.729,w.y)*vec2(1.24,.28)),.42);
 float moss=smoothstep(.46,.77,N.y+a*.74-.28);
 float dif=max(0.,dot(N,sun)+.4*(b-.5)+.22*(stone-.5));
 vec3 cliff=mix(vec3(.023,.041,.067),vec3(.115,.16,.193),smoothstep(.29,.82,a*.65+b*.35));
 cliff*=.36+.92*stone;cliff=mix(cliff,vec3(.011,.056,.04)*(.31+1.2*b),moss);
 vec3 lit=cliff*(vec3(.184,.31,.49)+vec3(.82,1.,1.1)*dif+dawn*vec3(2.3,1.18,.4)*dif);
 lit+=vec3(.08,.17,.226)*pow(max(0.,dot(reflect(d,N),sun)),22.)*b;
 float mist=1.-exp(-z*.0024);float veil=exp(-max(0.,w.y+45.+18.*a)*.044);
 mist=clamp(mist+veil*.64,0.,.98);
 vec3 fog=horizon(d)*(.13+.44*mist)*exp(-max(0.,d.y)*4.2);
 lit=mix(lit,fog,mist);lit*=.46+smoothstep(.2,.8,b)*.43;
 lit+=flash*vec3(.015,.06,.1);
 gl_FragColor=vec4(hazeLayer(d,z,lit),1.);
}`);
let sites12=[];
function height11(z){if(z>7000){z-=10200;return 269+17*cos(z*.0081)-16*sin(z*.0054)+94*smooth(210,951,z)}return 119+42*Math.sin(z*.0068-.95)+19*Math.sin(z*.0141+.28)+12*Math.cos(z*.00324)+72*Math.exp(-(((z-1340)/260)**2))+115*Math.exp(-(((z-3045)/324)**2))+78*Math.exp(-(((z-3770)/269)**2))}
function cloud11(z){if(z>7000)return .06+.18*smooth(410,658,z-10200)*(1-smooth(720,890,z-10200));let n=Math.sin(z*.00931+.2)+.48*Math.cos(z*.01613);let f=Math.min(1,Math.max(0,(n-.49)*1.48));return f*f*(3-2*f)}
// Coordinates in metres. Render the same watershed and vegetation batches in WebGL and UE.
function traverseNine(emit){
 const {min,max,pow,abs,sin,cos,floor,sqrt,PI}=Math;
 let rng=71359;const r=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
 const blend=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{let u=min(1,max(0,(x-a)/(b-a)));return u*u*(3-2*u)};
 const hash=(x,y)=>{let a=Math.imul(x,15352393)^Math.imul(y,534551);a=Math.imul(a^a>>>15,0x45d9f3b);return ((a^a>>>15)>>>0)/4294967296};
 function noise(x,y){let i=floor(x),j=floor(y),u=ss(0,1,x-i),v=ss(0,1,y-j);return blend(blend(hash(i,j),hash(i+1,j),u),blend(hash(i,j+1),hash(i+1,j+1),u),v)}
 function ridge(x,z){let f=0,a=.71;for(let j=0;j<4;j++){let r=2*noise(x,z)-1,n=1.069-sqrt(.047+r*r);f+=n*(.48+.52*n)*a;a*=.414;let t=x;x=1.64*x-1.21*z+3;z=1.21*t+1.64*z}return f}
 const estates=[[-156,250,54,53,64],[134,887,56,73,82],[-174,1268,79,107,45],[-138,1497,84,101,66],[-238,1558,101,133,111],[-122,1692,68,88,52],[193,1957,94,104,72],[138,2283,63,66,43],[-152,2590,107,66,51],[178,2950,77,104,26],[-221,3362,106,115,67],[149,3663,71,85,18],[-166,3955,84,76,51],[176,4275,102,112,60],[-144,4628,80,89,14],[249,4848,88,123,41]];
 const falls=[[-1,393,73,38,157],[1,657,84,57,193],[-1,1110,106,41,153],[1,1400,76,49,174],[-1,1850,82,62,189],[1,2180,108,37,142],[-1,3795,80,45,151],[1,4074,81,81,178],[-1,4460,103,57,136],[1,4780,91,68,168]];
 function bed(z){return -54-.004*z+15*(1-ss(540,690,z))+12*(1-ss(1720,1810,z))+14*(1-ss(3680,3890,z))}
 function bend(z){return 34*sin(z*.0091)+17*cos(z*.0154)+9*sin(z*.023)}
 function width(z){return 17+6*sin(z*.011)+16*ss(3550,3970,z)+6*cos(z*.005)}
 function yAt(x,z){
  let d=abs(x),creek=abs(x-bend(z))-width(z),n=noise(x/56,z/67),h=noise(x/154+3,z/169),b=bed(z);
  let snow=1-ss(1050,1300,z),sand=ss(2240,2470,z)*(1-ss(3370,3670,z)),plain=ss(3370,3670,z);
  let far=ss(220,860,d),rock=ridge((x+26*n)/185,(z+27*h)/220),edge=ss(26,190,d);
  let gorge=.52+.48*sin(z*.011+1.6*sin(z*.007)+x*.002);
  let bank=ss(-4,14,creek),wall=ss(8+20*h,41+38*n,creek+12*rock);
  let open=ss(.28,.76,.47+.39*sin(z*.0075-1.46)+.2*cos(z*.0145+x*.004))+ss(900,1140,z)*(1-ss(1420,1620,z))*.43;
  let shoulder=(45+87*h+68*rock+33*snow-51*plain)*(1-.44*gorge)*wall;
  let basin=noise(x/307+13,z/283);let spine=ss(.036,.92,.76*basin+.49*noise(x/181-6,z/298-.52));let jag=rock*(63+82*snow+29*plain)+103*h+84*spine;
  let mountain=(shoulder+jag*edge-44*edge+13*n)*(1-.31*plain);
  let ledge=24*h+7*n+ss(20,44,creek)*58+ss(52,65,creek+16*n)*61+ss(80,95,creek+29*h)*49+ss(120,180,creek)*53;
  let dune=17+24*(1-abs(sin(.039*x+.019*z+2.2*h)))+33*n+26*h+61*edge;
  let shape=blend(mountain,blend(ledge,dune,ss(.17,.67,gorge)),sand);
  let broad=ss(2,97+138*min(1,open),d);
  let relief=blend(.38,.77,1-min(1,open))+.74*ss(118,460,d);
  let land=b-8+bank*(10+shape*relief*(.18+.82*broad)+13*h+5*rock)+far*(79+109*h+146*rock+151*spine)+4*n+1.4*sin(.24*x+.19*z);
  land+=bank*ss(39,128,d)*max(0,.6-open)*ridge(x/81,z/97)*117;
  if(sand>.1)land+=sand*ss(38,102,d)*ss(.35,.63,h)*41;
  // Split cliff lips and a plunge pool cut into the same surface as the main canyon.
  for(let i=0;i<falls.length;i++){
   let [s,Z,R,W,H]=falls[i],v=z-Z;if(abs(v)>W*.5+86)continue;
   let u=x*s+.64*v;if(u<-70||u>R+116)continue;
   let w=(1-ss(W*.5+8,W*.5+84,abs(v)))*(1-ss(R+28,R+113,u))*ss(-67,-20,u);
   let lip=ss(R-12,R+3,u+2*n+3*rock+(7*sin(v*.08+Z)+11*(n-.5))*ss(.46,.81,abs(v)/W));
   let bowl=b-8+lip*(H+6+2.1*rock)+ss(W*.41,W*.57+56,abs(v)+8*n+2*sin(u*.41))*(62*h+60*rock)+ss(R+11,R+64,u)*37*h;
   bowl+=lip*ss(.48,.89,abs(v)/W)*(32*rock+6*sin(v*.36)+7*sin(u*.62));
   bowl+=ss(.54,1,abs(v)/W)*12*rock;
   if(u<R-13)bowl=min(bowl,land+2*n);
   
   land=blend(land,bowl,w);
  }
  // Near vertical relief either side of the flight envelope.
  if(d>41&&d<418)for(let [X,Z,A,B,Y] of estates){
   if(abs(z-Z)>1.4*B||abs(x-X)>1.4*A)continue;
   let m=((x-X)/A)**2+((z-Z)/B)**2;
   let terrace=Y+6*n+4*rock+ss(.41,.53,m)*(-11)+ss(.19,.24,m)*(-5);
   land=blend(land,terrace,1-ss(.84,1.74,m))
  }
  let spillway=ss(-4,14,creek)*(44+114*ss(0,16,creek));
  land=min(land,b-7+4*n+spillway+ss(0,49,creek)*590);
  let sky=height11(z)-35-12*n+ss(16,93+31*h,d)*(581+108*basin);return min(land,sky)-13*exp(-abs(land-sky)/38)
 }
 const stops=[-800,-260,0,280,560,850,1080,1400,1700,2000,2260,2560,2860,3130,3420,3680,3970,4260,4550,4860,5240,5600,6360];
 let p=[],uv=[],co=[],ii=[];
 let fade9=[];function flush(m){if(p.length)emit(m,p,uv,co,ii,fade9);p=[];uv=[];co=[];ii=[];fade9=[]}
 function vertex(x,y,z,u,v,c,g=1){p.push(x,y,-z);uv.push(u,v);co.push(c[0]*g,c[1]*g,c[2]*g)}
 for(let block=0;block<stops.length-1;block++){
 let start=stops[block],end=stops[block+1],zone=start<1080?0:start<2260?1:start<3420?2:3;
 let N=light12?172:346,M=Math.ceil((end-start)/(start<0||start>5200?5.6:light12?3.88:1.96));
 for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
  let k=i/N*2-1,x=k*(149+305*k*k+847*k**6),z=blend(start,end,j/M),y=yAt(x,z);
  let dx=(yAt(x+1,z)-yAt(x-1,z))*.5,dz=(yAt(x,z+1)-yAt(x,z-1))*.5,slope=sqrt(dx*dx+dz*dz);
  let lit=max(.24,.82+(.35*dx-.28*dz)/sqrt(1+slope*slope)),h=noise(x/13,z/18),far=ss(246,810,abs(x));
  let ice=ss(.81,2.84,slope*.64+.76*h+.11*sin(y*.7)),stone=ss(.88,3.89,slope+.34*h);
  let tones=[[1.21-1.12*ice,1.43-1.29*ice,1.64-1.4*ice],[1.42,.86,.49],[1.69,.92,.51],[.56,1.53,.47]];
  let t=zone?ss(0,138+91*noise(x*.012,z*.015)+31*noise(x*.14,z*.16),z-[0,1080,2260,3420][zone]):1;
  fade9.push(t);
  let c=tones[zone].map((a,q)=>blend(tones[max(0,zone-1)][q],a,t));
  c=c.map((a,d)=>blend(blend(a,[.41,.45,.54][d]*(.61+.73*h),stone*(zone===0?.13:zone===2?.47:.88)),[.31,.36,.42][d]*(.45+1.1*h),far*.77));
  vertex(x,y,z,(x+.41*y)/38,(z+.61*y)/38,c,lit*(.79+.35*h));
  if(i*j){let q=j*(N+1)+i;ii.push(q-N-2,q-N-1,q,q-N-2,q,q-1)}
 }
 flush(zone);
 for(let j=0;j<=M;j++){
 let z=blend(start,end,j/M),f=bend(z),a=width(z);
 for(let i=0;i<=38;i++){
 let x=f+(i-19)*10.5,q=p.length/3,foam=.45*ss(.82,1,abs(x-f)/a)*(1-ss(1,1.24,abs(x-f)/a))*.41;
 let d=.65+.15*noise(x*.73,z*.17)+.21*noise(x*.092,z*.024);
 vertex(x,bed(z)+.13*noise(x*.31,z*.54),z,x*.064,z*.061,[.034+foam,.21+foam,.29+foam],d);
 if(j*i)ii.push(q-40,q-39,q,q-40,q,q-1)
 }}flush(5)
 }
 // Ballistic sheets broken into separate curtains, with expanding fans at impact.
 for(let [s,Z,R,W,H] of falls){
 const sections=W>52?5:3;
 for(let h=0;h<sections;h++){
 let lo=(h/sections-.5)*W,spread=W/sections*(.86+.26*r()),speed=14+10*r();
 for(let j=0;j<=48;j++)for(let i=0;i<=9;i++){
 let u=i/9,v=max(0,(j-5)/43),q=p.length/3;
 let t=lo+u*spread+1.2*sin(u*5+v*9)*v;
 let z=Z+t,x=s*(R-.64*t-3.5+.78*sin(.53*t+Z)-speed*v-6*v*v+max(0,5-j)*4.8+sin(i*17.1+j*.86)*(.17+v*.91));
 let y=bed(z)+H*(1-v*v)+.98+.67*cos(.41*t)-v*5.6+max(0,5-j)*.24;
 let glint=.48+.4*noise(i+23*h,j*.21)+.216*cos(i*19.78+h)+.19*v;
 vertex(x,y,z,i*.067,(y-bed(z))*.028+h*.37,[.65,.9,1],glint);
 if(i*j)ii.push(q-11,q-10,q,q-11,q,q-1)
 }}
 flush(14);
 for(let i=0;i<180;i++){
 let t=(r()-.5)*W*1.23,z=Z+t,x=s*(R-.64*t-23-26*r()),w=1+5.6*r(),a=r()*PI*2;
 for(let j=0;j<=9;j++){
 let q=p.length/3,b=a+j*2*PI/9;
 vertex(x+cos(b)*w,bed(z)-.4,z+sin(b)*w,.1*j,0,[.21,.55,.64]);
 vertex(x+cos(b)*w*.37,bed(z)+w*.54,z+sin(b)*w*.38,.1*j,1,[.87,1,1]);
 if(j)ii.push(q-2,q-1,q+1,q-2,q+1,q)
 }}
 flush(15)
 }
// Hand-authored landmarks. All dimensions in metres. z advances along Han Li's line of flight.
{
const tau=2*PI,cs=Math.cos,sn=Math.sin,hyp=Math.hypot;
const red=[.66,.104,.058],ink=[.16,.24,.29],wood=[.59,.33,.17],bone=[.84,.68,.49],slate=[.55,.71,.81],stone=[.75,.74,.67],jade=[.11,.47,.44],gold=[.78,.447,.141],coal=[.062,.087,.104],light=[1,.367,.076],snow=[.79,.91,1];
let bins={},station=[],slot=0,plants=0,landmarks=0;
function batch(k){return bins[k]||(bins[k]=[[],[],[],[]])}
function commit(){
 for(let key of Object.keys(bins)){let [p,u,c,f]=bins[key];if(p.length)emit(+key,p,u,c,f,[])}
 bins={}
}
function vert(b,a,c,s,t,l=1){b[0].push(a[0],a[1],-a[2]);b[1].push(s,t);b[2].push(c[0]*l,c[1]*l,c[2]*l)}
function panel(k,c,a,b,d,e,w=1,h=1,L=1){
 let g=batch(k),i=g[0].length/3;
 vert(g,a,c,0,0,L*.74);vert(g,b,c,w,0,L*.74);vert(g,d,c,w,h,L);vert(g,e,c,0,h,L);
 g[3].push(i,i+1,i+2,i,i+2,i+3)
}
function box(k,c,x,y,z,w,h,d){
 let a=x-w/2,b=x+w/2,l=y-h/2,u=y+h/2,f=z-d/2,g=z+d/2;
 let A=[a,l,f],B=[b,l,f],C=[b,l,g],D=[a,l,g],E=[a,u,f],F=[b,u,f],G=[b,u,g],H=[a,u,g];
 let m=k===7?5:3.3;
 panel(k,c,A,B,F,E,w/m,h/m);panel(k,c,C,D,H,G,w/m,h/m,.93);
 panel(k,c,B,C,G,F,d/m,h/m,.86);panel(k,c,D,A,E,H,d/m,h/m,.8);
 panel(k,c,E,F,G,H,w/m,d/m,1.14);panel(k,c,D,C,B,A,w/m,d/m,.64)
}
function beam(k,c,A,B,r,R=r,n=7){
 let x=B[0]-A[0],y=B[1]-A[1],z=B[2]-A[2],l=hyp(x,y,z)||1;x/=l;y/=l;z/=l;
 let h=hyp(x,z),a=h<.0001?1:z/h,b=h<.0001?0:-x/h,X=y*b,Y=z*a-x*b,Z=-y*a,g=batch(k);
 for(let i=0;i<=n;i++){
 let u=i*tau/n,co=cs(u),s=sn(u),v=[a*co+X*s,Y*s,b*co+Z*s],j=g[0].length/3;
 vert(g,A.map((e,d)=>e+r*v[d]),c,i/n,0,.77);vert(g,B.map((e,d)=>e+R*v[d]),c,i/n,l/3.5,1);
 if(i)g[3].push(j-2,j,j+1,j-2,j+1,j-1)
 }}
function pole(k,c,x,y,z,h,r,R=r,n=10){beam(k,c,[x,y,z],[x,y+h,z],r,R,n)}
function bell(x,y,z,s){
 pole(6,coal,x,y-.32*s,z,.38*s,.026*s);pole(11,gold,x,y-.42*s,z,.1*s,.2*s,.09*s);
 pole(10,light,x,y-.89*s,z,.48*s,.165*s,.197*s,10);
 pole(6,red,x,y-.98*s,z,.1*s,.122*s,.204*s);pole(6,red,x,y-1.35*s,z,.38*s,.046*s,.027*s,5)
}
function plinth(x,y,z,w,d,c=stone){
 let h=max(8,y-yAt(x,z)+22);
 box(7,c,x,y-h*.5,z,w,h,d);box(7,bone,x,y-.23,z,w+.54,.45,d+.54);
}
function roof(x,y,z,w,d,rise,style,rich){
 let cols=rich?32:12,rows=rich?9:5,m=style===0?slate:style===1?[.18,.32,.42]:[.13,.48,.41];
 for(let face=0;face<4;face++){
 let sign=face<2?1:-1,A=face%2===0?w:d,B=face%2===0?d:w;
 function pt(u,v,dy=0){
 let inset=1-.81*v,f=inset*A*u,g=inset*B;
 let Y=y+rise*(.13*v+.87*v*v)+min(A,B)*.186*abs(u)**3*(1-v)**2+dy;
 return face%2===0?[x+f*sign,Y,z-g*sign]:[x+g*sign,Y,z+f*sign]
 }
 let g=batch(8);
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
 let a=i*2/cols-1,b=j/rows,q=g[0].length/3;
 vert(g,pt(a,b),m,i*2*A/(cols*3.7),b*B/3.4,.82+.13*(i%2)+.18*b);
 if(j*i)g[3].push(q-cols-2,q-cols-1,q,q-cols-2,q,q-1);
 }
 let strips=rich?18:6;
 for(let j=0;j<strips;j++){
 let a=j*2/strips-1,b=(j+1)*2/strips-1;
 panel(6,red,pt(a,0,-.29),pt(b,0,-.29),pt(b,0),pt(a,0),.46,.26);
 beam(11,gold,pt(a,0,-.07),pt(b,0,-.07),.048,.048,4);
 if(rich&&j%2===0)for(let s=0;s<4;s++)beam(8,slate,pt(a,s/4,.054),pt(a,(s+1)/4,.054),.071,.067,4)
 }
 for(let j=0;j<6;j++)beam(11,gold,pt(1,j/6,.095),pt(1,(j+1)/6,.095),.145,.103,6);
 let e=pt(1,0);beam(11,gold,e,pt(1.063,0,.57),.165,.025);
 if(rich)bell(e[0],e[1]-.24,e[2],min(1.65,A*.21))
 }
 box(8,m,x,y+rise-.02,z,w*.39,.23,d*.39)
}
function hall(x,z,n,w,style=1,base=0,rich=true){
 let y=(yAt(x,z)+.67)+base,level=y;station.push([x,z,w+1.8]);landmarks++;
 plinth(x,y,z,w*1.65,w*1.65);
 for(let s=0;s<n;s++){
 let a=w*(1-.37*s/n),h=(s===0?1.03:.87)*max(3.36,a*.73),b=a*.595;
 box(6,style===0?red:wood,x,level+h*.42,z,b*2,h*.87,b*2);
 for(let k of [-1,1]){
 for(let q of [-1,1]){
 let X=x+k*b,Z=z+q*b;
 pole(6,red,X,level,Z,h,.069*b,.057*b);
 for(let j=0;j<3;j++)box(6,j===1?jade:red,X,level+h*.66+j*.21,Z,.56+.36*j,.23,.56+.36*j)
 }
 for(let side=0;side<2;side++){
 let count=rich?7:3;
 for(let j=0;j<count;j++){
 let t=(j+.5)/count*1.76-.88,px=x+(side?k*1.009:t)*b,pz=z+(side?t:k*1.009)*b;
 let lighting=.24+.68*(.5+.5*sn(x*16.31+z*7.33+j*28.1+s*3.8+side*75.4+k*11))**.42;
 box(10,light.map(d=>d*lighting),px,level+h*.415,pz,side?.049:1.26*b/count,h*.39,side?1.26*b/count:.049);
 if(rich)box(6,coal,px,level+h*.42,pz,side?.083:1.31*b/count,.079,side?1.31*b/count:.083)
 }
 }
 }
 box(6,red,x,level+.13,z,a*1.62,.29,a*1.62);box(6,jade,x,level+h*.718,z,a*1.58,.31,a*1.58);
 roof(x,level+h*.813,z,a,a,a*.47,style,rich&&s<4);
 level+=h*.82+a*.37
 }
 pole(11,gold,x,level,z,2.7,.21,.006,12);
 for(let j=0;j<4;j++)pole(11,gold,x,level+.6+j*.38,z,.19,.54-j*.1,.21)
}
function gate(z,w,Y){
 landmarks++;
 for(let s of [-1,1]){
 let x=w*s;
 plinth(x,-6,z,5.3,6.1);
 for(let d of [-1,1]){
 pole(7,stone,x,-6,z+d*1.65,3,1.17,.87);
 pole(6,red,x,-3,z+d*1.65,Y+6,.78,.64,16);
 for(let j=0;j<6;j++)pole(11,gold,x,Y-.3+j*.68,z+d*1.65,.17,.88,.87,16)
 }
 for(let i=0;i<4;i++)box(6,i%2?ink:red,x,Y+1+i*.76,z,4+i*2.23,.8,5+i*.77);
 roof(x,Y+4,z,6.7,5.4,4.1,1,true);
 for(let dz of [-1,1])bell(x-s*1.43,Y+.9,z+dz*1.91,2.35)
 }
 for(let i=0;i<3;i++)box(6,i===1?jade:red,0,Y+i*.87+.35,z,2*w+6,.74,2.9);
 roof(0,Y+3,z,w+.7,4.3,5,0,true);
 for(let i=-5;i<=5;i++)bell(i*2.48,Y,z-1.12,1.33)
}
function keep(x,z,tall,style){
 let y=yAt(x,z)+.75,w=4.7+tall*.11;
 let brick=style?[.94,.57,.245]:stone;
 station.push([x,z,w+2]);landmarks++;
 plinth(x,y,z,w*2,w*2,brick);
 for(let i=0;i<3;i++){
 let a=w*(1-.146*i),b=y+tall*i/3;
 box(7,brick,x,b+tall/6,z,a*2,tall/3,a*2);box(7,bone,x,b+tall/3,z,2*a+.52,.69,2*a+.52);
 for(let s of [-1,1]){
 for(let e of [-1,1])box(11,gold,x,b+tall/3+e*.32,z+s*a,a*2+.57,.13,.67);
 for(let j=-1;j<=1;j++){
 for(let side of [-1,1]){
 box(7,bone,x+j*a*.58+.33*side,b+tall*.17,z+s*a,.14,2.44,.19);
 box(7,bone,x+s*a,b+tall*.17,z+j*a*.58+.33*side,.19,2.44,.14)}
 box(7,bone,x+j*a*.58,b+tall*.17+1.23,z+s*a,.98,.33,.3);
 box(10,light.map(u=>u*(.64+.29*sn(i*8+j*3+x))),x+j*a*.58,b+tall*.17,z+s*a,.41,2.16,.125);
 box(10,light.map(u=>u*(.61+.28*sn(j*6+x))),x+s*a,b+tall*.17,z+j*a*.58,.125,2.16,.41)
 }
 for(let q of [-1,1])pole(7,brick,x+s*a,b,z+q*a,tall/3+.61,.92,.7,8)
 }}
 let h=y+tall,a=w*.73;
 for(let j=-3;j<=3;j++)for(let s of [-1,1]){
 box(7,brick,x+j*a*.309,h+.81,z+s*a,.92,1.58,.79);
 box(7,brick,x+s*a,h+.81,z+j*a*.309,.79,1.58,.92)
 }
 if(style){
 pole(7,brick,x,h,z,2.9,a*.76,a*.74,16);
 for(let j=0;j<14;j++)pole(11,j%3?jade:gold,x,h+2.9+.28*j,z,.28,a*.75*cs(j*PI/28),a*.75*cs((j+1)*PI/28),24);
 pole(11,gold,x,h+6.72,z,2,.18,.01)
 }else roof(x,h+1.4,z,a+2,a+2,3.94,1,true)
}
function tent(x,z,s){
 let y=yAt(x,z)-.25;station.push([x,z,s+.8]);landmarks++;
 pole(7,wood,x,y-4,z,4,s*1.02,s);
 pole(9,bone,x,y,z,s*.79,s,s*.96,28);pole(9,[.88,.76,.54],x,y+s*.79,z,s*.55,s*.99,.22*s,32);
 for(let j=0;j<4;j++)pole(9,j%2?jade:red,x,y+.15+s*j*.225,z,.13,s*1.012-j*.012*s,s*1.012-j*.012*s,32);
 pole(6,wood,x,y+s*1.3,z,.51,.247*s,.21*s,16);
 pole(9,coal,x,y+s*1.3+.5,z,.235,.214*s,.004,16);
 for(let k=0;k<10;k++){
 let a=tau*(k+.5)/10,b=a+tau/10;
 let xx=x+s*.94*cs(a),zz=z+s*.94*sn(a);
 beam(6,wood,[xx,y+s*.7,zz],[x+s*1.4*cs(a),y-.68,z+s*1.4*sn(a)],.045,.035,4);
 beam(9,red,[xx,y+s*.68,zz],[x+s*.94*cs(b),y+s*.68,z+s*.94*sn(b)],.082,.082,5)
 }
 for(let k of [-1,1])box(11,gold,x+k*.209*s,y+.329*s,z-1.015*s,.13,.68*s,.15);
 box(6,red,x,y+s*.328,z-s*.96,s*.45,s*.68,.36);box(10,light,x,y+s*.322,z-s*1.01,s*.27,s*.55,.26);
 for(let j=0;j<20;j++){let t=j*tau/20;beam(6,wood,[x+cs(t)*s,y+s*.795,z+sn(t)*s],[x+cs(t)*s*.224,y+s*1.36,z+sn(t)*s*.224],.045,.03,4)}
}
function flags(x,z,h,c){
 let y=yAt(x,z)-.65;
 pole(6,wood,x,y,z,h,.17,.085);pole(11,gold,x,y+h,z,1.31,.16,.005);
 for(let i=0;i<22;i++){
 let end=j=>[x+.91*sn(.4*j+z)+j*.051*cs(z),y+h-.088*j+.27*sn(j*.34+z),z+.32*j];
 let a=end(i),b=end(i+1);
 panel(9,i%12===0?gold:c,[a[0],a[1]-2.46,a[2]],[b[0],b[1]-2.46,b[2]],b,a,.15,.6)
 }}

function bridge(z,Y,snowy){
 let span=45;
 for(let s of [-1,1]){
 let x=span*s;plinth(x,Y+3,z,6,8);
 for(let d of [-1,1])pole(6,red,x,Y,z+d*2.4,10,.61,.49);
 roof(x,Y+9.4,z,5,5,3.3,snowy?0:1,true)
 }
 let arc=x=>Y+3.31*(x/span)**2;
 for(let j=0;j<112;j++){
 let x=span*(2*j/112-1),y=arc(x);
 box(6,wood,x,y,z,.835,.25,4.66);
 if(j%4===0)for(let d of [-1,1]){
 let k=z+d*2.19,X=x+span/14;
 pole(6,red,x,y,k,1.83,.114,.093,5);
 for(let b of [1.47,-.44,4.4])beam(6,wood,[x,y+b,k],[X,arc(X)+b,k],.113,.113,5);
 beam(6,wood,[x,y,k],[x,y+4.45,k],.054,.052,4);
 if(j%12===0)bell(x,y,k,1.25)
 }}
}
function pine(x,y,z,h,frost){
 let a=r()*tau,dx=.09*h*cs(a),dz=.08*h*sn(a),rich=abs(x)<50;
 beam(6,wood,[x,y,z],[x+dx,y+h,z+dz],h*.026,.052,rich?7:4);
 let n=rich?39:15;
 for(let j=0;j<n;j++){
 let t=(j+r()*.65)/n,b=a+j*2.39996,D=cs(b),E=sn(b),l=h*(.22+.076*r())*(1-.81*t),ox=x+dx*t,oz=z+dz*t,H=y+h*(.17+.83*t);
 let X=ox+D*l,Z=oz+E*l,Y=H+l*(.11+.36*t-.33*r());
 if(rich&&j<23)beam(6,wood,[ox,H,oz],[X,Y,Z],h*.007,.012,3);
 let g=batch(12),base=g[0].length/3;
 let w=l*(rich?.49:.73),tint=frost?[.072,.23,.212]:[.074,.246,.114];
 let level=(.43+.6*t)*(.76+r()*.38);
 vert(g,[ox,H+.036*h,oz],tint,0,0,level);
 let seg=rich?9:4;
 for(let i=0;i<=seg;i++){
 let q=i/seg,v=2*q-1,s=w*v,L=l*(1-.47*v*v)*(.73+r()*.32);
 let pos=[ox+L*D-E*s,Y+.123*l*(r()-1.3)-.17*abs(s),oz+E*L+s*D];
 vert(g,pos,tint,q,1,level);
 if(i)g[3].push(base,base+i,base+i+1)
 }
 if(rich&&j<30)for(let s=0;s<6;s++){
 let q=g[0].length/3,b=s/6,rad=.241*l,xx=ox+D*l*(.27+.71*b),zz=oz+E*l*(.27+.71*b),yy=Y+l*(.17-.15*b);
 vert(g,[xx-E*rad,yy,zz+D*rad],tint,0,0,.56);
 vert(g,[xx+D*rad,yy+.18*rad,zz+E*rad],tint,1,1,.97);
 vert(g,[xx+E*rad,yy-.28*rad,zz-D*rad],tint,1,0,.63);g[3].push(q,q+1,q+2)
 }
 if(frost){
 let f=batch(13);let idx=f[0].length/3;
 vert(f,[ox,H+.041*h,oz],snow,0,0,.75);
 for(let i=0;i<=4;i++){
 let v=i*.5-1,L=l*(.71-.37*v*v)*(.78+.23*r()),s=v*w*.79;
 vert(f,[ox+D*L-E*s,Y+.036*h-.08*abs(s),oz+E*L+D*s],snow,i*.25,1,.67+.3*r());
 if(i)f[3].push(idx,idx+i,idx+i+1)
 }}
 }
}
function poplar(x,y,z,h){
 let c=z<2310?[[1.71,.34,.055],[1.23,.09,.023],[1.53,.62,.14]][floor(r()*3)]:[[.34,.52,.083],[.69,.39,.045],[.147,.43,.127],[.41,.154,.061]][floor(r()*4)],a=r()*tau;
 beam(6,wood,[x,y,z],[x+.095*h,y+.86*h,z],.024*h,.077);
 for(let j=0;j<9;j++){
 let A=a+j*2.4,Y=y+(.32+.053*j)*h,l=(.11+.098*r())*h*(1-j*.065),X=x+.086*h+cs(A)*l,Z=z+sn(A)*l;
 beam(6,wood,[x+.031*h,Y-.11*h,z],[X,Y,Z],.012*h,.027,4);
 let g=batch(12),n=abs(x)<66?10:6,m=6;
 for(let u=0;u<=m;u++)for(let i=0;i<=n;i++){
 let b=(i/n+.04*u)*tau,w=l*sn(u/m*PI)*(.41+.41*r()),q=g[0].length/3;
 vert(g,[X+w*cs(b),Y+h*(.118*cs(u*PI/m)+.046*r()),Z+w*sn(b)],c,i/n,u/m,(1.23-.15*u)*(.6+.7*r()));
 if(u*i)g[3].push(q-n-2,q,q-n-1,q-n-2,q-1,q)
 }
 // irregular sprays of paired lanceolate leaves across the crown
 for(let k=0;k<(abs(x)<54?57:22);k++){
  let az=r()*tau,sy=2*r()-1,rad=l*(.64+.55*r())*sqrt(1-sy*sy);
  let px=X+cs(az)*rad,py=Y+h*(.123*sy+.03),pz=Z+sn(az)*rad;
  let q=g[0].length/3,s=l*(.061+.24*r()),u=r()*.7,v=r()*.7;
  let bright=.7+.76*r()+.46*sy;
  vert(g,[px-s*sn(az),py-.36*s,pz+s*cs(az)],c,u,v,bright*.55);
  vert(g,[px+.23*s*cs(az),py+.89*s,pz+.23*s*sn(az)],c,u+.18,v+.29,bright);
  vert(g,[px+s*sn(az),py-.14*s,pz-s*cs(az)],c,u+.28,v,bright*.78);
  vert(g,[px+.42*s*cs(az),py-.64*s,pz+.42*s*sn(az)],c,u+.14,v+.16,bright*.58);
  g[3].push(q,q+1,q+2,q,q+2,q+3)
 }
 }
}
function spire(x,z,h,w){
 let y=yAt(x,z)-w*2.1,ox=x,g=batch(7),a=r()*tau,slant=r()-.5;
 for(let j=0;j<=28;j++)for(let i=0;i<=20;i++){
 let t=j/28,b=i/20*tau,s=w*(1-.59*t)*(1+.109*sn(7*b+t)+.046*sn(19*b+.23*j)+.034*sn(61*t)+.13*sn(a+b*3))*min(1,(1-t)*7);
 let q=g[0].length/3;
 vert(g,[x+cs(b)*s+t*w*slant,y+(h+w*2.1)*t+.054*w*sn(3*b+7*j),z+sn(b)*s],z<1110?[.68,.77,.91]:z<2300||z>3480?[.48,.51,.54]:[1,.69,.46],i/4,j/6,.67+.26*sn(8*t+a));
 if(i*j)g[3].push(q-22,q,q-21,q-22,q-1,q)
 }}
// Distant courtyard houses have pitched roofs and inset windows, no interior geometry.
function home(x,z,w,style){
 let y=yAt(x,z)+.8,h=w*(.49+r()*.54),d=w*(.6+.67*r());
 let stain=[stone,wood,bone,[.97,.84,.6]][floor(r()*4)],tile=[ink,jade,slate,coal][floor(r()*4)];
 box(7,stone,x,y-4,z,w+1,8,d+1);
 box(6,stain,x,y+h*.5,z,w,h,d);
 for(let s of [-1,1]){
 let v=y+h,b=z+s*d*.61;
 if(style===2){
 box(7,bone,x,v+.25,b,w,.84,.47);
 }else{
 let a=w*.61;
 panel(8,tile,[x-a,v,b],[x+a,v,b],[x+.43*w,v+w*.32,z],[x-.43*w,v+w*.32,z],3,2);
 panel(8,tile,[x+s*a,v,z-d*.61],[x+s*a,v,z+d*.61],[x+s*.43*w,v+w*.32,z],[x+s*.43*w,v+w*.32,z],2,1);
 }
 if(r()<.91)for(let j of [-1,1])box(10,light.map(e=>e*(.36+.67*r())),x+j*w*.22,y+h*.6,z+s*d*.506,w*.19,h*.36,.1);
 }
 if(style===2)box(7,bone,x,y+h,z,w+.44,.46,d+.35);
 if(r()<.42)box(6,wood,x+w*.31,y+h,z+d*.19,.72,w,.71);
 station.push([x,z,w*.69]);landmarks++
}
function rampart(X,Z,A,B){
 for(let j=0;j<65;j++){
 let t=j*tau/65,x=X+.85*A*cos(t),z=Z+.89*B*sin(t),y=yAt(x,z),top=y+9;
 if(j%16===0){keep(x,z,19+7*r(),Z>2400?1:0);continue}
 if(j===12||j===13)continue;
 box(7,stone,x,y-1,z,11,20,13);
 for(let k=-1;k<=1;k++)box(7,bone,x+3.6*k,top+.7,z,2,1.5,11)
 }}
let villages=0,encampments=0;
for(let [i,[X,Z,A,B,Y]] of estates.entries()){
 let desert=Z>2400&&Z<3450,camp=[9,11,14].includes(i),style=Z<1100?0:desert?2:1,city=[3,4,6,10,13].includes(i);
 if(camp)encampments++;else villages++;
 if(!camp){
 if(desert)keep(X,Z,city?60:35,1);
 else hall(X,Z,city?(i===4?8:5):2+floor(r()*2),city?13.6:9.2,style,3);
 if(city){rampart(X,Z,A,B);if(!desert)hall(X+A*.49,Z+B*.32,3,10,style,2,false)}
 }
 let count=city?22:camp?7:6;
 for(let j=0;j<count*4&&count;j++){
 let a=r()*tau,m=sqrt(r())*(city?.76:.85),x=X+A*m*cos(a),z=Z+B*m*sin(a),w=6+r()*6.7;
 if(station.some(([u,v,b])=>hyp(u-x,z-v)<w+b+4)||yAt(x,z)<bed(z)+3)continue;
 if(camp)tent(x,z,w*.51);
 else home(x,z,w,style);
 if(r()<.23)flags(x-6,z-5,10+8*r(),desert?red:jade);
 count--
 }
 commit()
}
if(typeof process!=='undefined')console.log('settlements',villages,encampments,'sites',landmarks);
// Sparse cliff sanctuaries frame individual bends.
for(let [x,z,n,w] of [[-68,574,5,10],[82,998,3,9],[-73,1580,6,11],[93,2070,4,12],[87,3910,4,10],[-85,4364,5,12],[-83,4820,3,13]]){
 if(yAt(x,z)>bed(z)+1)hall(x,z,n,w,z<1110?0:1,4);
}
commit();
// Cached world-space transforms for instanced models
let localSeed=34117, rnd=()=>((localSeed=Math.imul(localSeed,1664525)+1013904223>>>0)/4294967296);
function place(k,v,x,y,z,a,sx,sy,sz){sites12.push(k,v,x,y,z,a,sx,sy,sz)}
function vacant(x,z,r){return !station.some(([u,v,b])=>abs(x-u)<b+r&&abs(z-v)<b+r)}
for(let j=0;j<1130;j++){
 let z=-130+rnd()*5400,x=(j%2?1:-1)*(36+322*rnd()**1.5),arid=z>2280&&z<3440;
 if(arid&&rnd()<.83)continue;
 let n=5+floor(11*rnd()),h=13+24*rnd(),region=z<1125?0:z<2320?1:arid?2:3;
 let type=region===0?floor(2*rnd()):rnd()<.32?floor(2*rnd()):rnd()<.44?2:3;
 for(let i=0;i<n;i++){
  let a=rnd()*tau,r=48*sqrt(rnd()),X=x+cos(a)*r,Z=z+sin(a)*r,Y=yAt(X,Z),H=h*(.43+.74*rnd()),k=type;
  if(i%3===0&&region!=0)k=rnd()<.62?2:1;
  if(abs(X)<32||Y<bed(Z)+1.6||Y>267||abs(yAt(X+1.8,Z)-Y)>3.7||abs(yAt(X,Z-1.8)-Y)>3.8||!vacant(X,Z,3))continue;
  if(falls.some(([s,Z,R,W])=>abs(Z-z)<W*.5+6&&abs(X*s+.64*(z-Z)-R)<34))continue;
  let tint=region===0?3:region===1&&k>1?(rnd()<.59?1:2):0;
  let spread=(.82+.34*rnd())*(k===3?.82:1),Ht=min(H,(abs(X)-16)*.94);
  place(k,tint,X,Y-1.67,Z,360*rnd(),Ht*spread,Ht*spread,Ht);plants++
 }
}
for(let j=0;j<1410;j++){
 let z=-90+rnd()*5170,x=(j%2?1:-1)*(31+rnd()**1.56*283),y=yAt(x,z);
 if(y<bed(z)-.1||!vacant(x,z,14)||falls.some(([s,Z,R,W])=>abs(z-Z)<W*.5+19&&abs(x*s+.64*(z-Z)-R)<40))continue;
 let region=z<1125?0:z<2320?1:z<3440?2:3;
 let dx=yAt(x+2,z)-yAt(x-2,z),dz=yAt(x,z+2)-yAt(x,z-2);
 let slope=hyp(dx,dz)*.25,kind=slope<1?6:rnd()<.56?4:5;
 let h=kind===6?3+8*rnd():min((abs(x)-19)*.51,11+32*rnd());
 if(kind===6&&rnd()<.57)continue;
 let yaw=180/PI*Math.atan2(dx,dz)+rnd()*39-21;
 place(kind,region,x,y-h*.49,z,yaw,h*.82,h*(.71+rnd()*.37),h);
}
for(let i=0;i<591;i++){
 let z=(i%3?3520:1150)+rnd()*(i%3?1500:1030),x=(i%2?1:-1)*(25+rnd()*147);
 for(let j=0;j<17;j++){
  let X=x+9*(rnd()-.5),Z=z+12*(rnd()-.5),Y=yAt(X,Z);
  if(Y<bed(Z)+1.1||!vacant(X,Z,1)||abs(yAt(X+1,Z)-Y)>.93||abs(yAt(X,Z+1)-Y)>.93)continue;
  let h=.84+2.04*rnd();place(7+j%2,z<2300?2:0,X,Y-.24,Z,rnd()*360,h*1.17,h*1.17,h*.72);
 }}
// Eight loose groups of river lanterns. Each group keeps its own drift phase.
for(let k=0;k<8;k++){
 let z0=[861,1057,1227,1503,1631,1890,2086,4484][k];
 for(let j=0;j<11;j++){
 let x=(j%2?1:-1)*(28.5+r()*29),z=z0+31*r(),y=height11(z)-22+47*r();
 if(yAt(x,z)>y-2)continue;
 let scale=.7+r()*1.51;
 let rings=[[0,.19],[.22,.35],[.58,.411],[.81,.386],[.99,.28],[1.05,.012]];
 for(let i=0;i<rings.length-1;i++){
 let [a,b]=rings[i],[e,d]=rings[i+1];
 pole(26,[1,.193+i*.058,.029],x,y+scale*a,z,(e-a)*scale,b*scale,d*scale,12)
 }
 for(let j=0;j<6;j++){
 let ang=tau*j/6;
 beam(22,red,[x+.351*scale*cs(ang),y+.18*scale,z+.351*scale*sn(ang)],[x+.4*scale*cs(ang),y+.84*scale,z+.4*scale*sn(ang)],.012,.012,3)}
 pole(22,red,x,y,z,.1*scale,.22*scale,.21*scale,12);pole(26,[1,.63,.117],x,y-.093*scale,z,.3*scale,.081*scale,.018*scale);
 }
 commit()
}

if(typeof process!=='undefined')console.log('landmarks',landmarks,'tree / pillar sites',plants)
}
}
images.rock_face_04_Diffuse.wrapS=images.rock_face_04_Diffuse.wrapT=T.RepeatWrapping;
const atlasMaps=['snow_02','forest_leaves_02','coast_sand_01','aerial_grass_rock','aerial_rocks_02','snow_02','rough_wood','rock_wall_08','grey_roof_01','snow_02','snow_02','snow_02','forest_leaves_02','snow_02','snow_02','snow_02'].map(k=>{
 let m=images[k];m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=4;return m
});
images.aerial_rocks_02.wrapS=images.aerial_rocks_02.wrapT=T.RepeatWrapping;
const front9={value:V()},current9={value:0},wave9={value:0};
const zoneMaterials=atlasMaps.map((m,j)=>mat(`attribute float zoneMix; varying float edgeFade; attribute vec3 field;varying vec3 pos,c,n; varying vec2 tex;
void main(){edgeFade=zoneMix;pos=position;n=normal;c=field;tex=uv;
 ${j===14?'float f=clock*8.5+pos.y*.4-pos.z*.7;pos.x+=.31*sin(f)+.17*cos(f*2.16);pos.z-=.19*sin(f*.91);if(pos.z< -15000.){float q20=.61*sin(tex.x*13.+floor(-pos.z*.001)*.91)+.23*sin(tex.x*31.31-.11*f);pos.x+=q20*(1.01+1.88*edgeFade);pos.z-=q20*(.69+.87*edgeFade);pos.y-=edgeFade*edgeFade*3.91;}':j===15?'pos.y+=.64*sin(clock*6.1-pos.z+2.*pos.x);':j===5?'pos.y+=.09*sin(clock*3.2-.64*pos.z+2.4*pos.x)+.05*cos(clock*4.13+1.6*pos.z);':''}
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
`uniform sampler2D ground,prevMap,cliff12,lichen15;varying float edgeFade;uniform vec3 source;uniform float radius,shock; varying vec3 pos,c,n;varying vec2 tex;
float clip20(float a){return clamp(a,0.,1.);}
void main(){
 vec3 d=pos-cameraPosition;float z=length(d);d/=z;
 vec3 N=normalize(n);if(N.y<0.)N=-N;
 vec3 rock=mix(texture2D(prevMap,tex).rgb,texture2D(ground,tex).rgb,edgeFade);
 vec3 ls=day10>.15?sun:luna10;float s=.25+.8*max(0.,dot(N,normalize(ls+vec3(.0,.24,.0))));
 vec3 lit=rock*c*s*mix(${[1.02,1.02,1.23,1.36,2.73,1,1.91,2.91,1.72,1,1,1,3,1,1,1][j].toFixed(2)},${[1.02,1.23,1.36,1.6,2.73,1,1.91,2.91,1.72,1,1,1,3,1,1,1][j].toFixed(2)},edgeFade);
 ${j<4?'lit=mix(lit,texture2D(cliff12,tex*1.13).rgb*vec3(.69,.72,.79)*s,(1.-smoothstep(.27,.88,N.y))*.81);':''}
 ${j===5?`{
 float a=fb(pos.xz*vec2(.178,.283)+vec2(.033,-.32)*clock);
 float b=fb(pos.zx*vec2(.974,.726)+vec2(.631,.341)*clock+a*.518);
 float c0=fb(pos.xz*vec2(1.216,1.772)+vec2(-.48,.713)*clock+b*.31);
 float a1=fb(pos.xz*vec2(.62,1.064)+vec2(-.29,1.74)*clock+.44*c0);
 vec3 sn=normalize(vec3(.151*(b-.5)+.067*(a-.5)+.077*(c0-.5),1.,.182*(a1-.5)-.072*(a-.5)+.065*(c0-.5)));
 vec3 rr=reflect(d,sn),hi=sun.y>0.?sun:luna10;
 float hit=pow(max(dot(rr,hi),0.),172.),fr=pow(1.-max(.001,dot(-d,sn)),3.72);
 float bank=smoothstep(.1,.642,c.r)*smoothstep(16000.,16400.,-pos.z);
 float foam=bank*smoothstep(.33,.78,c0+sn.x*1.94+sn.z*.614);
 float forest=smoothstep(.023,.58,rr.y+.134*sin(pos.z*.013)+sn.z*2.);
 vec3 base=mix(vec3(.009,.025,.042),vec3(.051,.167,.188),.51*a+.32*b);
 lit=base*(.61+.31*day10)+fr*(horizon(rr)*.52+.051)*(.16+.84*forest);
 if(-pos.z>7600.&&-pos.z<13800.){
  float valley18=pow(clamp(1.-abs(d.y),0.,1.),2.1);
  float plume18=pow(max(0.,dot(rr,hi)),13.);
  vec3 sky18=mix(vec3(.101,.352,.456),vec3(.933,.597,.47),plume18);
  lit+=(vec3(.036,.141,.173)+sky18*(.136+.56*valley18+.177*a+.14*b+.627*plume18))*(.14+.86*day10);
  float beach18=1.-smoothstep(.0,.219,abs(c.x-.77+.33*(a-.44)));
  lit*=mix(vec3(1.),vec3(.543,.761,.879),c.g);
  lit+=vec3(.146,.249,.278)*(beach18*(.18+b*.67)+c.r*c.r*.74)*(.21+.73*day10);
 }
 lit+=mix(vec3(.639,.93,1.16),mix(vec3(.88,1.07,1.19),vec3(1.99,1.17,.59),dawn),day10)*(.71*hit+.61*foam+.078*bank);
}`:''}
 ${j>=14?`float plane20=${j===14?'0.':'1.'};float t20=clock;float v20=clamp(edgeFade,0.,1.);float h20=1.-v20;float seed20=floor(-pos.z*.0007)*9.71;vec2 x20=tex;
float phase20=sqrt(max(.001,.024+v20))*6.45-t20*1.13;
float xx20=x20.x*13.9+seed20;
float lip20=nv(vec2(1.21*xx20+.34*h20,.167*seed20+v20*.87));
float seedB20=nv(vec2(xx20*.42+.73*lip20,v20*.54+.48*seed20));
float strands20=smoothstep(.111,.64,.39*lip20+.61*seedB20);
float sling20=xx20+.38*seedB20+.071*sin(phase20*3.1+xx20*.68)*v20;
float swell20=nv(vec2(sling20*.52,phase20*1.97));
float flow20=nv(vec2(sling20*1.76+.42*swell20,phase20*3.41+.46*lip20));
float shred20=nv(vec2(sling20*4.9+.79*flow20,phase20*6.38+.61*lip20));
float glint20=nv(vec2(sling20*9.7+.53*shred20,phase20*13.28+swell20));
float tail20=.18*swell20+.44*flow20+.25*shred20+.13*glint20;
float angle20=smoothstep(.22,.57,v20);
float break20=clip20(.23+v20*.58+.23*(1.-strands20));
float b20=.62*strands20+.67*tail20+(.29-.49*break20);
float l20=smoothstep(.12,.73,b20);
float spray20=smoothstep(.65,1.,v20)*(.19+.811*swell20+.43*glint20);
float edge20=1.-c.b;
float side20=(1.-smoothstep(.67,1.029,edge20+.21*(.5-flow20)));
float sum20=smoothstep(.035,.49,c.b)*side20;
float cut20=smoothstep(.22,.89,tail20+strands20*.44+(.13-.267*v20));
float density20=clip20(sum20*(.116+.57*cut20+.29*l20+.43*spray20));
float f20=texture2D(ground,vec2(.146*sling20,phase20*.38)).r;
float color20=(.081+tail20*.852+shred20*.283+f20*.29+.24*spray20)*(.25+.82*l20);
float lift20=smoothstep(.17,.93,glint20)*clip20(.62*shred20+.53*flow20)*strands20;
color20+=lift20*.585;
if(plane20>.5){
 vec2 pos20=pos.zx-vec2(0.,0.);
 float fd20=nv(pos20*.131+vec2(.26,-.61)*t20);
 float swirl20=nv(pos20*.363+.79*fd20+t20*.91);
 float sprayB20=nv(pos20*.87+.62*swirl20-t20);
 color20=.58+.612*swirl20+.413*sprayB20;
 density20=smoothstep(.02,.641,c.b)*smoothstep(.265,.681,.349*fd20+.31*swirl20+.34*sprayB20)*.89;
}

if(density20<.012)discard;lit=c*(color20+.054);
`:''}
 lit*=mix(${j===5?'vec3(.239,.342,.463)':j>=14?'vec3(.16,.258,.383)':'vec3(.096,.208,.42)'},mix(vec3(1.17,.99,.96),vec3(1.44,.72,.36),dawn),day10)+vec3(.46,.59,1.)*storm10;
 ${j===10?'lit=vec3(2.64,1.32,.36)*c*(.42+1.17*(1.-day10));':''}
 ${j<4?`{
  float rise=day10;
 vec3 ls=normalize(mix(luna10,sun,step(.01,sun.y)));
 vec3 soft=mix(vec3(.075,.137,.21),mix(vec3(.73,.861,.93),vec3(.94,.726,.582),dawn),rise);
 float shad=.29+.81*max(0.,dot(N,normalize(ls+vec3(.0,.157,.0))));
 float len=length(pos-cameraPosition);
 float distW=1.-smoothstep(320.,1250.,len);
 vec3 q=pos;
 vec3 ci=abs(N);ci=ci*ci;ci=ci*ci;ci/=max(.001,ci.x+ci.y+ci.z);
 float w=fb(q.xz*.0031+vec2(.013,-.004)*clock);
 float snow=smoothstep(40700.,41700.,-q.z);
 float sand=smoothstep(27300.,28400.,-q.z)*(1.-smoothstep(39400.,40400.,-q.z));
 float gully=smoothstep(15600.,16700.,-q.z)*(1.-smoothstep(25600.,26700.,-q.z));
 float vale=smoothstep(6800.,7400.,-q.z)*(1.-smoothstep(14200.,15000.,-q.z));
 vec3 crag=texture2D(cliff12,q.xy*vec2(.036,.051)).rgb*ci.z+
    texture2D(cliff12,q.zy*vec2(.027,.064)).rgb*ci.x+
    texture2D(cliff12,q.xz*vec2(.023,.051)).rgb*ci.y;
 vec3 b=texture2D(lichen15,q.xy*vec2(.008,.013)).rgb*ci.z+
    texture2D(lichen15,q.zy*vec2(.013,.0097)).rgb*ci.x+
    texture2D(lichen15,q.xz*vec2(.01,.013)).rgb*ci.y;
 float grain=dot(b,vec3(.21,.71,.08));
 float slope=smoothstep(.185,.784,1.-ci.y);
 vec3 cliff=(crag*(.364+1.511*grain)+b*.37);
 float dry=.7+.176*sin(q.y*.482+7.6*grain+2.*w)+.115*sin(q.y*.149+1.1*w);
 cliff*=mix(vec3(.81,.88,.97),vec3(2.43,1.442,.646)*dry,sand);
 vec3 grass=rock*c*(1.27+.56*grain);
 grass*=mix(vec3(1.),vec3(.587,.827,.704),vale*.76+gully);
 vec3 stone=mix(grass,cliff*mix(vec3(1.),c,.31),slope);
 stone=mix(stone,(.479+rock*.51)*vec3(.81,.897,1.),snow*smoothstep(.109,.706,ci.y+grain*.24));
 // Small features follow the fracture axis of the surrounding cliff.
 vec2 fracture20=vec2(-q.z*.83+q.x*.63,q.y*.179+.11*q.x-.081*q.z);
 float band20=texture2D(lichen15,fracture20*.083).r;
 float fault20=texture2D(cliff12,fracture20*vec2(.029,.026)+.11*band20).g;
 vec3 detail20=texture2D(cliff12,fracture20*vec2(.138,.298)+.079*w).rgb;
 float depth20=dot(detail20,vec3(.299,.587,.114));
 float edge20=smoothstep(.08,.71,fault20*.72+grain*.63+depth20*.33);
 float cut20=smoothstep(.08,.521,band20*.69+depth20*.68);
 float shelf20=.51+.49*sin(q.y*.44-q.z*.037+q.x*.012+6.41*band20+3.6*depth20);
 float moss20=smoothstep(.48,.841,w*.89+depth20*.341+band20*.38)*(1.-snow)*(1.-sand)*clamp(.41+N.y,0.,1.);
 vec3 grain20=mix(vec3(.83,.96,1.09),vec3(1.183,1.034,.928),cut20)*(.317+.814*edge20+.38*cut20+.161*shelf20+.362*depth20);
 grain20*=mix(vec3(1.),vec3(.63,.962,.693),moss20);
 grain20*=mix(vec3(1.),vec3(1.38,.73,.28),sand);
 stone+=grain20*vec3(.053,.071,.081)*(.19+.81*slope)*(.46+.54*(1.-smoothstep(610.,3820.,z)))*(1.-snow*.71);
 float wideShadow=.72+.31*smoothstep(.225,.68,w);
 vec3 ambientColor=mix(vec3(.029,.047,.082),vec3(.096,.141,.211),day10);
 lit=stone*(soft*shad*wideShadow+ambientColor);
 lit*=1.37;
 lit+=vec3(.995,.715,.429)*dawn*day10*pow(max(.0,dot(-d,reflect(-ls,N))),23.)*.18;
 
 }`:''}
 float gold=shock*exp(-abs(length(pos-source)-radius)*.27);
 lit+=vec3(1.4,.56,.047)*gold;
 if(pos.z< -14700.&&pos.z> -23100.){
   float edge=.541+.27*fb(pos.xy*.077+.47*pos.z);
   lit*=vec3(1.39,1.41,1.53)*edge;
   lit+=vec3(.006,.014,.021)*max(.04,dot(N,luna10)+.37)*(.4+edge);
 }
 lit+=vec3(.48,.203,.032)*ambient15.y*exp(-z*.016);
 if(pos.z<-27300.&&pos.z>-40400.)lit*=vec3(1.25,1.08,.85);float veil=1.-exp(-z*(.00129+.0014*wet10+.0011*sand10+.0021*cloud11v));
 vec3 haze=mix(vec3(.181,.318,.471),vec3(.256,.182,.178),dawn)+vec3(.19,.13,.076)*pow(max(0.,dot(d,sun)),5.);
 haze=mix(haze,horizon(d)*.45,smoothstep(.04,.58,d.y));haze=mix(vec3(.006,.021,.059),haze,day10)+storm10*vec3(.27,.4,.73);
 if(pos.z< -7200.&&pos.z> -14500.){
   float daw=day10,towards=max(0.,dot(sun,d));
   float v1=fb(pos.xz*.0077+clock*.005),v2=fb(pos.xz*.023+clock*.009);
   float sheen=pow(towards,12.)*daw;
   float low=1.-smoothstep(22.,185.,pos.y-87.*v1+57.*v2);
   float fog=1.-exp(-max(0.,z-95.)*(.00068+.00032*(1.-daw)+.00057*low));
   float curl=exp(-abs(pos.y-147.*v2-29.+32.*v1)*.021)*smoothstep(44.,314.,z);
   vec3 air=mix(vec3(.018,.041,.082),vec3(.217,.329,.424),daw)+vec3(.66,.312,.109)*sheen;
   vec3 loom=vec3(.017,.032,.073)*(.36+.73*daw)+lit*vec3(.69,.883,1.15)*(.57+.36*daw);
   float sunlit=max(0.,dot(N,sun));
   loom+=sunlit*(.21+.79*daw)*vec3(.169,.142,.087)*(v1+v2*.5);
   loom=mix(loom,air,fog*${j===5?'.61':'1.'});
   loom+=vec3(.32,.329,.31)*(.018+.332*daw)*(curl+.19*low)*(.38+.62*v2);
   vec3 horizonColor=mix(vec3(.014,.031,.082),vec3(.513,.555,.618),daw)+vec3(.83,.279,.036)*sheen;
   gl_FragColor=vec4(mix(loom,horizonColor,smoothstep(1510.,3580.,z)*.883),1.);
 }else{
   vec3 c0=mix(mix(lit,haze,veil),horizon(d)*.85,smoothstep(731.,2240.,z));
   float slope=smoothstep(.016,.38,d.y);
   float valeShadow22=step(-7010.,pos.z);
   float night22=(1.-day10)*(.42+.36*valeShadow22);
   c0*=1.-.358*slope*(1.-day10);
   float transmission22=1.-exp(-z*.0051);
   float angle22=pow(abs(dot(N,normalize(vec3(.611,.77,-.388)))),1.367);
   c0+=night22*(vec3(.004,.009,.015)*(.23+.77*angle22)+.72*transmission22*vec3(.014,.037,.056));
   float lower22=exp(-abs(pos.y-57.-18.*sin(.011*pos.x+.021*pos.z))*.012);
   c0+=vec3(.009,.019,.027)*lower22*night22*(.291+.719*transmission22);
   gl_FragColor=vec4(c0,${j>=14?'density20':'1.'});
 }
}`,{transparent:j>=14,depthWrite:j<14,uniforms:{...uni,ground:{value:m},cliff12:{value:images.rock_face_04_Diffuse},lichen15:{value:images.aerial_rocks_02},prevMap:{value:atlasMaps[j>0&&j<4?j-1:j]},source:front9,radius:current9,shock:wave9}}));
const lanterns10=[],blocksLand15=[];
const splash20=[];
function water20(g,k){
 let pos=g.getAttribute('position'),cnt=pos.count,ys=new Float32Array(cnt);
 const mid=g.boundingBox.getCenter(new T.Vector3()),size=g.boundingBox.getSize(new T.Vector3());
 let foot=V(),num=0;
 for(let j=0;j<cnt;j++){
   let y=pos.getY(j);
   ys[j]=Math.min(1,Math.max(0,(g.boundingBox.max.y-y)/Math.max(1,size.y)));
   if(ys[j]>.912){foot.add(V(pos.getX(j),y,pos.getZ(j)));num++}
 }
 g.setAttribute('zoneMix',new T.Float32BufferAttribute(ys,1));
 if(k!=14||!num)return;
 foot.multiplyScalar(1/num);foot.y=Math.max(g.boundingBox.min.y+6.28,foot.y);
 let r=max(11.3,min(34.5,size.z/2));
 const o=mesh(scene,new T.PlaneGeometry(3.31*r,3.31*r),mat(
  'varying vec3 P20; void main(){vec4 w=modelMatrix*vec4(position,1.);P20=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  `varying vec3 P20;uniform vec3 source20,rad20;
  void main(){
   vec3 pc20=(P20-source20)/rad20;
   vec3 ray20=normalize((cameraPosition-P20)/rad20);
   vec3 line20=pc20-ray20*dot(pc20,ray20);
   float d20=dot(line20,line20);
   if(d20>1.)discard;
   float dep20=sqrt(max(.0,1.-d20)),step20=2.*dep20/${light12?'5.':'10.'};
   float fog20=0.,scatter20=0.;
   for(int j20=0;j20<${light12?5:10};j20++){
    vec3 p20=line20+ray20*(dep20-(float(j20)+.47)*step20);
    vec3 z20=p20*vec3(2.93,2.29,3.74)+vec3(.25,-.54,0.)*clock;
    float a20=nv(z20.xy+.43*z20.z+1.157);
    float b20=nv(z20.zy*2.17+.648*a20+z20.x*.763-.16*clock);
    float c20=nv(z20.xy*4.6+1.34*b20+z20.z*1.08+.197*clock);
    float den20=clamp(1.05-1.51*dot(p20,p20)+1.33*(.57*a20+.31*b20+.13*c20-.53),0.,1.);
    den20=den20*den20*(.17+.96*a20+.44*b20)*smoothstep(-.69,-.21,p20.y);
    float inc20=(1.-fog20)*(1.-exp(-den20*step20*2.36));
    scatter20+=inc20*(.82+.23*p20.y+.18*c20);
    fog20+=inc20;
   }
   vec3 light20=mix(vec3(.034,.091,.147),vec3(.577,.749,.863),day10)+vec3(.26,.34,.4)*storm10;
   float fade20=1.-smoothstep(369.,724.,length(source20-cameraPosition));
   gl_FragColor=vec4(light20*scatter20/max(fog20,.02),fog20*.78*fade20);
  }`,{uniforms:{...uni,source20:{value:foot.clone()},rad20:{value:V(1.09*r,.642*r,1.37*r)}},transparent:true,depthWrite:false}));
 o.position.copy(foot);o.renderOrder=2;splash20.push(o)
}
function addVale14(k,p,uv,col,ix,fade){
 let floating=k>=16;if(floating)k-=16;
 let g=geo(p,uv,ix);g.setAttribute("zoneMix",new T.Float32BufferAttribute(k<4?fade:new Float32Array(p.length/3).fill(1),1));g.setAttribute('field',new T.Float32BufferAttribute(col,3));let item=mesh(scene,g,zoneMaterials[k]);if(floating)lanterns10.push(item);
 g.computeBoundingBox();if(k>=14)water20(g,k);blocksLand15.push([item,-g.boundingBox.max.z,-g.boundingBox.min.z,floating]);
}
for(let pass22 of [traverseNine,makeVale14,makeRoad15])district22(pass22,addVale14,sites12,light12);
// Separate compact instances for WebGL. The desktop and touch paths generate the same grove seeds.
const grove12=[];
{
 let bytes=Uint8Array.from(atob('EQAAAAAAAAAAAAAA9AAAAFEDAAAiAAAAd2lsZF9waW5lX3RyZWVfMDFfYmFya19kaWZmXzFrLmpwZwAAAACXE1A7eX+hPoMo6zmbeQM9zpJyv8/Ooj4AAAAAzcxMP4niYTtR3KM+hoI+uyqu+j2emxY//59MvwAAAADOzMw+Le9IPctSoT6/WRg8Q3qlPImmCb8GyFe/cYoWP5qZGT9T4LE8opWkPiY+gTuYy8y8BEV0P8asmD6Z1nE+0MxMPvdgPDsaa6Q+37PSOV1Fi70vZHM/JtaaPgAAAADQzEw+Aw9IPWfAoT6B2Uc8DKLnve/HOjwyV34/cYoWPwAAAD9lr6Y97xaePiEiLzxTCbU84CgJv94UWL8AAIA/mpkZP6M/bju2Kb4+ri8COpQlqL4iRG+/uK0LPgAAAADNzEw/iiR1OwTfwD77R7O5uAmVvkdmcT/FXiW+AAAAANDMTD5Hoho6YVTCPr6HGj3Ppkc/ZigcP0qqDz7pEOQ+zszMPuO3uLqMqcI+HhoZPSr1mb6+1nM/+9VFvekQ5D7QzEw+tLO4usnlwD6adRk9BOyivnuxcr+uLpC66RDkPs3MTD+JrtO7AJDAPtz2hT3BhX+/IhAcPdBiQ70leUc/AAAAP8yA/DvHz8w+6pyfus9+UT9UFBO/FbB6PAAAAACamRk/HjeUO9/izj729DW6g02zvrXUaT/+elQ+AAAAANDMTD6CEHA7UmHLPi4Nlzyge0A//pEKP5u2wD6TeV8+zszMPg0C2LudaMU+TPs1PQRUer9kyP48R/pTvgarCz8AAAA/aSzJu9dawz4UKV09VIE1PxzZ/z7axf4+aIYnP87MzD7GpDm8DnK4PnhanT0JlH2/0yKfvV+j570AAIA/AAAAP7R8xDsVzs8+yysnuzHplT2m/XK/a7icvgAAAADNzEw/UmCzO5Jr0j6Eyyi7r1v1vYkBcT8yY6G+AAAAANDMTD7GDGq8WTnPPvAS9rrXabO8BaYPvxrTUz+pIbc+mpkZP+INB70HMsw+0ez8u6+52jyNdBO9Jb5/vx/XNj8AAAA/E/JwvEu20D7LYoW7Mb9svgn0az+YfJ++qSG3PtDMTD754Ua9E83JPlTwvLuSgje+R+W2vdvQer8AAIA/AAAAP84mzzvtXdk+dDgXuhhBvj1y5Ww/tye8PgAAAADQzEw+I2CbO79Y1z7h/Fe7KpwAv9/QD79YQyi/AAAAAJqZGT/8jvk87Z3bPlRq5rz1g0o/w4zkPNVvHD/Jk9s+AAAAP88n5Tw0Itw+TU/2vH0tIb/DMBk/NrL9vsmT2z7OzMw+zWBZPXbu2j7bJmm9etDCPqO4bD8SWlM8/VdbP9DMTD4Bv787HlvePj6WVbt1ggC+F8MSv4NHT78AAAAAmpkZPzw14TuGVuA+OHywuUxKiD6pimk/d2GfPgAAAADQzEw+YxLYPARn3D6C5hm75MOiPlbxAz+tuUu/evZYPs7MzD6Njss8et/aPlqbGjj1K8e+HlBfv0Colz569lg+zcxMP51WNj3/qtc+zokvOxjt8z7YrE8/HJOtPlzn2D7QzEw+n255PbRl0T6m4uQ67dSHPmjHCD95dk2/fmciP87MzD592Y89yTnPPsMjTDp7vZ0+cTsLPx/TR7+hiT0/zszMPqfwtD0QQcY+6W1wO0Rpq71ADRw9T+p+PwAAgD8AAAA/Uz4QPJmb4j7mCbC5PTZ6P3gdJzxARFg+AAAAAAAAAD/Lyog7ClvjPpStjrruYVC/mEYTPwh0pL0AAAAAzszMPm6xRjwlh+Y+1+3ivH36jz4R7HQ/2jGZPbsiBT/QzEw+GeWvO+sW7T6QvaC7jS4wv+W3UboUuzm/AAAAAAAAAD+9ogk8btjtPoM1x7pRyQQ/2D4WP3wnHz8AAAAAzszMPmoTr7xVWOs+Q5PKPKwX3z4gIRU/FqcvP5Sv0j7OzMw+Rjs1vcWd5z7YyC49+40zvyr3wjzdXja/bl04PwAAAD8slec7d7P4PqgOe7timYq+HBFnPwheq74AAAAA0MxMPvm5HTxF4/Y+LqcTu2npRj9CFQy/j1WfPgAAAACamRk//DGiOqtj/T4SfDQ9vCCsvk4Yb79MNfg9dWz+Ps3MTD9I2Kc6LM/+Pt7yMj2JypS+A5FyP4NmCL51bP4+0MxMPjELQzr6gf4+/tCVPXDlrL4WxGy/WhczPtUTSz/NzEw/BRb/O3rv/T4QmpG7+6ZsPikfBr+/31G/AAAAAJqZGT9hks87qaT/PlaM3roVir++aUJeP4Pppj4AAAAA0MxMPksdzTzNowE/zyiXu1UeRb6T1xE/3opMv9KVRT7OzMw+uhY2PY35Aj9P//O661/2Pmdb0b6sgEa/6d/EPpqZGT+v/jI9W28DP1za8Lpngjc9YxQjP1AARb/p38Q+zszMPkcoVT3qswM/vPGIO7vDBj4wd3S/vzKIPhNI9j7NzEw/PoJ5PeJwBD9Ma8Q7n6QfPt3nOz+wNym/9n0SP87MzD6/r3c9rikEP1bUBTxhbDi+SDLmvR0qej/2fRI/AAAAP+wEuT0nVgQ/gNOxO+brjT4MK2I/LWDBPt4fXD/QzEw+SlPIO9lfAT9LXxK6n8gGv9YvCz86Uic/AAAAAM7MzD5Gyhc8dgwBP5UoZ7usPk0/aQz5Oyb+GL8AAAAAAAAAP+SZM7u7XQM/fQKFvPrwxz7xoGs/BKSSPL1FQj7QzEw+AtowvN3IAz9/rbO8fT8FvyntDT8UPyY/RLCRPs7MzD7Zf8a81jEEP7LcE70wfzi/G90Tv1tMxD6e9/I+mpkZP7ZptLyvbQQ/YNYZvf/fSD9Zr7885JUev5738j4AAAA/d4vsvL4gBT+DCjW9Gxk2v2haFj9dsMU+jpYRP87MzD75XQY8Rt8GPzvzTrlVR6c+u7ttP/jsMz4AAAAA0MxMPnwbtjsm/gU/IQpXuu0lUr/tJhC/r/fCvQAAAACamRk/2G7pOxtEBz8ax568E9B7P6nw6zxGEza+k4CTPgAAAD+iDcI7MrEHP6Tpm7wTNZ4+621zPyXRkTyTgJM+0MxMPlr357p5egc/JBZnvUTtTr9rtRY/whIDvDtuXT/OzMw+Ncm1O0oYCD9z9Q66W5R5vwBaBjwFvmM+AAAAAAAAAD9sqRo8OmQIP1oaB7sFmDs/XT8EP97C4r4AAAAAzszMPsZ2ZTwGIgw//zMEPdzNb7+7UC89HeCxPg6arT4AAAA/91iJPIhTDD+vdP08EDs5P/5RAz+Zeuy+DpqtPs7MzD4ymLk8dBUOPzp/QT2A9Yy+HiF1P8VQr73V8AE/0MxMPkeOBDyVaQo/NBKmujoCxT0AhnI/lVucPgAAAADQzEw+uoXkPD2GCT9Fm4m7h548PnwHDT/eYVC/+YomPs7MzD4fVRg9iVsIP1MRI7vZOgU+S+QYvxqcSr+NPHk+mpkZP6onFT3wsAg/gX4hOot+nb7yAd49aAByP408eT4AAAA//fpUPcnNBj/c2x48t4TJPualSD9/9fU+BSHPPtDMTD4VwG09wKgEP50LQjxoZAq/G71RvzivQz7bwPg+zcxMP0Zpij2kxQM/LiJUPK+V/7v4hxK+iVt9P4EPET8AAAA/ek2LPTUFBD9O4TE8XnuwPoqhIz/a/i+/gQ8RP87MzD6u5so9Ftf7PrTNtTt2xfo+V3I2P1uPAD9UMWQ/0MxMPkh8AzyCLgw/fzNguzX6YD5zb3M/ViJfvgAAAADQzEw+uGEIvINACz81MX+8LrARv7eCEL+YDxk/n48fPpqZGT/+qeS70QQMPxDbjbxYd+k9Kq5zPw6pkb6fjx8+0MxMPhOVt7wArAk/2IcrvSzZST8Udpy8AGIdv0DYxj4AAAA/oxX/vHk/CT/Mq0G9XkzivqHzC78IEDY/pMHuPpqZGT/xLxy9k1AIP61zWb28G/c+qqFfvwDUgD1KVAs/zcxMPxYrFjyAvQ0/RJZ7u3i3UD8E1xM/4dksPQAAAADOzMw+8eipO5tqDT/Iyoy7En58v0RJnTt92yi+AAAAAAAAAD+on6U71nMOP+m4oTuMVoq+JIFwPwPAV74d7vs90MxMPnHttDphxQ4/dIgLPcjEQj+dkhw/YTZePi+G+z7OzMw+4CUmPO5+Ej9KkeG7fJtZP0KxAr860QS+AAAAAJqZGT8Iy+47STwTP4OL6burzfe+/ClXPxdxeb4AAAAA0MxMPsJ4jzz5PhU/go73O29VHT8f+BA/fJcMv3MFBj7OzMw+0yjvPA5uFz9WlQU9DN4hPytzFj9IOgG/4p6nPs7MzD6fLgI92sAXP90YLT3uglS/AuiMPDesDj+zG8k+AAAAP9SkOj0aAhk/sjBiPXr/Ej+JvRM/eKkUv/ETBj/OzMw+2lBUPQkDGT/I34A9flFAP9ZkDz/hv7K+MM0WP87MzD4isWc9WuwWP1lNtz1EZHm/yGEQPlWHND4qVkg/AAAAP0sYaj147BY/0OmiPRe8Jz+UozO/uEKPvhCQNz+amRk/Pw4EPKlCFD9vOLq7PbeVvRWxFL+DjE8/AAAAAJqZGT8Xx+661mMVP7NN/bsh1Oc8HEV0P4OFmL7EwtQ90MxMPnFlSLywGhU/QF28uwMg9L3MYBU/0KVNP0FuVD7OzMw+D8O3vJnDFD+wQ/G79hmRvhC4Dz9zCkc/KSifPs7MzD4oASi9BmcTP8zaZbyjIDS+Vb5kP56D077EnQQ/0MxMPnj+DDwG1hY/rtX1u2pRqz5ta1w/ZhnEPgAAAADQzEw+7nnKO8AYFj+grg+8sDNTvyfxBL9uQGS+AAAAAJqZGT+7ROw7Y/sZP1MtML0Lp38/zBmVPLHkR70HFc8+AAAAP60AmTsCMRo/mcMuvYPWSb85oxU/qjREPgcVzz7OzMw+cFC0O0RrGz+RLZC9zQBavy3cBL8pjJe9pCE1P5qZGT/COAE9YF4ZP3E+/ztMYMu9yYtyP+m0mz54vjY+0MxMPpfz3jtqrhg/uk8JvJjjpb4G4G4/ub4fPgAAAADQzEw+lUrHPMNDGT9GCDw65WXXPqjaGj/QFC2/4Qn0Pc7MzD4LmkY9rwwYP3H+hzznk5a+Dd9uv0n3Uz6DZpg+zcxMP/lrSz3RqRg/oK55PM4/6D5Azhs/DKkmv4NmmD7OzMw+Pt2XPSUpFj+KoOs8RgUvPwMH+T7KSAu/PMDzPs7MzD5MMKU95zQVP64xED0e5j0/5E7ePh3XAr/EIwk/zszMPqhB3DuSlRk/lyMcvJpIir5t3kq/q/8LvwAAAADNzEw/AuBhvDT0HT8PIq68V9aDvr1HDz+jpUk/9kqTPs7MzD4RsCi9W4QhPzFoNr2i9zm/uHjgvlB7Bz+Kris/mpkZP6YZAD33aB8/mgjsu+UAkT21Kyk9eCN/P0PiLz4AAAA/cyTKO0Y8HD/WmOy7VRMDvy6aSz8BJqY+AAAAANDMTD4uGPs8XaIfP15wKbw9t5G+Hn8KP2WZSr9D4i8+zszMPk2vaT1l9CE/xnQxvPIkqL2ySwk/ZQtXv0mnrz7OzMw+fLxsPYloIT/TpRa8PMHOPlfoX78UU4k+SaevPs3MTD+PPoU9xuwiP0smALzobAQ/Hv6hvuSQS79W/cw+mpkZPwx3gj28XCM/cxzRu2+h475vfVs/ScKEPlb9zD7QzEw+CUmVPZgXIz8KiFy7omP1Pre2+r4Cdjq/gdnpPpqZGT8jTRk8OagdP2W++7tuQX8/1X+3O5Olm70AAAAAAAAAP9CoiTtf6CI/lEggvSo+Sb9jXA8/pfCFPhAkaj7OzMw+bWvpOzmrIj+7RyK9J9x/PyQsELtiKQe9ECRqPgAAAD8upPg7ADkkP99Nar1imX8/F7C2vMshUj0Gd68+AAAAP3NCzDutyCU/1hnBvfdwXL99sAG/avIwvW5AEj+amRk/RivuO1YpJD8isCa9aSCdPvTFZz8dRJY+q51nPtDMTD65agc8qOcfP7qh1rs/Hqc+SmlQP2Tq9T4AAAAA0MxMPoC0sTu0kCM/hPcpvVUYVb/bqAS/PB1JvqudZz6amRk/xr8uPFa8JT9ABp+9cMd/P4KdxDsRWig9Rf/mPgAAAD/TDgk8aJAlP+ZWn72l2la/8pEJv0Ndqb1F/+Y+mpkZP49CIDxCPSU/awnrvXWopD6p+mu/x7FdPmjVLD/NzEw/mYyRu5YeJD9P5Wo82Yljv82ppDxBZuq+BfMqPgAAAD8IXf87BMYhP4ZlDbzoGuu9j8RdP8Xt+L4AAAAA0MxMPli58Lo24yM/TwKDPCGzKj/myAW/DwMIPwXzKj6amRk/vebDvOmQJT+An2M90IElPzhpIT956Ns+Kd/jPs7MzD6T8NO8m10lP7sBXz17CmS/tEbhPEA96L4p3+M+AAAAP31tJ73+WSM/KuyxPWijbr9xLsy9HyyyvqLJKj8AAAA/xWYVPPmRIz+Szt6733XAPjdAQz+IuwY/AAAAANDMTD639ng78J4oP3T5H73x60O/XhMTPwmWlD64E7s+zszMPmtPmzspfik/T8NEvbp5qT6fmWw/QPlCPpQ26T7QzEw+rHBWO4SxKT/zfmu9pe5Pvx9+ED981xY+oAAMP87MzD74QvU8cQ8pPyKAdTvnG96+uSxlPzHm0D1ezig+0MxMPmUY/jtgciU/Hh37uwbhG78/Aks/VpCgPAAAAADQzEw+44ggPfekKT/o2c87pIeYPqPGDj9sVEa/NxthPs7MzD7bND89PPIpP1P1SzzrNjw/JFDvvmNY+74AOYw+mpkZPxbwNz3+dyo/S5pZPDcF375mD2Y/AvBSPQA5jD7QzEw+WPRzPeLmKz8fgRY9EOPavvF9YT/JSVA+rGDgPtDMTD4J0oc9V/4rPydaMj2eQQ+/rTybvWBGUz/DJPw+AAAAP/FWqz0AnSw/aqdPPafbtb0vtXK/bVycPlAoGj/NzEw/LTTZPAqJKj+UsDY83m05vxeMjjxycTA/BSQoPgAAAD+dTjY8nbImP2/TCLzt50s/OAn7vrgltb4AAAAAmpkZP3lPDj1Nbys/fPGDPPjXDT9+QRw/XuoQv+Q9YD7OzMw+OLroPEbHKj9IaxE8iF3cPmPqFD8PsTC/BSQoPs7MzD5sNyU80kMpP1hi9Lt/+Be9H/1vP7w2sT4AAAAA0MxMPuTh6DzNbik/tmtevOrUxz44d5w8UKVrP9gp4j0AAAA/agEUPcmhKT+Eb6S8kKWMvnZLGD8DYkG/kpcpPs7MzD5FxZE9zrcnP7jcCb0bmsQ89V0IP8KRWL/AJsU+zszMPhGsgT3Xoyg/rILwvCyTpT7LlW0/RSA9PsuxqT7QzEw+6iQwPB4cKz88KgS8AjLuPTJoWT/f2AM/AAAAANDMTD7qvKA8qcgtP2MxCL1E6ki/h44XP0maO75zJyk+zszMPgI9mjxdxiw/mTDFvDkUaz/PXmU86ZfKPqF24T0AAAA/wCDmPMTSLj+ox3O9uP5Rv+fMC78ZFC6+gAypPpqZGT+F3us8g2IuPzX/TL3rJXg/aNIRPHeAez7X+ow+AAAAPyuf8TyCXi8/YZpyvZIpfj7sqHc/GGVMPYAMqT7QzEw+oksaPa2fLD99zsC9HxE6v0B6Kb+0Szu+LqoLP5qZGT8Kf+O6MrMxP0+tXDp0lIU+DNw2P8o+Jr8b6yg+0MxMPnXkOTyAbiw/evsJvIVCYD7rtca+1ixlPwAAAACamRk/rMA5vOAtND+JY0E8MmQ7P4o1DT+Gv8w+oZ2MPs7MzD5yzFq9JT85P/qxSz2nKLo9QZ9YPyRsBr9zqyg/0MxMPjpsRzwr2S4/K4RBvEkrBj+5rjU/dwzxvgAAAADQzEw+uUUzPJlTLj/Bsxm8F4YnvhUo3L6BTGM/AAAAAJqZGT/7o5y8LLA0PzJ4grugQQK/bqlWv0GVR751tGE+zcxMP+MRkbyQNjU/wb0wu54P7T4StxM/jT0sP3W0YT7OzMw+sufjvDvWNT+1rC27KkisvsBjdzyECnG/ldGMPgAAAD/XCjK96543P80w/jvAgws/kegFPxjAJz+YGMU+zszMPkoNsL33pzo/j8j4PMBBzzzPtHY/zxaIvkv3KD/QzEw+NXlXPCByMD/Yi0G8e21/PyQH+Tt6+4e9AAAAAAAAAD++zxo8AVEzPxEK3rzIQ0m/4DYJP0N9nT42Ljo+zszMPpEmLzyCYjU/I7c2va27ej/Iwpc9vzVAvq9Duj4AAAA/JnHIO9eGNj9VylS9rGI8v+lR9D5U9fU+TlXoPs7MzD4L7Ba6cds3Pw46jL3iZYg+m/trPzEukD602yE/0MxMPo9IRjzauzI/CZdUvOSGZz7k/lI/X+oEvwAAAADQzEw+lqcIuyQUNT8d8Mm6H2EiP5wNDj+4zQk/AbDiPc7MzD7bZjK8kiA2P+BLCTuST1o9lSFqP1NBzb5bxCk+0MxMPtTTUL0o+zY/S0gHPUVIob6p5m+/zugZvrKP4j7NzEw/M+iIvTFCOD92fjY9+AkYv+BpXj3ufU2/NJ0NPwAAAD9qmkw86n82P394XrwVM++7sicsP811Pb8AAAAA0MxMPuPO6Dsdwjk/6o3Guvty17xAZDs/0Eguv1ZY4z3QzEw+PPWjuqSuPT8KXKI8+KpYP2hxBz+TEns9MiiOPs7MzD60lWg8Ac07P1RkTLzqET0/iT/NvuLECj8AAAAAmpkZP1wNNjyK+EA/yFjEO83wVz+Lo/Q+TDF7vs/Kjj7OzMw+etj2OwB7Qz+t7608RFR/v3CdTT2wZVW9CM/tPgAAAD/LXR48iEpGPyHKEj2xBEc/bxgGvyxIsj7dgSY/mpkZPwDE17wxRUo/4C9Uvf3TC78QtBk/0ocVPylfzT7OzMw+6J/1vCLwSz+E/I69jHV0vwaVlr5LeyW93bQDP5qZGT+wEey8jthMP3vdob0yphc/OXZLP9IpBz7kYhI/0MxMPvkl+zxDbE0/PgvivEdmdzxQ4ri+C7Juvzhncj6amRk/bZV0Pd+2WD/Ujyy9IGeIvvepVz+7x+8+SBQXP9DMTD5ihlo93R5XP5WlIr3AGUS/pYfYPnLd977oQAg/zszMPojHWjwDzEw/gLb2vLAzwj4SRDo/cFQSPyz2+T3QzEw+d2BbPA6SST/cn428tMQ/vyP72j5zggE/AAAAAM7MzD55EhY8cNtRPy2hdL3lgbU+pERbPwcOwD4Udbs+0MxMPlM77zxNCFQ/ISOXvApW4b6ZtoQ+hRZcv+k+gT7OzMw+nEJmPBJqSz8xaaK8y4blvhr7aT50O12/AAAAAM7MzD6lfmA9E9NdP1NBhbxwv0E/igYDv7Mi0D7RXhE/zcxMP4CviDxXLE8/8r+kvO9ucD8sEgM8rMSvvgAAAAAAAAA/IHZIPIHIVz8jNeq8dqAZP2qupz6M1Do/4OqGPtDMTD5a0ss7puldP6k+Gr3ZFdC83pZ2vqNheL/wF+w+zcxMPxq0Vj3vPaA+7QLxO843Iz+RpUa9SNREP6s06j0AAAA/+Y+IPTSnmj4Gpie8Tjm0PGJ4Oj8ETy+//D8BP6yqqj6WB5M9eIKYPgAMUrxKptm+o4Jgv9FfZb7yzhw/qqoqP4/6sz2/tZ0+Y0a2PLnsEb9GnUQ7HVZSP2Dacj4AAAA/rDyiPZ7knj6WdzE8wcrnPm/CWz+K5Xa+AAAAAKyqqj4iWMs9mZacPjjw6zyZ5ZA+vRBovxtpoL5BNuo+qqoqP+6alrt3d78+g+aSPYrFLz/JeTg/8m3FvQAAAACsqqo+H/qGO0hruz6OtaI9npFBP8/XJT9P2729agmIPqyqqj4rHDM8RoC3PizHuT1iLg6/qQq1vJzPVD8C2Aw/AAAAP7cAKbyXpbw+MBmMPclDBr+tfTe8WvJZPwAAAAAAAAA/EZwMuvseuD7v7pQ9yh9SP0jMDT8x8w6+1/53Pqyqqj4ZeLA7+zOzPsuXqD1n2mA/kvnkPsP1LD60LQA/rKqqPkop6rz06QQ/GSeuvVtdzb7SCVk/M52xvkUg9D2sqqo+qDr4vGHrBD+p0J690jEHv/qgWL+6aJE9AAAAAKqqKj8Qj+C8K2gCP7qg1r1LUAu/uARTv3DyHz6n4vA+qqoqPyfmpj09Df4+bXGbO/lCQj97+kK+q3EfP63+kz4AAAA/NAudPTpjAj991xw8C8ctPl2Lvz7LZmm/AAAAAKyqqj6c46s9wmv7PoIimrluklo/UWq8vCYlBT9pT+A+AAAAP+2EC7w+cgs/jZ6evOjIhz0JuFG8a2p/vwAAAAAAAAA/3/CKvL1QBz8traG8XnFgv8M0Mz5DYuU+mlKxPqyqqj7kVZK8ScYFP+XBvbzv/dQ9DYPAvGyKfr9YrPE+AAAAPzSDZr3qBiA/GYkKPqUeOz+2oRq/ip6ivgAAAACqqio/bNx7vdaBHT9jGhQ+MyElP+OOOr9ybmu+o1zFPqqqKj/QWIy97k0bP6KkIz7QZRk+pbMbPyWORz+PhmI/rKqqPgAAAAABAAAAAgAAAAEAAAADAAAAAgAAAAEAAAAEAAAAAwAAAAQAAAAAAAAABQAAAAAAAAACAAAABQAAAAMAAAAEAAAABQAAAAIAAAADAAAABQAAAAUAAAACAAAABgAAAAIAAAAFAAAABgAAAAcAAAAIAAAACQAAAAgAAAAHAAAACgAAAAoAAAAHAAAACwAAAAcAAAAJAAAACwAAAAkAAAAIAAAACgAAAAoAAAALAAAADAAAAAkAAAAKAAAADAAAAAsAAAAJAAAADAAAAA0AAAAOAAAADwAAAA4AAAANAAAAEAAAAA0AAAAPAAAAEQAAAA8AAAAOAAAAEAAAAA0AAAARAAAAEAAAAA8AAAAQAAAAEQAAABAAAAARAAAAEgAAABEAAAAQAAAAEgAAABMAAAAUAAAAFQAAABQAAAATAAAAFQAAABQAAAAVAAAAFgAAABQAAAAXAAAAFQAAABQAAAAWAAAAFwAAABUAAAAXAAAAFgAAABYAAAAVAAAAGAAAABUAAAAWAAAAGAAAABkAAAAaAAAAGwAAABoAAAAZAAAAHAAAABsAAAAaAAAAHAAAABkAAAAbAAAAHAAAABsAAAAcAAAAHQAAABwAAAAbAAAAHQAAAB4AAAAfAAAAIAAAAB8AAAAeAAAAIQAAAB4AAAAgAAAAIQAAACAAAAAfAAAAIgAAAB8AAAAhAAAAIgAAACIAAAAhAAAAIwAAACEAAAAgAAAAIwAAACAAAAAiAAAAIwAAACMAAAAkAAAAJQAAACQAAAAjAAAAJQAAACYAAAAnAAAAKAAAACcAAAAmAAAAKAAAACkAAAAqAAAAKwAAACoAAAApAAAAKwAAACsAAAApAAAALAAAACkAAAArAAAALAAAAC0AAAAuAAAALwAAAC4AAAAtAAAAMAAAAC8AAAAuAAAAMAAAAC0AAAAvAAAAMAAAADAAAAAvAAAAMQAAAC8AAAAwAAAAMQAAADIAAAAzAAAANAAAADIAAAA0AAAANQAAADMAAAAyAAAANQAAADQAAAAzAAAANgAAADMAAAA1AAAANwAAADUAAAA0AAAANgAAADYAAAAzAAAANwAAADUAAAA4AAAANwAAADUAAAA2AAAAOAAAADYAAAA3AAAAOAAAADcAAAA4AAAAOQAAADcAAAA5AAAAOAAAADkAAAA4AAAAOgAAADgAAAA5AAAAOgAAADsAAAA8AAAAPQAAADwAAAA7AAAAPgAAADsAAAA9AAAAPgAAAD0AAAA8AAAAPwAAADwAAAA+AAAAPwAAAD0AAAA/AAAAQAAAAD4AAAA9AAAAQQAAAD4AAABBAAAAPwAAAD0AAABAAAAAQQAAAEAAAAA/AAAAQQAAAEIAAABDAAAARAAAAEMAAABCAAAARQAAAEQAAABDAAAARgAAAEMAAABFAAAARgAAAEIAAABEAAAARQAAAEUAAABEAAAARgAAAEcAAABIAAAASQAAAEkAAABIAAAASgAAAEgAAABHAAAASQAAAEgAAABJAAAASgAAAEkAAABKAAAASwAAAEoAAABJAAAASwAAAEwAAABNAAAATgAAAE0AAABMAAAATwAAAEwAAABOAAAATwAAAE0AAABPAAAATgAAAE8AAABOAAAAUAAAAE8AAABQAAAAUQAAAE4AAABPAAAAUAAAAE8AAABRAAAAUAAAAFEAAABQAAAAUgAAAFAAAABRAAAAUgAAAFEAAABSAAAAUwAAAFEAAABTAAAAUgAAAFIAAABTAAAAVAAAAFMAAABSAAAAVAAAAFUAAABWAAAAVwAAAFUAAABXAAAAVgAAAFcAAABWAAAAWAAAAFYAAABXAAAAWQAAAFYAAABZAAAAWAAAAFkAAABXAAAAWAAAAFgAAABZAAAAWgAAAFkAAABYAAAAWgAAAFsAAABcAAAAXQAAAFwAAABbAAAAXgAAAFsAAABdAAAAXgAAAF0AAABcAAAAXgAAAF8AAABgAAAAYQAAAF8AAABiAAAAYAAAAF8AAABhAAAAYgAAAGAAAABiAAAAYwAAAGEAAABgAAAAYgAAAGIAAABgAAAAYwAAAGMAAABiAAAAZAAAAGIAAABjAAAAZAAAAGMAAABkAAAAZQAAAGQAAABjAAAAZQAAAGUAAABmAAAAZwAAAGUAAABnAAAAZgAAAGgAAABpAAAAagAAAGgAAABrAAAAaQAAAGgAAABqAAAAawAAAGoAAABpAAAAawAAAGkAAABrAAAAbAAAAGkAAABsAAAAawAAAG0AAABuAAAAbwAAAG4AAABtAAAAcAAAAG8AAABuAAAAcAAAAG0AAABvAAAAcAAAAHAAAABvAAAAcQAAAG8AAABwAAAAcQAAAHIAAABzAAAAdAAAAHQAAABzAAAAcgAAAHIAAAB0AAAAdQAAAHUAAAB0AAAAdgAAAHQAAAByAAAAdgAAAHIAAAB1AAAAdgAAAHUAAAB2AAAAdwAAAHYAAAB1AAAAeAAAAHgAAAB1AAAAdwAAAHYAAAB4AAAAdwAAAHkAAAB6AAAAewAAAHoAAAB5AAAAewAAAHwAAAB9AAAAfgAAAH0AAAB8AAAAfgAAAHwAAAB+AAAAfwAAAH4AAAB8AAAAgAAAAHwAAAB/AAAAgAAAAH4AAACAAAAAfwAAAIAAAACBAAAAggAAAIAAAAB/AAAAgQAAAH8AAACCAAAAgQAAAH8AAACAAAAAggAAAIIAAACBAAAAgwAAAIEAAACCAAAAgwAAAIQAAACFAAAAhgAAAIUAAACEAAAAhgAAAIUAAACGAAAAhwAAAIYAAACFAAAAhwAAAIcAAACFAAAAiAAAAIUAAACHAAAAiAAAAIkAAACKAAAAiwAAAIoAAACJAAAAiwAAAIkAAACLAAAAjAAAAIsAAACJAAAAjQAAAIsAAACNAAAAjAAAAIkAAACMAAAAjQAAAIwAAACNAAAAjgAAAI0AAACMAAAAjgAAAI8AAACQAAAAkQAAAJEAAACQAAAAjwAAAI8AAACRAAAAkgAAAJEAAACPAAAAkgAAAI8AAACSAAAAkwAAAJIAAACPAAAAkwAAAJIAAACTAAAAlAAAAJMAAACSAAAAlAAAAJUAAACWAAAAlwAAAJYAAACVAAAAlwAAAJcAAACWAAAAmAAAAJYAAACXAAAAmAAAAJkAAACaAAAAmwAAAJoAAACZAAAAmwAAAJkAAACbAAAAnAAAAJkAAACcAAAAnQAAAJsAAACZAAAAnQAAAJwAAACbAAAAnQAAAJ0AAACcAAAAngAAAJwAAACdAAAAngAAAJ4AAACfAAAAoAAAAJ4AAACgAAAAnwAAAKEAAACiAAAAowAAAKIAAACkAAAAowAAAKQAAACiAAAAoQAAAKQAAAChAAAAowAAAKUAAACmAAAApwAAAKUAAACnAAAApgAAAKYAAACnAAAAqAAAAKcAAACmAAAAqQAAAKkAAACmAAAAqAAAAKcAAACpAAAAqAAAAKoAAACrAAAArAAAAKoAAACsAAAAqwAAAKwAAACrAAAArQAAAKsAAACsAAAArgAAAKsAAACuAAAArwAAAK4AAACsAAAArQAAAK0AAACrAAAArwAAAK4AAACtAAAArwAAAK8AAACtAAAAsAAAALAAAACtAAAArwAAALEAAACyAAAAswAAALIAAACxAAAAswAAALMAAACxAAAAtAAAALEAAACzAAAAtAAAALUAAAC2AAAAtwAAALYAAAC4AAAAtwAAALYAAAC1AAAAuAAAALUAAAC3AAAAuAAAALgAAAC3AAAAuQAAALgAAAC5AAAAtwAAALcAAAC5AAAAugAAALcAAAC6AAAAuQAAALoAAAC5AAAAuwAAALkAAAC6AAAAuwAAALwAAAC9AAAAvgAAAL0AAAC8AAAAvgAAAL4AAAC9AAAAvwAAAL0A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AAAAXQAAAF0AAABnAAAAaAAAAF0AAABoAAAAXgAAAGAAAABpAAAAYQAAAFgAAABpAAAAagAAAGcAAABmAAAAUgAAAGQAAABmAAAAXQAAAF4AAABoAAAAawAAAFIAAABoAAAAZwAAAGYAAABTAAAAUgAAAGgAAABSAAAAUQAAAFgAAABhAAAAaQAAAFoAAABZAAAAbAAAAG0AAABaAAAAbAAAAG4AAABEAAAAMQAAAG8AAAARAAAALgAAAGEAAABvAAAAQwAAAG0AAABhAAAAWgAAAHAAAABjAAAAYgAAAG4AAAAxAAAAcQAAAGEAAABtAAAAcgAAAG4AAABiAAAARAAAAHEAAABvAAAAcwAAAG0AAABsAAAAdAAAAHUAAAByAAAAbQAAAHIAAABvAAAAYQAAADEAAAARAAAAcQAAAG8AAABxAAAAEQAAAG8AAAByAAAAcwAAAEMAAABvAAAALgAAAHYAAAB3AAAAFAAAAHYAAAAUAAAAcwAAAHMAAAAUAAAAeAAAAHMAAAB4AAAAcQAAAHgAAAATAAAAcQAAABMAAABuAAAAcQAAAHYAAAByAAAAdwAAAHAAAAB5AAAAegAAAHsAAAB1AAAAbQAAAHIAAAB8AAAAdwAAABQAAAATAAAAeAAAAG4AAAB5AAAAYgAAAGIAAAB5AAAAcAAAAHkAAAB9AAAAegAAAH4AAAB7AAAAfwAAAH4AAAB1AAAAewAAAHUAAAB8AAAAcgAAAIAAAACBAAAAggAAAIIAAACBAAAAgwAAAA4AAACEAAAADAAAAIUAAACGAAAAhwAAAIQAAACIAAAADAAAAAwAAACIAAAADQAAAIkAAACKAAAAgwAAAIAAAACLAAAAhAAAAIwAAACIAAAAhAAAAIUAAACNAAAAjgAAAI8AAACOAAAAjQAAAIAAAACCAAAAiwAAAIsAAACMAAAAhAAAAI8AAACNAAAAigAAAI8AAACKAAAAiQAAAIoAAACLAAAAggAAAIoAAACCAAAAgwAAAJAAAACRAAAAhwAAAJEAAACFAAAAhwAAAJEAAACNAAAAhQAAAIgAAACSAAAADQAAAJMAAACLAAAAlAAAAJUAAACSAAAAjAAAAJEAAACWAAAAjQAAAJAAAACXAAAAkQAAAI0AAACWAAAAigAAAJUAAACYAAAAkgAAAJcAAACZAAAAkQAAAIoAAACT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AQAANAEAADIBAAA1AQAANgEAADIBAAA0AQAANQEAADUBAAA0AQAANwEAADUBAAA3AQAAOAEAADkBAAA6AQAAOwEAADkBAAA7AQAAPAEAADwBAAA7AQAAPQEAAD4BAAA8AQAAPQEAAD4BAAA9AQAAPwEAAD4BAAA/AQAAQAEAAEABAAA/AQAAQQEAAEIBAABAAQAAQwEAAEABAABBAQAAQwEAAJsAAABEAQAAmQAAAJYAAACdAAAARQEAAJ0AAACZAAAARgEAAJkAAABEAQAARwEAAEQBAACVAAAASAEAAEQBAABIAQAASQEAAJUAAACeAAAASAEAAJMAAACKAAAASgEAAJYAAABFAQAASwEAAEYBAACZAAAASwEAAJkAAABHAQAATAEAAEkBAABIAQAATAEAAIoAAACWAAAASwEAAIoAAABLAQAASgEAAJMAAABNAQAAnAAAAJMAAABKAQAATQEAAEsBAACZAAAATgEAAJkAAABMAQAATwEAAJkAAABPAQAATgEAAEwBAABIAQAATwEAAEsBAABOAQAAUAEAAE4BAABPAQAAUQEAAE8BAABIAQAAUgEAAFMBAACcAAAAVAEAAEsBAABQAQAASgEAAEgBAACeAAAAVQEAAEoBAABQAQAAVgEAAFABAABOAQAAVwEAAEoBAABWAQAAWAEAAFcBAABOAQAAWAEAAE4BAABRAQAASAEAAJwAAABNAQAAVAEAAFgBAABOAQAAWQEAAE4BAABIAQAAWgEAAEgBAABbAQAAWgEAAEgBAABVAQAAWwEAAE0BAABKAQAAXAEAAEoBAABYAQAAXQEAAFgBAABZAQAAXQEAAEoBAABdAQAAXgEAAE4BAABaAQAAXwEAAFoBAABbAQAAYAEAAEoBAABeAQAAYQEAAEoBAABhAQAAYgEAAE4BAABfAQAAWwEAAFQBAABNAQAAXAEAAGIBAABhAQAAYwEAAGEBAABZAQAAZAEAAGEBAABkAQAAYwEAAFkBAABOAQAAZAEAAFwBAABKAQAAZQEAAFwBAABlAQAAZgEAAEoBAABiAQAAZQEAAGMBAABkAQAAZwEAAE4BAABbAQAAaAEAAE4BAABoAQAAZAEAAFsBAABVAQAAaAEAAGUBAABiAQAAaQEAAGcBAABkAQAAagEAAGQBAABoAQAAawEAAGYBAABsAQAAXAEAAGYBAABlAQAAbAEAAGQBAABrAQAAagEAAFQBAABcAQAAbQEAAGUBAABpAQAAbAEAAGgBAABVAQAAbgEAAGgBAABuAQAAbwEAAG0BAABcAQAAcAEAAFwBAABsAQAAcQEAAFwBAABxAQAAcAEAAGwBAABpAQAAcgEAAG0BAABwAQAAcwEAAHEBAABsAQAAdAEAAGwBAAByAQAAdAEAAHABAABxAQAAdQEAAHEBAAB0AQAAdQEAAHQBAAByAQAAdgEAAHcBAABqAQAAdgEAAGoBAABrAQAAeAEAAG8BAABuAQAAeQEAAHABAAB1AQAAcwEAAHYBAABqAQAAeAEAAG8BAAB5AQAAeAEAAHYBAAB4AQAAdAEAAHgBAAB5AQAAegEAAHUBAAB0AQAAewEAAHgBAAB6AQAAfAEAAHoBAAB5AQAAfQEAAHMBAAB1AQAAfgEAAHsBAAB0AQAAfAEAAHQBAAB4AQAAfAEAAHwBAAB6AQAAfQEAAHUBAAB7AQAAfgEAAHsBAAB8AQAAfwEAAHwBAAB9AQAAgAEAAHsBAACBAQAAfgEAAH8BAAB8AQAAgAEAAH4BAACBAQAAggEAAIEBAAB7AQAAgwEAAHsBAAB/AQAAgwEAAH8BAACAAQAAhAEAAIUBAAB+AQAAggEAAH8BAACEAQAAgwEAAIEBAACDAQAAggEAAIQBAACAAQAAhgEAAIIBAACHAQAAiAEAAIIBAACDAQAAhwEAAIMBAACEAQAAiQEAAIMBAACJAQAAhwEAAIYBAACKAQAAhAEAAIQBAACKAQAAiwEAAIgBAACHAQAAjAEAAIcBAACJAQAAjQEAAIkBAACEAQAAjQEAAIQBAACLAQAAjgEAAIwBAACHAQAAjwEAAI0BAACEAQAAkAEAAIcBAACNAQAAjwEAAI0BAACQAQAAjwEAAJABAACEAQAAjgEAAI4BAACLAQAAkQEAAI4BAACRAQAAkgEAAJMBAACMAQAAjwEAAI8BAACQAQAAkwEAAJABAACOAQAAlAEAAJsAAACVAQAARAEAAEQBAACVAQAAlQAAAJUAAACVAQAAnwAAAAAAAAABAAAAdAMAAC4FAAAiAAAAd2lsZF9waW5lX3RyZWVfMDFfdHdpZ19kaWZmXzFrLmpwZxUAAABtYXNrX3BpbmVfdHJlZV8wMS5qcGd1aBq+N2EsP0PFBb7tacu+1oIUP48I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AABbAAAAWAAAAFsAAABaAAAAXAAAAF0AAABfAAAAXAAAAF8AAABeAAAAYAAAAGEAAABjAAAAYAAAAGMAAABiAAAAZAAAAGUAAABnAAAAZAAAAGcAAABmAAAAaAAAAGkAAABrAAAAaAAAAGsAAABqAAAAbAAAAG0AAABvAAAAbAAAAG8AAABuAAAAcAAAAHEAAABzAAAAcAAAAHMAAAByAAAAdAAAAHUAAAB3AAAAdAAAAHcAAAB2AAAAeAAAAHkAAAB7AAAAeAAAAHsAAAB6AAAAfAAAAH0AAAB/AAAAfAAAAH8AAAB+AAAAgAAAAIEAAACDAAAAgAAAAIMAAACCAAAAhAAAAIUAAACHAAAAhAAAAIcAAACGAAAAiAAAAIkAAACLAAAAiAAAAIsAAACKAAAAjAAAAI0AAACPAAAAjAAAAI8AAACOAAAAkAAAAJEAAACTAAAAkAAAAJMAAACSAAAAlAAAAJUAAACXAAAAlAAAAJcAAACWAAAAmAAAAJkAAACbAAAAmAAAAJsAAACaAAAAnAAAAJ0AAACfAAAAnAAAAJ8AAACeAAAAoAAAAKEAAACjAAAAoAAAAKMAAACiAAAApAAAAKUAAACnAAAApAAAAKcAAACmAAAAqAAAAKkAAACrAAAAqAAAAKsAAACqAAAArAAAAK0AAACvAAAArAAAAK8AAACuAAAAsAAAALEAAACzAAAAsAAAALMAAACyAAAAtAAAALUAAAC3AAAAtAAAALcAAAC2AAAAuAAAALkAAAC7AAAAuAAAALsAAAC6AAAAvAAAAL0AAAC/AAAAvAAAAL8AAAC+AAAAwAAAAMEAAADDAAAAwAAAAMMAAADCAAAAxAAAAMUAAADHAAAAxAAAAMcAAADGAAAAyAAAAMkAAADLAAAAyAAAAMsAAADKAAAAzAAAAM0AAADPAAAAzAAAAM8AAADOAAAA0AAAANEAAADTAAAA0AAAANMAAADSAAAA1AAAANUAAADXAAAA1AAAANcAAADWAAAA2AAAANkAAADbAAAA2AAAANsAAADaAAAA3AAAAN0AAADfAAAA3AAAAN8AAADeAAAA4AAAAOEAAADjAAAA4AAAAOMAAADiAAAA5AAAAOUAAADnAAAA5AAAAOcAAADmAAAA6AAAAOkAAADrAAAA6AAAAOsAAADqAAAA7AAAAO0AAADvAAAA7AAAAO8AAADuAAAA8AAAAPEAAADzAAAA8AAAAPMAAADyAAAA9AAAAPUAAAD3AAAA9AAAAPcAAAD2AAAA+AAAAPkAAAD7AAAA+AAAAPsAAAD6AAAA/AAAAP0AAAD/AAAA/AAAAP8AAAD+AAAAAAEAAAEBAAADAQAAAAEAAAMBAAACAQAABAEAAAUBAAAHAQAABAEAAAcBAAAGAQAACAEAAAkBAAALAQAACAEAAAsBAAAKAQAADAEAAA0BAAAPAQAADAEAAA8BAAAOAQAAEAEAABEBAAATAQAAEAEAABMBAAASAQAAFAEAABUBAAAXAQAAFAEAABcBAAAWAQAAGAEAABkBAAAbAQAAGAEAABsBAAAaAQAAHAEAAB0BAAAfAQAAHAEAAB8BAAAeAQAAIAEAACEBAAAjAQAAIAEAACMBAAAiAQAAJAEAACUBAAAnAQAAJAEAACcBAAAmAQAAKAEAACkBAAArAQAAKAEAACsBAAAqAQAALAEAAC0BAAAvAQAALAEAAC8BAAAuAQAAMAEAADEBAAAzAQAAMAEAADMBAAAyAQAANAEAADUBAAA3AQAANAEAADcBAAA2AQAAOAEAADkBAAA7AQAAOAEAADsBAAA6AQAAPAEAAD0BAAA/AQAAPAEAAD8BAAA+AQAAQAEAAEEBAABDAQAAQAEAAEMBAABCAQAARAEAAEUBAABHAQAARAEAAEcBAABGAQAASAEAAEkBAABLAQAASAEAAEsBAABKAQAATAEAAE0BAABPAQAATAEAAE8BAABOAQAAUAEAAFEBAABTAQAAUAEAAFMBAABSAQAAVAEAAFUBAABXAQAAVAEAAFcBAABWAQAAWAEAAFkBAABbAQAAWAEAAFsBAABaAQAAXAEAAF0BAABfAQAAXAEAAF8BAABeAQAAYAEAAGEBAABjAQAAYAEAAGMBAABiAQAAZAEAAGUBAABnAQAAZAEAAGcBAABmAQAAaAEAAGkBAABrAQAAaAEAAGsBAABqAQAAbAEAAG0BAABvAQAAbAEAAG8BAABuAQAAcAEAAHEBAABzAQAAcAEAAHMBAAByAQAAdAEAAHUBAAB3AQAAdAEAAHcBAAB2AQAAeAEAAHkBAAB7AQAAeAEAAHsBAAB6AQAAfAEAAH0BAAB/AQAAfAEAAH8BAAB+AQAAgAEAAIEBAACDAQAAgAEAAIMBAACCAQAAhAEAAIUBAACHAQAAhAEAAIcBAACGAQAAiAEAAIkBAACLAQAAiAEAAIsBAACKAQAAjAEAAI0BAACPAQAAjAEAAI8BAACOAQAAkAEAAJEBAACTAQAAkAEAAJMBAACSAQAAlAEAAJUBAACXAQAAlAEAAJcBAACWAQAAmAEAAJkBAACbAQAAmAEAAJsBAACaAQAAnAEAAJ0BAACfAQAAnAEAAJ8BAACeAQAAoAEAAKEBAACjAQAAoAEAAKMBAACiAQAApAEAAKUBAACnAQAApAEAAKcBAACmAQAAqAEAAKkBAACrAQAAqAEAAKsBAACqAQAArAEAAK0BAACvAQAArAEAAK8BAACuAQAAsAEAALEBAACzAQAAsAEAALMBAACyAQAAtAEAALUBAAC3AQAAtAEAALcBAAC2AQAAuAEAALkBAAC7AQAAuAEAALsBAAC6AQAAvAEAAL0BAAC/AQAAvAEAAL8BAAC+AQAAwAEAAMEBAADDAQAAwAEAAMMBAADCAQAAxAEAAMUBAADHAQAAxAEAAMcBAADGAQAAyAEAAMkBAADLAQAAyAEAAMsBAADKAQAAzAEAAM0BAADPAQAAzAEAAM8BAADOAQAA0AEAANEBAADTAQAA0AEAANMBAADSAQAA1AEAANUBAADXAQAA1AEAANcBAADWAQAA2AEAANkBAADbAQAA2AEAANsBAADaAQAA3AEAAN0BAADfAQAA3AEAAN8BAADeAQAA4AEAAOEBAADjAQAA4AEAAOMBAADiAQAA5AEAAOUBAADnAQAA5AEAAOcBAADmAQAA6AEAAOkBAADrAQAA6AEAAOsBAADqAQAA7AEAAO0BAADvAQAA7AEAAO8BAADuAQAA8AEAAPEBAADzAQAA8AEAAPMBAADyAQAA9AEAAPUBAAD3AQAA9AEAAPcBAAD2AQAA+AEAAPkBAAD7AQAA+AEAAPsBAAD6AQAA/AEAAP0BAAD/AQAA/AEAAP8BAAD+AQAAAAIAAAECAAADAgAAAAIAAAMCAAACAgAABAIAAAUCAAAHAgAABAIAAAcCAAAGAgAACAIAAAkCAAALAgAACAIAAAsCAAAKAgAADAIAAA0CAAAPAgAADAIAAA8CAAAOAgAAEAIAABECAAATAgAAEAIAABMCAAASAgAAFAIAABUCAAAXAgAAFAIAABcCAAAWAgAAGAIAABkCAAAbAgAAGAIAABsCAAAaAgAAHAIAAB0CAAAfAgAAHAIAAB8CAAAeAgAAIAIAACECAAAjAgAAIAIAACMCAAAiAgAAJAIAACUCAAAnAgAAJAIAACcCAAAmAgAAKAIAACkCAAArAgAAKAIAACsCAAAqAgAALAIAAC0CAAAvAgAALAIAAC8CAAAuAgAAMAIAADECAAAzAgAAMAIAADMCAAAyAgAANAIAADUCAAA3AgAANAIAADcCAAA2AgAAOAIAADkCAAA7AgAAOAIAADsCAAA6AgAAPAIAAD0CAAA/AgAAPAIAAD8CAAA+AgAAQAIAAEECAABDAgAAQAIAAEMCAABCAgAARAIAAEUCAABHAgAARAIAAEcCAABGAgAASAIAAEkCAABLAgAASAIAAEsCAABKAgAATAIAAE0CAABPAgAATAIAAE8CAABOAgAAUAIAAFECAABTAgAAUAIAAFMCAABSAgAAVAIAAFUCAABXAgAAVAIAAFcCAABWAgAAWAIAAFkCAABbAgAAWAIAAFsCAABaAgAAXAIAAF0CAABfAgAAXAIAAF8CAABeAgAAYAIAAGECAABjAgAAYAIAAGMCAABiAgAAZAIAAGUCAABnAgAAZAIAAGcCAABmAgAAaAIAAGkCAABrAgAAaAIAAGsCAABqAgAAbAIAAG0CAABvAgAAbAIAAG8CAABuAgAAcAIAAHECAABzAgAAcAIAAHMCAAByAgAAdAIAAHUCAAB3AgAAdAIAAHcCAAB2AgAAeAIAAHkCAAB7AgAAeAIAAHsCAAB6AgAAfAIAAH0CAAB/AgAAfAIAAH8CAAB+AgAAgAIAAIECAACDAgAAgAIAAIMCAACCAgAAhAIAAIUCAACHAgAAhAIAAIcCAACGAgAAiAIAAIkCAACLAgAAiAIAAIsCAACKAgAAjAIAAI0CAACPAgAAjAIAAI8CAACOAgAAkAIAAJECAACTAgAAkAIAAJMCAACSAgAAlAIAAJUCAACXAgAAlAIAAJcCAACWAgAAmAIAAJkCAACbAgAAmAIAAJsCAACaAgAAnAIAAJ0CAACfAgAAnAIAAJ8CAACeAgAAoAIAAKECAACjAgAAoAIAAKMCAACiAgAApAIAAKUCAACnAgAApAIAAKcCAACmAgAAqAIAAKkCAACrAgAAqAIAAKsCAACqAgAArAIAAK0CAACvAgAArAIAAK8CAACuAgAAsAIAALECAACzAgAAsAIAALMCAACyAgAAtAIAALUCAAC3AgAAtAIAALcCAAC2AgAAuAIAALkCAAC7AgAAuAIAALsCAAC6AgAAvAIAAL0CAAC/AgAAvAIAAL8CAAC+AgAAwAIAAMECAADDAgAAwAIAAMMCAADCAgAAxAIAAMUCAADHAgAAxAIAAMcCAADGAgAAyAIAAMkCAADLAgAAyAIAAMsCAADKAgAAzAIAAM0CAADPAgAAzAIAAM8CAADOAgAA0AIAANECAADTAgAA0AIAANMCAADSAgAA1AIAANUCAADXAgAA1AIAANcCAADWAgAA2AIAANkCAADbAgAA2AIAANsCAADaAgAA3AIAAN0CAADfAgAA3AIAAN8CAADeAgAA4AIAAOECAADjAgAA4AIAAOMCAADiAgAA5AIAAOUCAADnAgAA5AIAAOcCAADmAgAA6AIAAOkCAADrAgAA6AIAAOsCAADqAgAA7AIAAO0CAADvAgAA7AIAAO8CAADuAgAA8AIAAPECAADzAgAA8AIAAPMCAADyAgAA9AIAAPUCAAD3AgAA9AIAAPcCAAD2AgAA+AIAAPkCAAD7AgAA+AIAAPsCAAD6AgAA/AIAAP0CAAD/AgAA/AIAAP8CAAD+AgAAAAMAAAEDAAADAwAAAAMAAAMDAAACAwAABAMAAAUDAAAHAwAABAMAAAcDAAAGAwAACAMAAAkDAAALAwAACAMAAAsDAAAKAwAADAMAAA0DAAAPAwAADAMAAA8DAAAOAwAAEAMAABEDAAATAwAAEAMAABMDAAASAwAAFAMAABUDAAAXAwAAFAMAABcDAAAWAwAAGAMAABkDAAAbAwAAGAMAABsDAAAaAwAAHAMAAB0DAAAfAwAAHAMAAB8DAAAeAwAAIAMAACEDAAAjAwAAIAMAACMDAAAiAwAAJAMAACUDAAAnAwAAJAMAACcDAAAmAwAAKAMAACkDAAArAwAAKAMAACsDAAAqAwAALAMAAC0DAAAvAwAALAMAAC8DAAAuAwAAMAMAADEDAAAzAwAAMAMAADMDAAAyAwAANAMAADUDAAA3AwAANAMAADcDAAA2AwAAOAMAADkDAAA7AwAAOAMAADsDAAA6AwAAPAMAAD0DAAA/AwAAPAMAAD8DAAA+AwAAQAMAAEEDAABDAwAAQAMAAEMDAABCAwAARAMAAEUDAABHAwAARAMAAEcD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AAAAIQAAAB8AAAAjAAAAHgAAACEAAAAjAAAAHgAAACMAAAAiAAAAIwAAAB8AAAAiAAAAIgAAACQAAAAlAAAAIgAAACMAAAAkAAAAIwAAACUAAAAkAAAAIwAAACIAAAAlAAAAJQAAACQAAAAmAAAAJQAAACYAAAAnAAAAJAAAACUAAAAmAAAAJQAAACcAAAAmAAAAJwAAACYAAAAoAAAAJgAAACcAAAAoAAAAKQAAACoAAAArAAAAKQAAACwAAAAqAAAALAAAAC0AAAAqAAAALAAAAC4AAAAtAAAALAAAACkAAAArAAAALAAAACsAAAAuAAAAKgAAAC8AAAArAAAAKgAAAC0AAAAvAAAALgAAACsAAAAtAAAAKwAAAC8AAAAwAAAALQAAACsAAAAwAAAALQAAADAAAAAvAAAAMAAAAC8AAAAxAAAAMAAAADEAAAAyAAAALwAAADIAAAAxAAAALwAAADAAAAAyAAAAMwAAADQAAAA1AAAAMwAAADYAAAA0AAAAMwAAADUAAAA2AAAANQAAADQAAAA3AAAANAAAADgAAAA3AAAANAAAADYAAAA4AAAANgAAADUAAAA3AAAANgAAADcAAAA4AAAANwAAADkAAAA6AAAANwAAADgAAAA5AAAAOAAAADoAAAA5AAAAOAAAADcAAAA6AAAAOgAAADkAAAA7AAAAOQAAADwAAAA7AAAAOQAAADoAAAA8AAAAOgAAADsAAAA8AAAAOwAAAD0AAAA+AAAAOwAAADwAAAA9AAAAPAAAAD4AAAA9AAAAPAAAADsAAAA+AAAAPgAAAD0AAAA/AAAAPQAAAD4AAAA/AAAAQAAAAEEAAABCAAAAQAAAAEMAAABBAAAAQAAAAEIAAABDAAAAQgAAAEEAAABEAAAAQgAAAEQAAABFAAAAQQAAAEMAAABFAAAAQwAAAEIAAABFAAAARQAAAEQAAABGAAAARQAAAEYAAABHAAAARAAAAEEAAABGAAAAQQAAAEUAAABGAAAARwAAAEYAAABIAAAARwAAAEgAAABJAAAARgAAAEUAAABJAAAARgAAAEkAAABIAAAARQAAAEcAAABJAAAASQAAAEoAAABLAAAASQAAAEgAAABKAAAASAAAAEsAAABKAAAASAAAAEkAAABLAAAASwAAAEoAAABMAAAASgAAAEsAAABMAAAATQAAAE4AAABPAAAATQAAAE8AAABOAAAATwAAAFAAAABOAAAATwAAAE4AAABQAAAATgAAAFAAAABRAAAATgAAAFEAAABQAAAAUQAAAFAAAABSAAAAUAAAAFEAAABSAAAAUwAAAFQAAABVAAAAUwAAAFUAAABWAAAAVQAAAFQAAABXAAAAUwAAAFYAAABUAAAAVQAAAFcAAABWAAAAVAAAAFYAAABYAAAAVAAAAFgAAABXAAAAVgAAAFcAAABYAAAAWAAAAFcAAABZAAAAVwAAAFgAAABZAAAAWQAAAFgAAABaAAAAWAAAAFkAAABaAAAAWwAAAFwAAABdAAAAXAAAAFsAAABeAAAAXgAAAFsAAABfAAAAWwAAAF0AAABfAAAAXQAAAFwAAABeAAAAXwAAAF0AAABeAAAAXgAAAF0AAABgAAAAXQAAAF4AAABgAAAAYQAAAGIAAABjAAAAYgAAAGEAAABkAAAAYQAAAGMAAABkAAAAYwAAAGIAAABkAAAAZAAAAGMAAABlAAAAZAAAAGUAAABmAAAAYwAAAGQAAABlAAAAZAAAAGYAAABlAAAAZgAAAGUAAABnAAAAZQAAAGYAAABnAAAAZQAAAGgAAABnAAAAZQAAAGcAAABoAAAAZwAAAGgAAABpAAAAaAAAAGcAAABpAAAAagAAAGsAAABsAAAAawAAAGoAAABtAAAAbAAAAGsAAABuAAAAawAAAG0AAABuAAAAbQAAAGoAAABsAAAAbAAAAG4AAABvAAAAbgAAAG0AAABvAAAAbAAAAG8AAABwAAAAbQAAAGwAAABwAAAAbQAAAHAAAABvAAAAcAAAAHEAAABvAAAAcAAAAG8AAABxAAAAcgAAAHMAAAB0AAAAcwAAAHIAAAB0AAAAcgAAAHUAAAB0AAAAcgAAAHQAAAB1AAAAdAAAAHUAAAB2AAAAdAAAAHYAAAB1AAAAdgAAAHUAAAB3AAAAdQAAAHYAAAB3AAAAeAAAAHkAAAB6AAAAeQAAAHgAAAB6AAAAeQAAAHoAAAB7AAAAeQAAAHsAAAB6AAAAewAAAHwAAAB9AAAAewAAAHoAAAB8AAAAegAAAH0AAAB8AAAAegAAAHsAAAB9AAAAfQAAAHwAAAB+AAAAfAAAAH0AAAB+AAAAfwAAAIAAAACBAAAAgAAAAIIAAACBAAAAgAAAAIMAAACCAAAAgwAAAH8AAACEAAAAfwAAAIEAAACEAAAAggAAAIMAAACEAAAAgQAAAIIAAACEAAAAhAAAAIEAAACFAAAAgQAAAIQAAACFAAAAhgAAAIcAAACIAAAAhgAAAIkAAACKAAAAiQAAAIYAAACIAAAAhgAAAIoAAACHAAAAiQAAAIgAAACKAAAAhwAAAIoAAACIAAAAigAAAIsAAACIAAAAigAAAIgAAACLAAAAiwAAAIgAAACMAAAAiwAAAIwAAACNAAAAiAAAAI0AAACMAAAAiAAAAIsAAACNAAAAjQAAAIwAAACOAAAAjAAAAI0AAACOAAAAjgAAAI8AAACQAAAAjwAAAI4AAACQAAAAkQAAAJIAAACTAAAAkgAAAJEAAACUAAAAkgAAAJQAAACTAAAAlAAAAJEAAACTAAAAlAAAAJMAAACVAAAAkwAAAJQAAACVAAAAlgAAAJcAAACYAAAAlwAAAJYAAACZAAAAlgAAAJgAAACZAAAAlwAAAJkAAACYAAAAmQAAAJgAAACaAAAAmAAAAJkAAACaAAAAmwAAAJwAAACdAAAAmwAAAJ0AAACcAAAAngAAAJ8AAACgAAAAnwAAAJ4AAACgAAAAoAAAAJ8AAAChAAAAnwAAAKAAAAChAAAAoAAAAKEAAACiAAAAoQAAAKAAAACiAAAAowAAAKQAAAClAAAAowAAAKUAAACkAAAApAAAAKUAAACmAAAApAAAAKYAAAClAAAApQAAAKYAAACnAAAApgAAAKUAAACnAAAAqAAAAKkAAACqAAAAqAAAAKoAAACrAAAAqQAAAKgAAACrAAAAqQAAAKsAAACqAAAAqwAAAKoAAACsAAAAqgAAAKsAAACsAAAArQAAAK4AAACvAAAArQAAAK8AAACuAAAArwAAAK4AAACwAAAArgAAALEAAACwAAAArgAAAK8AAACwAAAArgAAALAAAACxAAAAsQAAALAAAACyAAAAsAAAALEAAACyAAAAswAAALQAAAC1AAAAtAAAALMAAAC1AAAAtQAAALQAAAC2AAAAtAAAALUAAAC2AAAAtwAAALgAAAC5AAAAuAAAALcAAAC6AAAAuQAAALgAAAC6AAAAugAAALcAAAC5AAAAuQAAALoAAAC7AAAAugAAALkAAAC7AAAAvAAAAL0AAAC+AAAAvQAAALwAAAC+AAAAvgAAALwAAAC/AAAAvAAAAL4AAAC/AAAAvgAAAL8AAADAAAAAvwAAAL4AAADAAAAAvgAAAMAAAADBAAAAvgAAAMEAAADAAAAAwgAAAMMAAADEAAAAwwAAAMIAAADEAAAAxAAAAMUAAADDAAAAxAAAAMMAAADFAAAAxgAAAMcAAADIAAAAxgAAAMgAAADHAAAAyAAAAMcAAADJAAAAxwAAAMgAAADJAAAAygAAAMsAAADMAAAAygAAAMwAAADLAAAAzAAAAMsAAADNAAAAywAAAMwAAADNAAAAzgAAAM8AAADQAAAAzwAAAM4AAADQAAAA0QAAANIAAADTAAAA0QAAANMAAADSAAAA0gAAANMAAADUAAAA0wAAANIAAADUAAAA1QAAANYAAADXAAAA1QAAANcAAADWAAAA2AAAANkAAADaAAAA2AAAANoAAADZAAAA2wAAANwAAADdAAAA3AAAANsAAADdAAAAAQAAAAEAAAB8AwAAOgUAACEAAAB3aWxkX2Zpcl90cmVlXzAxX3R3aWdfZGlmZl8xay5qcGcUAAAAbWFza19maXJfdHJlZV8wMS5qcGfJo3c8voFIP5mHo70oZIE+0Tl3P7qTcr0CKwc/cT0KP0AvBr68SEA/jC1HPRBCyL4KjEk/cAr0PkSLLD9xPQo/gpcfPqb3LD8UXKQ99xwUP4daOz8QXLg+AisHP+kmsT5O4B48pL4kPzm9VT7r4GA+qfQ3P8vsKD9Eiyw/6SaxPkckgL3eAjw/Lla6vSfEqb3UOmU/cPXfvlpkOz/8qVE/tHnuPLehVD8D95O8BkIzPs1tcz/gsIK+/tR4P/ypUT8HZyE9uTlOPw9zYL6Gb2A+TotQP4F3Cb9aZDs/XI8CPxw7Bj6T2GY/2MYVvqF/yT5qC1M/OUnQvv7UeD9cjwI/b7tmvaSJBT+FBzg8eNuyvTZWWD8RCQc/Gy9dPg4tsj45v1E9HD0oP0G+7r3bYBs/eUw0P9CHvL4zM/M+Di2yPtX3+D0xrgo//8ckPsX7ED+JfRU/AeQUPxsvXT6uR2E9lJpqPqphLT+aoQc9DopNP13vDD/wKGo+MzPzPq5HYT1o9+U9neZSP9EQpDugw7c+KDY2P4qSGj8CKwc/cT0KP7bmIrzPJTQ/fbk+vY9mCL85O0w/TIGQPkSLLD9xPQo/zPAXPb7kOD8yoDs+95iSPatXHz9ghkc/AisHP+kmsT7ZW6698CMaP0zRBj4gUZ2+iWYrP9oeLT9Eiyw/6SaxPvIZFTyEKE4/14ECPQY0s775v28/1vCnPAIrBz9xPQo/BqpYPdGRWj89o+u9Mfw+vhuQXz8+cea+RIssP3E9Cj+OOCG+/TtYP92ukby9oP++UWBcP7tryb0CKwc/6SaxPle/6L1KpWQ/8KcovgLXxL4lfFM/8e/SvkSLLD/pJrE+drA2PI1zJT+E3XO+1O2VvsVXOT954x+/Gy9dPg4tsj4juJo991oaPyU7PTzwTRO+NwB7P/VPCT4zM/M+Di2yPgpohr7R4kQ/apgrvhJ5Jb+gFzU/lG2SvhsvXT6uR2E9Ct9KvjvKOT+aMag9sXYTv4bdSD+Pumo+MzPzPq5HYT0ufSi+NiBIP6zsirq4/ze/hSgWP+Uhv74CKwc/cT0KPzeaOrx/2zM/cwfKPErMB75m7WY/g0vSvkSLLD9xPQo/EYkIvheAKz96Vz++A4l+viirJj8omTe/AisHP+kmsT7IU6I8YDsXP7MAJb7xyyM+eccyPwiZMr9Eiyw/6SaxPrLzsr3W504/IzkHPq39273dLUc/EXQePxsvXT4OLbI+9yypPGzsUT8qqte9Fr6pPlcqZj86YZK+MzPzPg4tsj4bfS0+3QFOP03ofj6digk/FEkhP66LDz8bL10+rkdhPUkOjj5zBlE/WqE9PGPxQj+1CCQ/ES3IPTMz8z6uR2E9/d+cvdaWbz9SmtI986dNv0qzFT/gq+Y9WmQ7P/ypUT/XtKo9MbJDP6C2GT2Q5WE+EvNhP6yK1L7+1Hg//KlRP9tDNL6xdm0/QxoQvuT5Bb8F7BM/T1Qgv1pkOz9cjwI/jMuDvAySQT/F+VK+X9SevVJqFD8PpE+//tR4P1yPAj8NO+893n9qP2xi9LwUThI/W/QsP5t57j5aZDs//KlRP6tkdbzGsT4/rBx5vSOAD7+SuEk/H2uCPv7UeD/8qVE/c7CAPVlkbj/jhkw+idc7PrdJDD8D7VA/WmQ7P1yPAj8vN429QZZCPwXMLD5VHlG+cq0WP2Y/SD/+1Hg/XI8CP7qZY71ptzM/SQfZPQW8jzwgT3k/0ONnPvT9lD7D9Ug/GaTyvfETBz+Aq7C9NqMivuAlbz8TmaO+WDkUP8P1SD/7/18+DhknP1ezhDyYEhg/kNxNP/Hysbz0/ZQ+vHTTPl2UHz4s6/Q++UI0vgn88z4xakw/Xli8vlg5FD+8dNM+mo4JPQsfDT/A8Cq+6LmFPtJ5WT8LsOq+WmQ7P/ypUT8GP0M91PQsP/Dddzuykqk+RYlxP9hSL7z+1Hg//KlRPxnvhT6dttw+4jM+vtLgHj9HPDc/xu6jvlpkOz9cjwI/JiWNPhcxDj+mOna89hcrP8orPj8uWh69/tR4P1yPAj9HcbS8vrg6P8gtfb36kmG+hEt3P5SeCj70/ZQ+w/VIP5mvWT7zLEA/DQ56vTPUKz/s1Ds/fSjYPVg5FD/D9Ug/Gjm7vL1WXD+mbUU+T2OnuhcLPj9chSs/9P2UPrx00z6e1lg+88phP5U1Rj42sPc+6h8mP0dWFj9YORQ/vHTTPpgw7r1XilA/WwkvPqAzDL/7fEo/hq+LPgIrBz9xPQo/n7UDPg1WXD9/wpk9WHmLPoomdj81eBG9RIssP3E9Cj+SzGK+WC1VP4FTyL2IP/++/fpFP46EyL4CKwc/6SaxPscKwDwO+WA/3FFGvhTc6jx1eEo/X3wcv0SLLD/pJrE+DLZmPb09Uz9mMjI+23GXPoF2Yj9Xkrg+9P2UPsP1SD89E1i7XFokPwGnfzxE9SQ+gWF8PyTFPL1YORQ/w/VIP2QAnj7RXHU/WfGhPSa8Kz9U2Tw/NMibPfT9lD68dNM++fJ+PnB5Rj+SfqK9TYIaP3dVRj8X8UC+WDkUP7x00z7PoV48Ly0yP3eOAb7f2xE+W/x4PzIlPL5aZDs//KlRP6S+Vr6u4kc/gnDOPA95CL9/W0s/5xaVPv7UeD/8qVE/aes9PowbDD9bfAE+zbMDP40sQj/Az8w+WmQ7P1yPAj9i9Rq9C9EhP3Fsjj7cL4w9PIM7P65mLT/+1Hg/XI8CP/Ec/z2h+Cc/97KOvbAhsz0/hlw/nBMAv1pkOz/8qVE/PZqRu4vNND8E1Ts+uDXWvrRjOj9PAgs//tR4P/ypUT9T5Ry+VFwqPzdWWL7UG/O+lEcsP8QwEb9aZDs/XI8CP0+AkL4+MTc/H2ErPQcuQL+fHyk/vVXMOv7UeD9cjwI/JqOtvQlbPT+bvIK+ujVUvQomMj/AXTe/AisHP3E9Cj9QKoy9efJKPz+J1zyRjiG8MRt/Pz3KqT1Eiyw/cT0KP+dfZj4Wuhg/kPCLvgVNGD9pDSM/aAj7vgIrBz/pJrE+URx3PoZRJj/qkwg8KRszP+rnNj8z1cc7RIssP+kmsT424kM9EUYbP12f6L01ieA+v+k6P58lBr9aZDs//KlRP+ILnz2BHRQ/BMibPCUKGz/KtUs/zU5zu/7UeD/8qVE/Cs1GPqhIED8nBha+720rP/+NJT+++Lq+WmQ7P1yPAj9tWmU+FyAJP3jXY7xWqT8/MJsoP36tmr3+1Hg/XI8CP2xCjz02iBk/MCrtvZT/6z7XSjU/1ukIvxsvXT4OLbI+1ooCPqB8FD/qkM08ZEgvP9RhOj//Tgm9MzPzPg4tsj5n3mQ+M5H/PovJNr7JaSk/4s8dPy102r4bL10+rkdhPQTkjz4JevU+VwkavRh7Rj9lcB0/HjQTvjMz8z6uR2E9FbA5vZkmRD8iZ3s+bx9CPQ5/Pj9Mlio/9P2UPsP1SD/Y32O7t8MrP+SwQj1VWEk+J+d0P0X+Wz5YORQ/w/VIPz3BQz5MoB0/VE2XPnpAAj8d7C0/W1sHP/T9lD68dNM+w51uPmo9BT+Av8c9PD0iP1VLPj9zLls+WDkUP7x00z6MxkO7IbpXP8ezbj3ruly+8Ch5P0YIor0bL10+Di2yPizBQT6JRHE/JtL3vITBvj6i/F0/dj6pvjMz8z4OLbI+R8PevWR1RT++fy++M+SAvqnOUT9wxQO/Gy9dPq5HYT1G3ao9zP9eP3oThb4hvgI+3rhBP9ghJL8zM/M+rkdhPe/JZz2QgkI/k0iTPfaMb74YghY/7jtGPwIrBz9xPQo/8LiivELGIj+slsW8HSY/v+ijIT8zT1Y+RIssP3E9Cj8sObq9AxZCP9jlQT5Bzsu+H+oWP17vMz8CKwc/6SaxPjBmK762WSI/ch2/PXdjJb96GB4/fq7lPkSLLD/pJrE+YFObvBZsNj/6GkK+I28SPrHfTz8P3BC/AisHP3E9Cj+fpBW+K6kzP8iRiz19j7K+eTNWP+Es2D5Eiyw/cT0KP/b/hD5zpis/oAVVvXhIPz+bBSo/IbXIvAIrBz/pJrE+ucUHPonjKD92olI+mNEAP0wXMD+w6gU/RIssP+kmsT568TY+IifxPsqImD1Tk1I/ZS0RP4RxLb30/ZQ+w/VIP0l+mDu2ShY/hPenO8tGuD1dmlk/pN4Ev1g5FD/D9Ug/JJ+IPtVqAD9zSRa+kpkyP4+pAz8EXv++9P2UPrx00z6BIb49+SEePxxOXb7jhrk+oEAUP3j0Or9YORQ/vHTTPl2DgbruplM/dMjQPEVEwLy3onk/taJhvgIrBz9xPQo/J99GPnrZZT+Jz4g9t94OP6jHUz++SYS9RIssP3E9Cj9sHj49icdYPx89S75ANDc+A3xKP1bLFb8CKwc/6SaxPslpdz4V+mo/aO4gvopFBj+cIzg/xTzpvkSLLD/pJrE+hNemPLg/KD9pB2y8u7J0PgxweD+rIQg9AisHP3E9Cj/cYpW8zpNGP85k6z0NGPY90VtqPwChxD5Eiyw/cT0KP7tSUz7SBho/Zl4oPRUrEz/gIE8/Idf5PQIrBz/pJrE+b8srPuhaOD93ii4+HrP9PldlSz+HubM+RIssP+kmsT4lJSM+eklTP7WsAT1bTLo+YpVaP0mVvj4CKwc/cT0KPx8gg7xkvmI/WWnUuvCmRr5UfG8/ETaXPkSLLD9xPQo/R4b4PdsbNz9wRG0+R4x7PhnDPj+Gtx4/AisHP+kmsT4UGF29xZBGP3AwSz7licy9/zJMPyZEGD9Eiyw/6SaxPnh70z3m/g4/BfFUvXEhDz+pIFQ//6rlPBsvXT4OLbI+/PYOPCpiDj+hRGk9PklVPqHvXD+joOs+MzPzPg4tsj4PU2I+pBIbP1ahTT2yzSs/4fEzP2ZPcT4bL10+rkdhPcOEAT7pdRo/v/UiPkLb9z7oNzo/hwD5PjMz8z6uR2E9DY0APlKHOT89oCu9putPPi8QVj8fbQK/9P2UPsP1SD/VhRe84aJCP50Pgz1slt6+FF5mP8KQD71YORQ/w/VIP3SoDTx+cj8/l0JDvjYogL2M4T4/qdUpv/T9lD68dNM+4yoBvg6OSD9ypa29thTdvk8FTD8oQ9i+WDkUP7x00z4uo4A8eYtgPzPZhL2sI48+75Y6P33+H79aZDs//KlRP3+j3j3jpFA/WbIHPdM7ND+6XzI/kosMvv7UeD/8qVE/BnMHPixEZj99tzO+Qm4IP8z+Hj+8HRO/WmQ7P1yPAj9gsGY+l11WP5m8nr39KDs/sWwZP/Xypr7+1Hg/XI8CP7yKfb0JrmA/kYyxuhOTDL5KZ3Y/mopvPhsvXT4OLbI+CKbOPR9aOz+cTKO9nEupPraYcT/d0K87MzPzPg4tsj7lV0A9u7hFPyMlZj65E0w+/rVNPzqVDz8bL10+rkdhPazLVj7SZCA/7uEVPh189j6oH0c/ddrOPjMz8z6uR2E9WksVPvGCJT9UBdo91qoRP/+8Tj+6zx4+Gy9dPg4tsj6c5nE7EgARP1H9s70zYyo+EqtgPwYu5r4zM/M+Di2yPkz9uz5mGSA/h/livdLAQT88/iA/7Uo2vhsvXT6uR2E92HZmPoeWCz+0v3++ykMMP3ktKD8TlQS/MzPzPq5HYT31i4q9McRnP9koTT3H6za/5x4uP2C1J74bL10+Di2yPqsIeT3ZBFA/AvJ+vF6u/Ly87Es//o4avzMz8z4OLbI+3KcbvhJIXz+HdOu9yi35vvQRLD/o2A6/Gy9dPq5HYT21/cC8uohHP5rzOL4Vu/O9njwqP3XAPL8zM/M+rkdhPVcS4T3MLnE/XFWSvCQJvDluJn0/XF4YvvT9lD7D9Ug/65M3PSIyTj/DCSg+r9w7vvVhaD83K8E+WDkUP8P1SD+CHwa+YnJ7PxMF1b3zI8q+aXtgP3pojL70/ZQ+vHTTPrPDSL64dVg/yqOfPadfA79FZVo/l7jAPVg5FD+8dNM+NwHIPYUQOj9fGoA9xrhpPnRNHT9YVUE/AisHP3E9Cj+mhry9MhYWPxIujzm+rDK/ZDQVP+4Q1T5Eiyw/cT0KPwJ2ezxwm0M/eWegPn2NrDzGJf8+7eFdPwIrBz/pJrE+j4wyvh2hHz+shIA+N7zOvi3aAz/Kj0E/RIssP+kmsT6gOYa9N+tIPxIqKD73v+o5kWNgP6x19j5aZDs//KlRP8uxPr2Zeyc/Sv4lvQzEdz0NNH4/giLQvf7UeD/8qVE/IldJPnmlYD/UDUE+3H4NP6ppQT+MErQ+WmQ7P1yPAj9/x1w+2zU/P4fehLw6/Bw/kS5KP1JgcLz+1Hg/XI8CPy2fkDrRfCY/oR5uveIEbb5OlHg/gVV0PQIrBz9xPQo/vIgmPmQ8DT8jJjM9IcaIPtULZT9YRbc+RIssP3E9Cj+nifu9HJs7P/CtDT5zjJy+7M9XP5aT4j4CKwc/6SaxPqiKHj2uWiI/IP91PkmKzTz7aEo/spocP0SLLD/pJrE+wDe4vLhHKj+d6FA9lRrsvmCYYj++LH899P2UPsP1SD+NFQE9VBExPwSPr70Gxoi+tg5fP8XB0r5YORQ/w/VIP/fJML6p9jQ/YBAIvJfUCr+fq1U/lxzFvfT9lD68dNM+OPvyvUbAOz+vghS+s2XRvkdoUT8BGs++WDkUP7x00z6r2iO98xN+P5R1Nb4w7u49D8sDP1ltWb/0/ZQ+w/VIP78i3L2yYkU/CmbAu6zB7L4yn1g/TJyHPlg5FD/D9Ug/Vp5/PiLKWT8OSYG9U7tfP2L89T43Rpa99P2UPrx00z6hgzo+4hghP7ib3T1XZEQ/4SsFP4YpwD5YORQ/vHTTPs4uQ72bLVo/NEUyPMl8orzuUHo/UJ5VPgIrBz9xPQo/aditPfmmJz8JQAG+uwqsPkMvbT/PbS2+RIssP3E9Cj/JlCk+Z7tMP8A/Xj6ib9s+zfVEP4OG8j4CKwc/6SaxPlmmmD7FNBo/yLajPX8RIT931D0//JRuPkSLLD/pJrE+l6L5vK4xMj9zt9U8UWYfvu0feD9BOkO+9P2UPsP1SD8ifiU+f2hYP99I/jzOvcU+T1ZoPwnDKL5YORQ/w/VIP9kcwrwQc0U/ZX1yvmrkFTuXyUw/mZ0Zv/T9lD68dNM+2m4sPuGpaz83a22+vdqrPm/1QT+xSg+/WDkUP7x00z4RxKQ901pMP2N5xz2qlyU/5oo6P7lfZj70/ZQ+w/VIP8T2Ab2dA2Q/4Ol8vZK3wz06IEk/xnocv1g5FD/D9Ug/96yKPkVxRj9EyBa9WD9OP2swDz9oy0e+9P2UPrx00z40eiI+EBpePzupSL46OBU/zh0VP8MHEb9YORQ/vHTTPhCEqzwKDVw/l97UvO1rBD9GzkM/tpPEvvT9lD7D9Ug/IJ6VPakiQj9vgtQ9OVMxP8AnHz9xNLs+WDkUP8P1SD86uUY+NGFYP3Ckw701EEE/7jESP8EBpr70/ZQ+vHTTPsgXfD7Udj4/SSsMPfgXVz+c0Qo/ChKPOlg5FD+8dNM+koTIPf5rYz+U5Km80dbqPfpKdD/EWo0+WmQ7P/ypUT+paV29lx1aPyr9/b0+Tw6/cddNP97lV77+1Hg//KlRP/MVgrybeW4/3DUWPgkG873eeEs/ElsYP1pkOz9cjwI/ct8rvjQrZT9nzzE9HSwGvyJxSj+N4KE+/tR4P1yPAj9Wagk9NiQkPxeHvLwewpE+XDx1P+OtEr0bL10+Di2yPixVnDwj9T4/uEnNPYe6bz6yK2w/QxGdPjMz8z4OLbI+k9xUPt1cMz9Xaye7PEUWP604Tz/BNHA8Gy9dPq5HYT2jDEY+yi1OPyMw9z1Mkw0/43VMPxHtcj4zM/M+rkdhPfq9eD24UWU/tuOrvXoxQD7Pcns/IuGBO1pkOz/8qVE/dFN1vadWhD8J9Ce9GpkbvlUBez/CZv89/tR4P/ypUT+KEQQ+B39cP+XZ3D3ZNbA+xGldP2UUuz5aZDs/XI8CP+DSCDyd2n8/y2EaPjlb8j1T3mE/o0DpPv7UeD9cjwI/Ld8JvpcEEz/qwwu87Mowv2VsIj+hwLE+Gy9dPg4tsj5t0NI9XVguP0Wo4zpuvsc+rLdIP0Yt9z4zM/M+Di2yPuRTFr48OiU/YL2LPjNbjb53nA4/iYFIPxsvXT6uR2E9/+a5PQKOQD8o/5A+gtdvPg+VDT/mrkw/MzPzPq5HYT2MZN08HhkTPznDlj1mnbk++v1MP7Yj9D4bL10+Di2yPhf6Az76aB8/YukWvur3Jj+tiic/bdTDvjMz8z4OLbI+CH6KPj7pFz8ZSz4+WRA2P5iQDz9QDdk+Gy9dPq5HYT3KpL4+GjkkP5f/D72xjFk/jO4GP0kRoTszM/M+rkdhPfDl4z17Fzs/yklZvKnFpD6fKVg/0krbPlpkOz/8qVE/KzzxvXm6GT/4Dta9v5RHv1alHj8ABrm9/tR4P/ypUT/jvpS5wO9KPzeWiD6tStW8hd8TP8PdUD9aZDs/XI8CP23bar6+kik/jrkzPuBIDr9eIBM/2sQZP/7UeD9cjwI/lmTHPXqQPD9aMBo+TABJO7aeET8jjFI/WmQ7P/ypUT+/nwq7BSEnP6jioTxYIwa/Kw1BPwO5yj7+1Hg//KlRPwUpe72qATM/4N+KPiIuhb5osBY//vFDP1pkOz9cjwI/C6ckvjWSHT+6yw8+lkMNv6tzKD9yKgM//tR4P1yPAj8fag2+ujRWP2wx8L2H3Zm+apNEPxvUEL9aZDs//KlRP8mNQzwfLFw/7WJ6PflDbT4FBHk/7Uk9PP7UeD/8qVE/tBpkPTB3Yj/xfI++0SSVPhJLLz+5BCu/WmQ7P1yPAj+pqVI+lW5oP+GQ0L2cTR0/bWI3P2RBqb7+1Hg/XI8CP+NtFLwWGkE/GoX/PXwLrz1KV3s/DqotPlpkOz/8qVE/cnzqvVa3FD8swpg8gJ1SvqF+eD+6vv69/tR4P/ypUT+Igio+UgkaP0R7S72U6vA+5VhbP/XfV75aZDs/XI8CP7Qsej0lTds+GIkfvplijj4bB14/fmPTvv7UeD9cjwI/oiVqPYsPOD/dhKY9UA1ivMOPTz89zhU/WmQ7P/ypUT/hUZ69b3Y5PylhtDyjgve+hIFLPz2uuz7+1Hg//KlRP1kP5Luhm0s/vC9oPgkPO73JGzw/Nz8tP1pkOz9cjwI/1NIQvoQCTT9zeSs+lvKxvvyGQD/kXA8//tR4P1yPAj85KIa8Pw8lP6qELb6TRuW+U347P3dNA78bL10+Di2yPsOUQz0AIik/7HqxPQyzhr5iels/rIjiPjMz8z4OLbI+Dl6WvjXgFD8q1sy9StA8v6LuJz/3JyS+Gy9dPq5HYT3kEWu+9/IYPwvXHz4wtSC/MwYuPx0pwj4zM/M+rkdhPfVszTyQyiQ/m1UDPgSBBj8nhyg/F/8JPxsvXT4OLbI+t/B9vRvbTj/DMam6aRTVvaR6Xz9Z//O+MzPzPg4tsj5O2mk+mswUP8ZmCbyPplY/qAEGP+wXG74bL10+rkdhPYKwED4l3T4/az4Nvu8cJz8wUw4/77oDvzMz8z6uR2E9FTP/PQIpUj/6MgE+yrVpPpI1BD/sSVM/WmQ7P/ypUT+CZHe7b8I6PyBZZz1Vg7a+qGIkP4W9LT/+1Hg//KlRPwh2Ej3Cojc/HWiUPt48DT0hVAo/eTpXP1pkOz9cjwI/NrO9vTA8ID+Hc2E+kluRvkdqGD8pakA//tR4P1yPAj+Pjbs9EoFKP35Qnb01qtM+xw1pP9wRlDwCKwc/cT0KPwGG973PVk8/KQrYPDTvwb7GT1c/1LrFPkSLLD9xPQo/cldQPuA4Uj/eNR0+rbcJP50eMj+NqvM+AisHP+kmsT5jJRO8nQ5XP7Fvgz7MpeA9rVc1PxSAMj9Eiyw/6SaxPrdXRb1O8k0/trXAvI/FzD2L5ns/WBkXvgIrBz9xPQo/caUvvcJKQj+L8xQ+63DQPQfFRT9HcyA/RIssP3E9Cj9hWRA+DtJZP5RH8bwB7ik/BT8+PxrArL0CKwc/6SaxPvLFFT6CKk4/T+EOPueLIj+oQzI/eE6rPkSLLD/pJrE+6hgjPTXnLT/0eKO7nyPePcUpdj9qIYE+AisHP3E9Cj82iQm+711MPx0UET19pcC+pQFdP4s1rD5Eiyw/cT0KP6X/vD2bUgo/ZGhiPkT5fj4Po0g/oKkRPwIrBz/pJrE+PZ+nvVXJKD+Z5IU+PaiPvUljRT/9BSI/RIssP+kmsT5jztU9ooRNPz8qnj2la7s+BS1uPyA1pbwCKwc/cT0KP2qz2r2VVDM/1LI2vDNJmb7nVmg/ELyWvkSLLD9xPQo/0wlWPvRXVj8c6zC+RVb6PjkcPD+isfC+AisHP+kmsT7VxA276Cc8P7S1hb6zjNU96ABBPyoNJr9Eiyw/6SaxPk5O5r2KGGA/H66YvLrKDr/3Jhs/dysRvwIrBz9xPQo/bBKmPKYxQD+PFys97+uNPu4xZj9vVK2+RIssP3E9Cj88rtm8Bg9FPztPVL7GHr09rKsYPyUhTL8CKwc/6SaxPlpn2T0hKCU/k3MWvrKv7j6Fixs/HZ4kv0SLLD/pJrE+utuMPPO1Jz+/u0y8ijGEvklEdz+qV6Q89P2UPsP1SD+V46e71dFIP6FA5L0Zx5u+SEJsPxuycb5YORQ/w/VIP4DZH77PMBs/q9HZPLv82r7IQmY/jqq3PfT9lD68dNM+FLQ2vrBMPD++NJS95j3svuayYT8I8Mq9WDkUP7x00z6V1la9QodBP5dQrz1McIK82OxqP81Eyz4CKwc/cT0KP7/dlj2CQxk/a/CZvaOksD7G3W8/1PdhvUSLLD9xPQo/ItQqPlURUz8e5oM+GajfPu3uOj9PfAY/AisHP+kmsT5T/JU+lc0qP3VXxj0OYyQ/EjM5P/fUgT5Eiyw/6SaxPgK+db0750E/1Y1GvaWtrL4ndG4/88oLPvT9lD7D9Ug/3KjfPR/GMj9sOJS8KcxuPsopcT+C+XY+WDkUP8P1SD/o+8G9GHc7P49iFD5EGES+3OJWP7I3Aj/0/ZQ+vHTTPvWLmD39VSw/934zPjHHLj7yIlA/wn8OP1g5FD+8dNM+O2yOPfoTHz9QX+U9imXPPogAVD8EX8Y+AisHP3E9Cj+oudg9V34OP7t4sL2zEAQ/CoVUPxaGWL5Eiyw/cT0KP77Llj4Bmio/UN0cPng+Mj92Byg/wb6UPgIrBz/pJrE+Gl+pPl8EGj/XOji9fVhBP2JSJz/AZUi9RIssP+kmsT6NSbs9kZYsP1E0gr4A4wc/EwW8Pk6IQ7/0/ZQ+w/VIPwwwIbz9zvM+T1SVvROuyD56hWI/5+6Avlg5FD/D9Ug/f3q5Pt+0GT9lHtO947lnP7yA0T40ceu99P2UPrx00z6bnoU+mQvOPpJeoD21tVQ/2wT2PsKnjz5YORQ/vHTTPqYg8jz6Ig8/bhlaPajWhz7sjnQ/FYUFPgIrBz9xPQo/tIckPZ2gNT9MIFE+ckaEPi9PVj/L2PY+RIssP3E9Cj8D5oQ+kUgOPynhFz0RiSI/EVRFPxaDVj0CKwc/6SaxPu9Uij40xjQ/O5JAPgs1Hj/6wDo/Vg+WPkSLLD/pJrE+EmJEvq1QMz8LwgM8/EYQv2EOTD8+CF6+9P2UPsP1SD9NnSa9zBxIP0OQNDxm3Eq+pLhyP9iRfr5YORQ/w/VIP9+jQL4+/Bo/taA1vg/Rob4Rnks/bGYEv/T9lD68dNM+gaQXvV3ILz/SkzK+jhnTvFVBVz9JaQq/WDkUP7x00z6oGnO9zNFxP83fiTvmy0W7K4J9P+p7Dj70/ZQ+w/VIP3a59Dy+yVk/njRMvizVgz4OYVc/iFXzvlg5FD/D9Ug/vdo3PjhvUz9PAN89ahEPP65jRz9LwpE+9P2UPrx00z5LnIk+K2c7P+oGwr32iy4/akc5P9vK2b1YORQ/vHTTPiQztb0xulk/d6cEvp7/Fb546UI/B60hv/T9lD7D9Ug/fkjBPJEWWz8zzok7yKqQPrnebj/W22O+WDkUP8P1SD/P/GU9LO1DP25fgL6BVp4+JPoyPx8IJb/0/ZQ+vHTTPtZBLD6MSUU/5pHvvQ8rET+h3Do/P2XDvlg5FD+8dNM+ZZ0ePShmVj9agMq9RPjKvsgtGz/4gjC/WmQ7P/ypUT8dba07hyluP+ORETzVvS+/Lb03P9/I7r3+1Hg//KlRP/WS5b0kFUc/6SkVvv6ZCL8zJSo/5+MFv1pkOz9cjwI/awUVvoLYXj94Qhu93/Asv7wFNT+I2lW+/tR4P1yPAj9mGYS9D04QP8Etvb0xzN673aBvP+IftL5aZDs//KlRPzsHiryhlys/Z46FPdyhED4ohXs/Aqz4Pf7UeD/8qVE/sLgNPttE/z7eah2+jWvyPn2VTz9EGrC+WmQ7P1yPAj97hD4+/+saP3fNfDtzIxI/4OVRP+MDMb3+1Hg/XI8CP4aUhj0mly0/g1bYPcpKLD9yNgI/iHYJP1pkOz/8qVE/11yFPTOvST/U9+K79rBLP/+jGj9j7ze9/tR4P/ypUT8tRnE+WgE2PweA1j1J5FQ/XUb+PmOIfj5aZDs/XI8CP1WqcD5nGVI/wy8AvDGlWz8BZQM/15SnvP7UeD9cjwI/bewgPQxKaj8L1zw7fOslvkBUYD8aT+i+Gy9dPg4tsj4myj8+bs9WP112mr2a4fk+hqEaP8BKIb8zM/M+Di2yPlfVW73QjU8/mfkwvtIGTL6nEjM/1LAvvxsvXT6uR2E9aTPBPTMTPD8SlIC+PS4zPjrOGj+a6Ea/MzPzPq5HYT0yAsw9Qno0Pyl9Hj6DFlC9XwMnP6SUQT9aZDs//KlRP9VIOj1ldh8/pHcXvajHyL4Pv2o/DBmWvf7UeD/8qVE/oQz/vXqFSD+FSV8+cgnvvnqEJj97Xxk/WmQ7P1yPAj809Ta+nYEzP55z1zw67iu/Yzo6P4bxDz7+1Hg/XI8CP2uGBz7a7iI/XzQyvRdmGj/0hks/mVqEPQIrBz9xPQo/k5rzu8BZJT+zodY9VdjzPaprTT+LshU/RIssP3E9Cj+N65U+/rUiP3Kj3D0WzDU/vwUhPxj1oT4CKwc/6SaxPtqzHD7kICU/1ReDPqpq7D7ASSU/UrMbP0SLLD/pJrE+yUAIPbVtMD8nARs6HjaLPm4jdj/bdCW9WmQ7P/ypUT+McGI9tbNTP2pnBT4Z258+vtFmP0Q7mT7+1Hg//KlRP0XrcT6OVSc/3rwKvRrlGj/Qpko/jYSuvVpkOz9cjwI/mzuEPo6bSj9iOsQ9P/MfP4DRRD+nZQs+/tR4P1yPAj99nWW9aI03PwIe+70eTd6+aWZjP+VmGb4CKwc/cT0KP/y9PD6n7Cs/AijDOqgL0j7s010/XpWRPkSLLD9xPQo/1q1EvlWHKT+pMxA+40jlvhXGQj8DePA+AisHP+kmsT4Y3kU9leYdP32khz6HKXE9/wg4Px5QMT9Eiyw/6SaxPhfOkrztjkQ/LvDnPaA1VD7KLCk/U6o4P/T9lD7D9Ug/FjstPZQiXT9ZBCm9CSQbP/M8Sz+taUu9WDkUP8P1SD9ePzM+Tm1MP7L4QD4qzSY/wnQPP0HlAj/0/ZQ+vHTTPubncD71AGU/FP4KPRdDTj+SLxI/XBQhPlg5FD+8dNM+GYQYPcr+PT99PQi9iqu0PRQFeT+9o1s+Gy9dPg4tsj7/tQm+W2RHP28uVrxDwfe+PKRWP2RdgD4zM/M+Di2yPpnicz2BjiI/gTkgPrGqUj5hx08/BfcLPxsvXT6uR2E9vbzlvRP0Kz/65TQ+yQYwviDOSz8niRQ/MzPzPq5HYT2XjqY9kCo5Pyh89z14QYw+RIl0P2sa5T0bL10+Di2yPssW2b1LGCA/zpluPUG6pL5kWnE/qQuzvTMz8z4OLbI+MZkgPrLOHj/jVte92RvXPipKUj9YcsW+Gy9dPq5HYT39y/m8bbwFPxLDK74QrDE9iw1ZP7tHB78zM/M+rkdhPUsb8j1NJWs/hEXwPZJuzTwoT1o/EY0FPxsvXT4OLbI+Sm0zPSQbcD9j/gi+QteBvszLYD8tu8++MzPzPg4tsj4mnR2+TU1oP/m2Sj6l6PC+2iE9PzsH9z4bL10+rkdhPXnPab4kQ20/sqhZvYv0Jb9KTUI/frV4vTMz8z6uR2E9oUZePZYrKD+Pcui9MuCEPhBDdT/O+fi9Gy9dPg4tsj7YoSq+jxlAP0eEjzxC9uC+CLZZP08ilD4zM/M+Di2yPgvhUT6sORk/9fEPPirbBT/LSD4/mKPVPhsvXT6uR2E9rpOCvKYnMT/jDYs+/PnNPW2BPT+0LSo/MzPzPq5HYT08M6q9Lh1ZP+8ZF71JA5q+viA8P7KbG78bL10+Di2yPsZCZT0ChT8/6uGBPemoCD9j3Fc/ZweCvTMz8z4OLbI+CKItPWRHWz9W81e+Aj2aPptAHj/F3Dm/Gy9dPq5HYT3S0jk+N69BP8l34r1aQiU/6aUbP6ai7L4zM/M+rkdhPT6bszzZ90M/9yuWvSi4gr59gm4/PlKEvlpkOz/8qVE/7gdTvAhQID/lPbc9a9qxvvjVaj/RNEc+/tR4P/ypUT/Ud1S+mqoeP0ye+r3sGwK/OPhRP8F3hr5aZDs/XI8CP7sbeL6TBfY+H5clPVl7Er+hs1E/rGMjPf7UeD9cjwI/Wsb+vMqhMT+5qRm94rSlvLr7fT9TMf09AisHP3E9Cj/euVG+yppQP6/3mT2xgO2+8q9LP5B0xz5Eiyw/cT0KP1o34T1p2i8/CEA4PqtGsj7Il0w/Ftv6PgIrBz/pJrE+zYqCvWnTTj8n05U+gTRwPMffPz/cbSk/RIssP+kmsT6Kelu9FfMJP/LnSTzvfWO9ExdrP+CpyD4CKwc/cT0KP9XZVj1QohY/XBHcvQWt9D6XkVg/qjxyvkSLLD9xPQo/49CnPU9hGz/xeQc+f3boPhehOz+isgE/AisHP+kmsT6JfUA+ixAoP0ksTTyoETI/ZPgxP1OlOT5Eiyw/6SaxPnnjTD35pDg/K4yUvfFRzz5fkmE/JA56vvT9lD7D9Ug/BNUyPaFkQz9ljh4+1BmxPnfdSz/CCf4+WDkUP8P1SD8Yj5k+cF1EP4c6hr1UcD8/Xm8nP+Sb6b30/ZQ+vHTTPklNlj4YHU8/N7clPpc2Nz9IvyI/phWUPlg5FD+8dNM+NRlnvR7YQj+4YFs9IhQFvl1jLD9kTzo/Gy9dPg4tsj4HGyE9mXFcP1xm7LwNYQY/9IlNP1+qkD4zM/M+Di2yPho4aj0m2UE/hP89PhPqwj4/oBs/u2AyPxsvXT6uR2E9FZscPqFyWz8UNdM9pj4kPy0+Gz9ufvA+MzPzPq5HYT0T6Vg9q0w6PxiItL3Rwzq+4hBtP7Auqb70/ZQ+w/VIP1Tq0DsWbh0/g6jrPaJeor40wWc/HbSQPlg5FD/D9Ug//nlJvk0NKD+v4BS+EikCv1eQTD+QSqS+9P2UPrx00z7wLHm+uC4LP3febD1KFxm/d1VMP838lD1YORQ/vHTTPlNLYr1EnTE/z1lovSpChj0Ck2g/zlDTvlpkOz/8qVE/Fw4QvaWgFz9oQxg+85oZPgu1NT9OMTA//tR4P/ypUT+vyEQ+ic4YP7Ozpb0ZKkA/R2kfP/0pYr5aZDs/XI8CP/5XWT7To/0+BAD/PTN+Qj8sYBc/03mKPv7UeD9cjwI/QQo0PKb4TD/csF498/SSvqcPcD96TUi+Gy9dPg4tsj4uWDw+dKg2P5UoHLyodBc/A4EtP5KM374zM/M+Di2yPs/xhb0j5WM/ewocvm8fVb5caTc/VHYqvxsvXT6uR2E9RT3cPfKUTT87eV2+Y2h4PsOYID//cD2/MzPzPq5HYT0A2MU9bM08P/BUlL3MV1Q/zdP8PjSohb4CKwc/cT0KP8ExgD2QZxc/SLGAPR/XMz8w+Qc/nobyPkSLLD9xPQo/F9udPmH6Fz/9SJ28LyhmP2wn4D5/Dcs7AisHP+kmsT6HcYw+CynlPviz7T2pmlc/cYrkPqLUmj5Eiyw/6SaxPrrMo7xtfRs/xAiiPT+VDz7x5yA/StlDPwIrBz9xPQo/jBipPS4yPD+LgDS9OFs/P83GKD+Ng6Y9RIssP3E9Cj8i3hk+2hoEP4grYj6KHhA/0YkDP3W4JT8CKwc/6SaxPgBygT6azyQ/Bw7IPZxzST+LNgE/G721PkSLLD/pJrE+yJBavYlGVT8YfpE967ycvo/Ccj+/7qu9WmQ7P/ypUT+VtFI+Kq5TPymnvz3XQCg/b+tAP5pCPjz+1Hg//KlRP/yC7bzTr3I//R9WvnQLWTs6cTw/0EYtv1pkOz9cjwI/aKhrPnQXcT91Cz++nEkFP2qCJj+dlA2//tR4P1yPAj+/9q29ydYuP9CXJ70ifQa+9etuPw8jq770/ZQ+w/VIP420hL1POg4/xsA/PoN4iDseEBs/GLFLP1g5FD/D9Ug/dvlJPspMJz8s0oa96WVFPxEWHD826zu+9P2UPrx00z6Pml4+ULAGP6Q9Jj5IbkA/NuAOP8frsz5YORQ/vHTTPgMfwz1wJCU/Aw5tPdvBRz8qvx0/s/HavRsvXT4OLbI+JW9tPJXoPj/MQBQ7niKmPsS2QT+QSxG/MzPzPg4tsj4UwTk+bf0hP9+wib3fJDc/uCATP25yy74bL10+rkdhPQgRzj2SwTs/2pX7vSTRBT/WPR0/UVcXvzMz8z6uR2E9SKlwPFN+Vz+6z7W9p0mlPu5JYD8TT7e+9P2UPsP1SD/emIM83RRXP5aohz30CK0+2d5mP3XViT5YORQ/w/VIP9WcOj58OGo/GNu4vbHRJz87RTo/RuxOvvT9lD68dNM+XAU8PgbPaT84nYQ9YAYqPyLYOz9niRI+WDkUP7x00z7rhgg9mJIuPzZbIj4fQs4+7bEuP78lHD9aZDs//KlRP6OhcTw+nj4/9jUQvfd41z7Zq2A/VAFrvv7UeD/8qVE/ZbWBPvTZPT+svww+Y7REP7yBFD/QZ4o+WmQ7P1yPAj8pY3A+muVNPxqkZr0jP0Y/qqwdP9A3FL7+1Hg/XI8CP2pWNT6jrGA/kzycvbdU3j7ZWmY/e3wrPfT9lD7D9Ug/jkF/va4Mfz/oJcy9HGKcvk2kcz//aPm8WDkUP8P1SD+udxg+CkpqPwJTWT7Mgpw+lJhDP/RxET/0/ZQ+vHTTPj9eub0LVYQ/WF5BPrllHb5EllA/7xoPP1g5FD+8dNM+P1mKvOEqKz+g5YE9k1C7PXzATT8ggxY/Gy9dPg4tsj6hTgo+Zd84P5ubnr2hDDI/h5Y3P0lYNr0zM/M+Di2yPj28Dz47Owk/QKVuPosA9D6cfhs/sLQiPxsvXT6uR2E9A6uVPr/vFj9Fybw95zlBP5rhEj97y6I+MzPzPq5HYT3Mepk9Uk0WP5NqVD3eCwA/LSpdPxGvcD1aZDs//KlRP+U/RTyHFRQ/oH69vbo5hD4U81c/pBbxvv7UeD/8qVE/ysdsPrXuCD948YS8gU4zPwiTND8uJd+9WmQ7P1yPAj9jXiw+6rYGPyR4JL5lmhI/JYk1PySa0r7+1Hg/XI8CP1QldL1xI00/hIIwvX6skr4ZdUc/M70OvxsvXT4OLbI+L770PWo0Qz+AuS28+5nvPhgWRz9e7da+MzPzPg4tsj7TKcK8XdZYP1zPdr5Csws9KfkpP9Y6P78bL10+rkdhPTIjHz5W504/U4pVvia31z7l/iI/V1UlvzMz8z6uR2E9p931vHB2Mj/UayC9KTegvsWfZz/f55M+Gy9dPg4tsj7eRjc+5CFGPxJGFb2ZhSs/xCI0P/s7cj4zM/M+Di2yPv/EB718wxU/ElVOPhxa8byUmS0/xP47PxsvXT6uR2E9UxE0PvBuKT+CHlE+WaziPlbyGj/RWyk/MzPzPq5HYT0BZCW9W/UUP/TfXj0weLE91IF5P9RIUz70/ZQ+w/VIP80KAL2hOgc/HDGdvbNx7j2+6HY/fMRyvlg5FD/D9Ug/WN3mPe/kIT8uPIU9I8L6PhOmWz+qhB4+9P2UPrx00z7yifk9NSoUP+hkh71WoAE/XEVaPzwcBL5YORQ/vHTTPtVIaz2SWiQ/FS6qveut9T4WaF8/wzK5vVpkOz/8qVE/gO+jvTPKFj9rQU49T+xGvlyMUT9gZAo//tR4P/ypUT+OD1Q+YtUWP7GSkT3Vey4/Sd0oPykwoj5aZDs/XI8CPzOLjj0DRQk/vnBRPiD3vD7JZCw/4fojP/7UeD9cjwI/THwQPvn+Jj8A/AI+1GolP9bHND+NNZQ+AisHP3E9Cj+NWZA9QAYoP3pCorxqFP0+DMJWP1pUab5Eiyw/cT0KPzgDmj4Vegs/TzpTPQOGRz+1RiA/nwvFPAIrBz/pJrE+67ZrPlyBDD9368S9WT4wPyV2Kz/8eo6+RIssP+kmsT5H52s9pNhSP+nKJT2T3ZI+7qx0P7RFhb0CKwc/cT0KP0+Dlb1mVC0/LSbDvQaZtL0+sGU/VIndvkSLLD9xPQo/WFh5PnKBNz8+rQ2+r1ERP+xoPz90arC+AisHP+kmsT69Oec9NP0RP4dZjL6vMK8+yWs+P7f6Er9Eiyw/6SaxPpzOhbyLaAs/j3qDPRyP97t3qn8/vOZOvVpkOz/8qVE/QKXzPc+fOT/fDgI+4OSxPpMobj8pqfA9/tR4P/ypUT+Y0bg9T0f5Pi5ZKb6eV40+XxFZP3C3575aZDs/XI8CP0D1Zj7r2io/LQ/Svai2/j41T04/dVmkvv7UeD9cjwI/+FM+PiNBLD9BGvs8UkssP87RDD8LJf0+WmQ7P/ypUT+4pnk8PE0TP+YAGT2pNPu8tqU5P1MYMD/+1Hg//KlRP3beRj52LzU/sNR4PgAP8T48LQU/b2g2P1pkOz9cjwI/UifBPI87HD+isX8+SsvxPd/zEz/st04//tR4P1yPAj9tO1++Z2hHP/zssTweYTW/y5ksPylpVb4CKwc/cT0KP+nFCT39ljs/OcwUPgCAcD7WKGw/8dacPkSLLD9xPQo/YjapvQ/tND/0AIK+TUg2vXICKz+2KT6/AisHP+kmsT63ES0+pRspP05zBb6HQAg/AWIxP0gN+b5Eiyw/6SaxPog4Ab6a3Ec/DxAPvq1ed75ndz4/B3sfvwIrBz9xPQo/HuG4vDykRj/MNWk96L4ZPiuFfD/yv4g9RIssP3E9Cj/N7rA9bGNQPybjgL7Nmso+/pguP2RyHb8CKwc/6SaxPsqTQj4OK08/K6NhvQT8Jj/27jk/fgZevkSLLD/pJrE+kwfrPahuMz82bT4+9+yQPcOvLD9jHTw/9P2UPsP1SD+aNEM8wdE0P2GhmT3fN5K+PUZSP1jK/D5YORQ/w/VIP+lkq7skRDs/gymYPhVhy70iHC4/2/E5P/T9lD68dNM+T1fdvT2nPD+Atj4+7hGvvoqXQT9V0A4/WDkUP7x00z5htmI8yXwvPxKpx7xnIqY+iaJxPxIufL0CKwc/cT0KP2x/m7v6LTI/+m0fPmmcVj4RuUs/BXIRP0SLLD9xPQo/68pVPr+lOT9VZ4u7We4vP67yOT/PqTA8AisHP+kmsT6Kw0I+8FY8P+IHND4gzR0/lgQxP/HdwD5Eiyw/6SaxPs+u0z2jNkE/yD/cvebUBT8zOVg/x07svVpkOz/8qVE/vq77vZs6Nj8e1lk7+6PpvjxlUD/d9bc+/tR4P/ypUT9vT2Y++BNlP5riDz4GGhw/dzwjPzAE8T5aZDs/XI8CP+err7rwF1o/67SAPohUCj6aBCo/Mj08P/7UeD9cjwI//czRPL9LVT9Cawi7CQCnPjpIXj9xW78+AisHP3E9Cj8WesW9JDtFP65Tyz0r+oa+3x4oP7PgND9Eiyw/cT0KP5jdEj70QE0/9BwPPglHDT/gqyc/xyUEPwIrBz/pJrE+bDevPFkwPT946HY+cYp3Pv1tIT+nzTw/RIssP+kmsT4Guha+lN08PwdiCb1aOj2/m7kkP0S+Sz70/ZQ+w/VIP3PltTzMIUo/Y4GNPKbCDr5I8lg/pCIDP1g5FD/D9Ug/eVRRvlcyMj+lBCE+zLj5vgOyKD8qlhI/9P2UPrx00z4Odw+9j3Y/P1MNVT5ag8C9VccvP9yMOD9YORQ/vHTTPjXox70910E/8O6JPXzAT79nehU/w26zvAIrBz9xPQo/NUW5PKMbKT/eisS8tm2rvmmAQD+CXhG/RIssP3E9Cj9U+Fu+8Oc5P/sAsr0Azye/QFEgPyUZ2L4CKwc/6SaxPie3wb1WLCE/Uok2vroFsb5ywCQ/b88uv0SLLD/pJrE+CIPNPRtUGj/UOWm+7o1AvPzKJz/VUUG/WmQ7P/ypUT/CO5Y8F9kWP6Yalb3udqC+djJaPyVf1r7+1Hg//KlRP4uCir2+1SI/bSGivjwWer6Bhis/43Uzv1pkOz9cjwI/UTsZvrpaHz9ZliW+vr7rvrRRQz96UOi+/tR4P1yPAj89Evc51dMgP+K+f7vqXZm+6GNsPxvGdb4CKwc/cT0KP981+L3BBhU/Gx7mPYb6G7+C70c/r2wMPkSLLD9xPQo/4e4EvqmLIz+xnA++hK68vt26UD+doOS+AisHP+kmsT6twoC+lb4XPzt1xLxIOBq/G8ZGP3ddPb5Eiyw/6SaxPkENuz1nykE/e3RIPhQ2OL0L9do+gx9nPxsvXT4OLbI+9CeePOGGJD9xdYw9glPtvvXaID+D8B8/MzPzPg4tsj4HUqq9YPVNPz3Ulj7DVqa+ztAEP61uSj8bL10+rkdhPaXqHr7ZsTA/uG4rPlkOEb/8txg/UIERPzMz8z6uR2E9FbogvUB2PT+ATsq9HIcoPkg7UT+GXA2/AisHP3E9Cj+y4Ia90scaP4Ry9j1oWRm7iiw0PxrcNT9Eiyw/cT0KPzVcdD64dCg/wCyFvX4CUj+mxg4/5GwBvgIrBz/pJrE+YhpZPkrGBT8iyh0+WtQ+P31gDD9TDsI+RIssP+kmsT5moRA8P25kP2Su473TxWG+eKZ3Px1w/730/ZQ+w/VIPysxGT5CnkE/parpOxVRST7TTnQ/TFxmPlg5FD/D9Ug/bc4ZvnsEYT9c3589H7XAvg2HYD/F1Jg+9P2UPrx00z6AdRq8fjQ+PzUUST5ICrW99VpZPwBYBT9YORQ/vHTTPn6RCz5M8Ck/8lucurWAYT7RGnE/DQWCPhsvXT4OLbI+flm1vem6RT8MgQK+kpXyvrFTXj+HZRW+MzPzPg4tsj5gn0C8GKIvP+Fjhj6Js4K9rLpBPyyMJj8bL10+rkdhPTNIcr60bEs/bX8LPkYs/r65Y0M/ObzTPjMz8z6uR2E9jXstvbHFST+T7AC+WNEYPm7ZGD+gxkm/9P2UPsP1SD+8ETK9TqEZPxk/WD12J1A+AYJaP8ae9T5YORQ/w/VIP2m8cz6cGBs//z/+vfTdUz+7sPU+rxiVvvT9lD68dNM+3ZZyPnDo1T5ncV89+kNbP1UV/z4/Fgo+WDkUP7x00z6dvey9rFNaP3UiBL7MXuu+jgNhP5PrAb4bL10+Di2yPhYzIT4QaUc/qGUGvpt34z7vuGI/SG0KvjMz8z4OLbI+kaznvU0okD/B5TQ++OlDvpWnTD9AyRE/Gy9dPq5HYT2duyM+/7KGP46iMj4bt70+CzRCP4UyCT8zM/M+rkdhPZvgYj0kogI/WhkMvYB2Gj8dOks/MyCbvfT9lD7D9Ug/xg2zPcPoET+TLTq+JHgOP2jLEz+D9Bi/WDkUP8P1SD98X2g+nvwKP5lvRjvJ+Eg/FQYeP2GNUz30/ZQ+vHTTPhyXhD49Qxo/fg0Uvjd6SD8Z/Q8/E9OHvlg5FD+8dNM+UTE7PiUjOD8mA9m61f4OP1fjPj/sAro+WmQ7P/ypUT/Q64q76pIpPyUOhL3QtKC+EjlxP3LH7j3+1Hg//KlRP8uo5T31OU0/ib9VPvPJgD7yLSs/2CAzP1pkOz9cjwI/lWiZvbupPj98ahU+wmZevp3rQD/40x4//tR4P1yPAj/IkcU70pFVP5yPr72Yaok+8DZHP3RbEb9aZDs//KlRP42zrD0Jn0o/L0JsPVoLHj8FvUg/2YOBPf7UeD/8qVE/gzsqPpZKXz8CWzG+SGgZP8JOIz++pve+WmQ7P1yPAj+7aHo+zVdUP0IV9LzN/EI/968gPwa0JL7+1Hg/XI8CPxmymrszsw4/xocIvv0uEj50xXQ/4vSCvhsvXT4OLbI+BqO4vX/CQT8uMhg9CS7BvTuveD/pB18+MzPzPg4tsj4kGoY+YXb6PnUGljlr2B8/0ilHP+z5jj0bL10+rkdhPVa4ND59SjA/Vd8uPvxt+T7Nyko/pDq8PjMz8z6uR2E91ltDPp0aRD8PHLQ9eci1PkQTSD+bUQM/9P2UPsP1SD9LLZc8v/pKPzf5R73eZH6+3PF2P1CUtD1YORQ/w/VIP6x6Kz1YqEY/jhiNPjKfhzyQGDY/6eIzP/T9lD68dNM+gZcFvnqITT/IJA4+4dO+vgLiSz8A1vM+WDkUP7x00z4mXU88T+NtP5osBj6jIey+i7pJP1rT0D4bL10+Di2yPggtPD5GBUg/Em06vUzD9z7fsCw/v7YOvzMz8z4OLbI+BRFXvsaHXj+Dqq29cscqv8NiIj97A8i+Gy9dPq5HYT0+Zx+9vak4P5DOhb6gW0q+2EcVP/q4Sb8zM/M+rkdhPWIz6rydkHI/tr/LvE3fSj0HTX4/0pvUPRsvXT4OLbI+3QSZPYRfVT+IcBa+pVesPiN2aD88QX++MzPzPg4tsj7Mnwg+EqdmP+Pr5T0tzN8+7ghWP+W/qT4bL10+rkdhPadocj75dUk/BSogvMmeGj+FvEo/0JG3PTMz8z6uR2E99jknvYghJj8Or1w+vGVOPZpOGz9rGUs/Gy9dPg4tsj5vDTQ9h6ktP2zzJT0OON0+TpdVP6NGrz4zM/M+Di2yPu8SGj4csRg/JsudPntA9z7UeBM/S9UoPxsvXT6uR2E9yORwPhw5ID8YZAg+NGAyP5afHz8kiLU+MzPzPq5HYT3X6b+8B7JSPxYvNDzBJRE+2v98P3UraL30/ZQ+w/VIP8BxnL0tH0U/Yi8mvjcpMb14k1E/W5kSv1g5FD/D9Ug/r9YvPlt9WD9ZP0e90aoWPzcCSz+jIyG+9P2UPrx00z4TNvM9gupKPylCY77VQ+Y+dSo/PzHj+r5YORQ/vHTTPuTlWD1oZ1Q/or7hPXQlmL68hD0/+18aPxsvXT4OLbI+SlIDPWgrRT+slta8ZjLyvorKYD/SiJO9MzPzPg4tsj46Zdy9Vu9pP6INCj79rgC/olBAP+oC2z4bL10+rkdhPYSXA75Ws1o/H0LSunZkGb8uvEw/yQ0YPTMz8z6uR2E9OvemPcXTcT9svwK+vxQ4P95IFj/far6+9P2UPsP1SD9aQWC9CU5BP04UArpCuxa+KqNRP8QDDj9YORQ/w/VIP9sdjj4Jm18/bbKoPcmeUT/qQO4+SBisPvT9lD68dNM+w68QPk0VLz+OllY+KWwMP9X3/z7skis/WDkUP7x00z6DzsY8q2MOP7fWEj6xZNg+NmgcP7NdKz/0/ZQ+w/VIP+/wwjxTXyU/+RKIu04RET/VzlI/f27lvFg5FD/D9Ug/BwFYPjvRGT84OhI+MClCP05aDz/wu6o+9P2UPrx00z5UhVc+48wwP9iim7us000/ATAYP9QZTbxYORQ/vHTTPoYWnzwMiE8/XfVTvYI/174MeWc/IJaaPVpkOz/8qVE/En0MPhETYz9XiIY9xbF1PnUUOz8LmSM//tR4P/ypUT/YP/a9k6l5P97dtD3Dc/O+VrlBP4ux5T5aZDs/XI8CP6NqIbtMmoY/crBSPocK771zYy8/IBI4P/7UeD9cjwI/nZeOPOUUST94qqg90S5Jvpb2ej80G5w8WmQ7P/ypUT+IZ3w+FKxeP5Ghcr1mC/4+G9xGP1yOxr7+1Hg//KlRP0RjEr78m0E/XVg1vggbsL56FUg/1jkFv1pkOz9cjwI/omKwPSszVz//KqO+dT3iPWihMD8zIje//tR4P1yPAj8ph0w+uZwXP2YYpT3rE0E/B4EnP6TqYT30/ZQ+w/VIP9SsUD32khs/M0yVvdWssD4fQ0k/dT8Dv1g5FD/D9Ug/lm+7PneaEz/OG6W9uxhLP+n1DT95m4C+9P2UPrx00z45g14+tZAXPzPAb75kCRM/4esYP45JD79YORQ/vHTTPsC9Rz2NfjU/TBVEPjArTb6zWyU/DJQ8P/T9lD7D9Ug/wFCNOrNLMD9p5oA9v5Pkvo9FTj95Qsc+WDkUP8P1SD8Yxru9mCk+P6lveT69+LO+E8QxP9S9ID/0/ZQ+vHTTPtu3Dr6+9jg/I5vrPfNEA78EAkY/SsK+Plg5FD+8dNM+M2ySPWXmYj8oZ8I9EjtHP1tFDD8SEJ0+9P2UPsP1SD/pP2k8vbCCP1rXaLsbFQ8/ToE5P/hozr5YORQ/w/VIP7/8cT47L2k/BvBuusaFWz/bLwA/sdrxvfT9lD68dNM+pFo3PijVhT/Di8u9h9JAP6efBz8Cnse+WDkUP7x00z6arPe9XdcnP3g0xD1BKDy+1sVpP6FDuj4bL10+Di2yPrA8oL0TDBE/i08bvtR8Mb1B1WU/bWjgvjMz8z4OLbI+hcImPmBbIz9oPBQ+WToMPyD2RT8RgaM+Gy9dPq5HYT16elI+FZAMP79a0r3nux8/7ypDP1TBL74zM/M+rkdhPT2iGTzTs0E/hCAcvRmn+j6Ya0k//XLAvhsvXT4OLbI+i892vPNJWD8+0x++BINoPlLjCz+sXk6/MzPzPg4tsj7vbCs+LgpIPxkfkb2WqUA/0uEcP6m+dr4bL10+rkdhPdNlEj5OoF4/qVpBvnIyIz+aqRE/TfwEvzMz8z6uR2E9BOvHvcBkdz+LHfo9twPQvTaKZj/tb9g+WmQ7P/ypUT9EEYa9b4NfP8r5y700n4i6riV1Pwl/k77+1Hg//KlRP4/aJT4bp4c/2JojPjkRCT8FOEY/wresPlpkOz9cjwI/bsdGPuZsdz9Jw329G8UbP7qfST/vHse9/tR4P1yPAj+Q27A9JwRJP4iuNz7xvuw+4tZFP8mP3j70/ZQ+w/VIPwIv4bxWn0Y/PsknPLMDyz1O4Ho/I8cwvlg5FD/D9Ug/feiJPpUnTT9tNWY9qWY8P61MLT+Qvzg89P2UPrx00z5RPR8+xcJKPzFJ572rOg8/xfg+PwLyuL5YORQ/vHTTPvJDVL3RMS0/FihNvXFbJr9yN0E/xe+3PVpkOz/8qVE/3ZrWPbIPQj9CRaw9tJDGPaqWNj8jtjE//tR4P/ypUT9OxlS+eVM7P4QVBz5RVxe/dcYkP2vY+D5aZDs/XI8CP4ufUb1aMVA/FUGIPgpUTb7v6Bs/inNEP/7UeD9cjwI/YBi7vb3eIz8mTpc8MBRCvqGsdz/xiyu+WmQ7P/ypUT8W4Nc9SMA7PwVHTD4nc9Y+9spRP/9ByD7+1Hg//KlRP6VH7T2OuNo+arpTvvrrxj7Cp0A/mx0Iv1pkOz9cjwI/BxCgPtI9BT9P6dK8rrc0P+BcMD/UcSi+/tR4P1yPAj/X03k9xuVdP16c3j1fiW+9+fnvPpGkYT9aZDs//KlRP7PBbr3P3Dk/Lv0EPV3tKr+nqP8+V1kNP/7UeD/8qVE/+RJivdytPD9SvZQ+wDBCvigh9z6z4lo/WmQ7P1yPAj8hqjK+5aQYP8FrWz688Pq+HX8BP4m5NT/+1Hg/XI8CP9szDz4ZdT0/MwbkPXAqVj57RRA/y5VMPwIrBz9xPQo/weAjPSxzHj8HE5W8FYvUvmcYXj9/Oow+RIssP3E9Cj/rywy9yVo1P3iCez5SxF2+Ni0WP9vFRz8CKwc/6SaxPqVuCb7cWBY/+7ntPeTrCr8gZSs/KtkBP0SLLD/pJrE+H+2gPVcVQD/xMgs+cDOHPmepcz+3wR8+WmQ7P/ypUT+xrwi+lsUZP7X0UD1wYLq+yyRtP7xbxr3+1Hg//KlRP/rSQD5sPh8/NGENvmae6D7hG0o/cEjTvlpkOz9cjwI/OprCvFXd8T73VmS+dZt9PaEbTz/vohW//tR4P1yPAj81dBG+ODAwPyhrtrsqaAu/vS9IP8hEmz4CKwc/cT0KP+Gvyj30RjI/rXVPvQ39xD6Tn2g/4fMlPkSLLD9xPQo/JBC/vflAIz8ImII+4qDovShWLj/vMTk/AisHP+kmsT4URBc+tVclP/4FVz717Mc+UCwtP5jbHz9Eiyw/6SaxPinsWD3Afxk/5UxtvWmYlD4h3HQ/5NH2vFpkOz/8qVE/6I31u6QIOj/wZCs9DkUAPlYmdj8GYHo+/tR4P/ypUT97h1k+XKz2PrtzHj1rog4/vfVQP/RQHD5aZDs/XI8CPwKgGz4S3xs/ZMkNPre46D6xWlM/xi2rPv7UeD9cjwI/va6UvWo5ST9Rsti9NsbhvtibZD/cQ7i99P2UPsP1SD+mY+M9Sx8uP8F7YDyCm/M9zlJzP6gAkz5YORQ/w/VIP7I9Xb7MpkU/w7rqPb8J9L6hrEs/eHW/PvT9lD68dNM+ANIEvayMKj9Gvm8+Mhfsvfj8ST9efBo/WDkUP7x00z4hCQU8nsAzP4DICz3aJT4+LIx7P3ADiDobL10+Di2yPiEjTj3J8Vg/5pcOPiSPkD6Vk2s/LsmKPjMz8z4OLbI+r4ZFPviIHD93FSS9CQsJP66TVT/SDwe+Gy9dPq5HYT3lvnA+I7pBP9BAhT1R/xY/TENOPw9gXT0zM/M+rkdhPbIXRr0OnFo/XSKcPZbUyD1EE00/dikXP1pkOz/8qVE/NfyxvCE9bz8yS0y9+QWcPof9bD87SWW+/tR4P/ypUT9tK+Y97l17P3qq4T1xNCM/3VgtP7QovD5aZDs/XI8CPxxcDj6B/4c/7XWCvHOtOT/TOTA/3JkEPP7UeD9cjwI/jKQ3vBtiQD911RI9Xw8PPhvUdD/rY4M+WmQ7P/ypUT8q2lM9GR8wP1N5nr0Gbas+tLhvP/gX173+1Hg//KlRP8AXAD7d7TI/KY/kPUq97D6i+VM/Ml+iPlpkOz9cjwI/k4hAPtuqIj8LOdW6+SAUPzSqTz8NSK09/tR4P1yPAj+nRg+90g9XP3BqpL0w0xW/qZVOP609oj0CKwc/cT0KP6S+AD4YZoA/g751vTwoKT++vjc/WNdgPkSLLD9xPQo/1leHvdNodz9gJCo+DmUovtl0Hj8CnEQ/AisHP+kmsT7GyME9mJKQP/fpPj4lSZY+5G0SP+kURD9Eiyw/6SaxPl8Mf70vORE/WHKpPJXQ/7yHTHE/9EGqPgIrBz9xPQo/xRv8PE1bID+6Uym+MZnBPt9bQD8cbwq/RIssP3E9Cj8mSxY+RHUbP6g7AD5+kBs/XE4vP03yzT4CKwc/6SaxPreRdT5ilyo/chl5vUKYRT9UWCI/FN46vUSLLD/pJrE+An2cPWznKT9qlro9RP7LPlDGXz/KO44+AisHP3E9Cj8duME9e6IJP9Y56b2nGeA+z/RZP2v/k75Eiyw/cT0KPwglrD4GUzI/kcbpPXhGNz80pCs/QmpHPgIrBz/pJrE+z3O1PhUOEj+vCbq9/qQ8P8PLKT8FyAW+RIssP+kmsT7iCsy8nYVRPxBHBL4KAty+6NhdP/3ngb4CKwc/cT0KP6Qn6T0lqEw/QgToPCHGrD0pCG8/eyOyPkSLLD9xPQo/2odIvnwWfT9XUa880ekPv/kWTj8K/UE+AisHP+kmsT6vymm9BTl4P8MxNz7XsXK+E5RMPwVuDT9Eiyw/6SaxPgaDdjysRFM/wwGgPR7QXL5TawM/76RUPxsvXT4OLbI+VDW2vYzONz/Wvho9Eb8tvzzI7j7WPBE/MzPzPg4tsj4gKzq9PvpOP6qzbz4M2BO+GAwLP5q+Uz8bL10+rkdhPaINGb4ehDM/fmJGPhFu1b7F2As/bPw5PzMz8z6uR2E9ROvSPfNyKT/CsDQ8nugOPjnUcj/Tg5E+Gy9dPg4tsj7bj+u81X5CP7jkGb2hYIG+VAZ1P7cCET4zM/M+Di2yPtKcHz3vCy0/EgA9PvHgcz2cZVg/N+0HPxsvXT6uR2E90QC+vdAXRj/YOws+8cFSvr26Xj/6W+U+MzPzPq5HYT2nJYi92gpWPxt6jj2/5TW7PF1zP+vcnj70/ZQ+w/VIP0GcML2a0k8/B49fvl9xkj2KNj4/MVoqv1g5FD/D9Ug/v6t7PsSLYD8UXsI93eU0P6GlLT/IP04+9P2UPrx00z7By4k+g1NaPwudRb6C3jI/SzMhP3/arb5YORQ/vHTTPnFtiD3X/yI/nLcivYaSZr6Ob1I/OOcFvxsvXT4OLbI+86NSvSiVRj8cYSo+daYmvy+hDz/W5QI/MzPzPg4tsj7qFkS+akPnPugLQL4j9Re/bYIUPwDLDr8bL10+rkdhPVB7nr4GNxc/1BiYPN8aVb8tAw0/Mrh2vTMz8z6uR2E9NK4tPf8USD/RIzy9JrsmPzdyPT8Y5ys+AisHP3E9Cj9giLu9888SP9lRoD33wpu+YyEBPyvfTj9Eiyw/cT0KP9/Iez6WZ0U/iLIxPtEcOj8Jb+A+O0wHPwIrBz/pJrE+RDLlPYoiED80cpg+Xb/aPqP/3T5yG0s/RIssP+kmsT4PLZ09ex4pP/zSUb0epYa9FTlzPx8lnL4bL10+Di2yPotGSb20ugE/TGAFPpKf0b7/1GI/OKFePjMz8z4OLbI+3DEmviIUQT9hQV6+EG7HvufXRz+LPvq+Gy9dPq5HYT0DjZO+W7AZP1exEb2CAB2/gSdGPxAPIb4zM/M+rkdhPbxnLr0nNkU/Kp3mvdLBfT0bGGU/8EbivlpkOz/8qVE/fdnYO587VT9PtkI9OuJxPnISeD/5aJM9/tR4P/ypUT8rmRE+inZZP1ZuLb7fTv8+KlZGPzIHx75aZDs/XI8CP+b5Qz4DfGk/0SIXvGW4Gz/VV0o/RHqUvf7UeD9cjwI/xZI3vdvCUz+mXvs8lM2AvfOIcD+KRqw+WmQ7P/ypUT/THOU9Jj48P9bXkb1+sdU+e5toP8YibDz+1Hg//KlRP/+Inz0jy2M/8KZgPhhhkj6NdEY/NjQQP1pkOz9cjwI/mzdwPm5GTD9gnvA9KR0QP8QMPz/42LU+/tR4P1yPAj/v44S6QYNQPw2IMTwRE7E8YVxiP8fh7j5aZDs//KlRPzLAI75eu0Y/HUmIPVeJC7+j6yQ/RVsJP/7UeD/8qVE/e754PfR8UD9RbT8+vu+LPl3WMz8VOSg/WmQ7P1yPAj+YDcm9EbVGP195eD6zsNO9vwUpP4VwPj/+1Hg/XI8CP1ISBz3i/xU/vmmsPMspkD7QyGA/8xzGPlpkOz/8qVE/4TpIPruWGj/Wt+e9MkA8P8jJKT/Phg6+/tR4P/ypUT+P0TY+AF0VP1sdSj4C7Ac/mGslP+lYDD9aZDs/XI8CP+6jrj7Z8xk/cGiBPYXJRj8amBQ/RQ97Pv7UeD9cjwI/e8KNPFG3ND94hwq91RyiPihRXj8zW8M+WmQ7P/ypUT85iS8+HOhePx6g973YlF0/5TvtPqqiQr7+1Hg//KlRP6ZpFT43IUU/J2pGPtKPBj9XYAU/kCksP1pkOz9cjwI/SJ2ZPgJSbz/rd9o95URLP/XU6T79aM0+/tR4P1yPAj88qEM9Boc7P85nsT1W8ig/LIoIP0N2Bz9aZDs//KlRP6cnWz2cwFs/8hjcvNO2SD/EbBo/vNAVvv7UeD/8qVE/dVxsPpHGOT8JW8Q9smdWP7cn+j6CgXo+WmQ7P1yPAj9PPHI+JwBaPwVMkLxW7V0/0K7+PhxzBL3+1Hg/XI8CP/zU771pG0g/LcPOO1Vw87484VE/vFmjvgIrBz9xPQo/Wg0DPYbvRT+4Bh09/Db4PZI6dz9X/Wq+RIssP3E9Cj/q1Ki9y+NKP3nPHr7is8697qZKPzZGGr8CKwc/6SaxPr+GiD3ot0g/ygf8vYwTiz4fg00/++IHv0SLLD/pJrE+3kjQvADicT8kn8q9ohKJPhQrPT/zSB6/WmQ7P/ypUT8RnxO9ixhNP1FboT0F3FU+8PtHP5KcFj/+1Hg//KlRP967Yj70KW0/VW2svVa3UT/xQAo/1aBFvlpkOz9cjwI/Nt1XPoBgSD8gjb89LCtNP3qwCz/Bt3o+/tR4P1yPAj9Ihze7cXURP0VehbwsmXA+kNF3PwOYsz1aZDs//KlRP3zLjj1ajw8/Ptg2vn0l3D4FaEQ/76zzvv7UeD/8qVE/+eMwPu+BDj8RqX49CuUeP1SPQD8mmWI+WmQ7P1yPAj/UJ3s+15sMP2MEzb3QBzc/SewvP+PfA77+1Hg/XI8CP513TDzIvyk/0s3UPXPBlL7OQmo/RjCPPhsvXT4OLbI+btGrPGR8RD9Feye9dc2Nvq6Acz8zdAu+MzPzPg4tsj4gsji+9gU1P5mivT10gfu+4o1aP0zrMD4bL10+rkdhPWz/L76Swk8/ttFVvS0G975dRF4/4xDtvTMz8z6uR2E9J9o2PE0y+T5W7PI87+gPPw/zSD95WIU+WmQ7P/ypUT/Y6qU8TqEaPxrf2b0bWgE/5I0hP++tFr/+1Hg//KlRPzsMUj4XEww/RpEuPeYHUj/syw4/oIIAPlpkOz9cjwI/9FtbPj8bKj+NUb+9+HNQPwXJCT/QqF6+/tR4P1yPAj8Qljs87QxeP1X7KL079Im+/jV0Py4CBz4bL10+Di2yPsNhEj7DEVs/5pRaPXFCdT7oYVo/jl3tPjMz8z4OLbI+boi6vSZDTj+mVs89EjqavnxlWT/eEN4+Gy9dPq5HYT2skCU9/EdLP2KPSD63br48hBdJP9dPHj8zM/M+rkdhPWzUgb0bkD8/Qy7YvcoBR7xmr2w/kwDDvgIrBz9xPQo/wBJdvOdKXz+ZlUY8Dm8GPlszfT+qnom9RIssP3E9Cj8MAOk9/qM+P5IEOb6jEM4+PlVTP/yRyr4CKwc/6SaxPhCZJz7KXl4/LgiBvRwuAT+G71c/4no8vkSLLD/pJrE+GbGuvRUtHj98hCO7As8Gv5YPKT9CCwk/Gy9dPg4tsj6F/a48/W44P+g0FL1Ub1I+A2thP5+t2j4zM/M+Di2yPlQJE70N4BE/e5sdPnGeMj1JSCk/Lrc/PxsvXT6uR2E90OuQPfUhLD+nOPY9sy3BPgjbKT8wZSU/MzPzPq5HYT3/xru8cg1DP4Mymr2uFhu+Tcl8P3SuNz1aZDs//KlRP19yIj5r1Bo/gwyKvS47uT4KGG4/KV6DPf7UeD/8qVE/WggMvXDFYT8qiDw+63jzvF6NWT8BuAY/WmQ7P1yPAj8p6RY+aYw5PyqbRD70MJo+e+NNPy8oAz/+1Hg/XI8CP8dPxb22+C0/jobSvIaTe76ND2s/BxWfvvT9lD7D9Ug/Gt6XPaOEUD/XajM9rN9+PvkQdj8xnvO9WDkUP8P1SD8jUVK74stFP5Migr6q/cY9Z79IP3PmHL/0/ZQ+vHTTPqxNKz7PV2g/nxk9vvxDzj4FD0c/ti/3vlg5FD+8dNM+p+R4u/alHT9/wIO9cwuZPjLGWz/GWdW+Gy9dPg4tsj68GvM80iwSP16zsj2kouY+0spUPxnSpj4zM/M+Di2yPoC7Kj5L6h0/IN/QvRrkKz+bKy4/bmOWvhsvXT6uR2E9agJNPidxEj95KUs9V2Q9PwdEKz/XXZI9MzPzPq5HYT2z2d29LBxgP7ISFz49pB6+ITZNP2nSEz9aZDs//KlRP6NambzBRlU/QqGqvbM2Iz54unc/rRFIvv7UeD/8qVE/10QUPje8QT9trns+NzL4PjznMD8eQwk/WmQ7P1yPAj9cBnA+zOY2P6KxdDw9nS8/66Q4P+pPxD3+1Hg/XI8CP85L2T0EhDI/J2vvPeBEdT3Qry4/Q4I6PwIrBz9xPQo/m2WKvLgaIz96a5W8gnoIv8LLUT8wO1c+RIssP3E9Cj/yUEO9I3c4PwOEgz7CBFu+BLojPyAHPT8CKwc/6SaxPtfGLr7YDSk/BEr5PcanC7+rxDI/MUXtPkSLLD/pJrE+T1LSPcOvMD9hLfC9dZYuPwt/MD8273m+9P2UPsP1SD/Nh5q9XIAQP0CDJj31D2G+s1ZFP5YPGT9YORQ/w/VIPwhplz6PFlA/LcTNPfaUSD99twM/tV2yPvT9lD68dNM+A8rwPSfnLz/LTIQ+L7HgPs5mCz/M+jY/WDkUP7x00z77KCC9/hcsPydqOL29BzW81tRwP+WHrb4CKwc/cT0KPx8sEb6VExY/n9EKvkYdjL6JiU4/tg0Gv0SLLD9xPQo/hpucPTOSHT8HTDS+frOePrW7Uj+tkPO+AisHP+kmsT7noNa8yo0HP46BiL5t9NQ9B5BHP+seHr9Eiyw/6SaxPjFInTwBuGQ/2+dguyi3Vz6WgHg//IvsPQIrBz9xPQo/JmmqPQrCRD9KPfO9W1G8Pq2CaD8pUEy+RIssP3E9Cj8Ja0M+DfthP3gNvD3fcwc/tPBPP9Zgez4CKwc/6SaxPkt7gj4WBUI/TKLAvE0SHz9fX0g/JtsRPUSLLD/pJrE+FuNZPfLxNz/g5gQ+QfclvhuYZD/xBtc+Gy9dPg4tsj58b608+/9PPxf27zsJkIm+P4Z1P53vtj0zM/M+Di2yPjOn5L28Syc/twoxPgJOsr46sFo/SZ7FPhsvXT6uR2E9bx4TvsVZPz8cjk49GZvbvnkDZD9yWxo+MzPzPq5HYT3B7bg9z4pJP8++qb1YX2s+CxJ5Pwamwzz0/ZQ+w/VIPxcO6b23WWY/xAGNvdkfy76aaGo/XVuEPVg5FD/D9Ug/7mDcPdhLcD8W7Sw+edWJPjXlUD929AI/9P2UPrx00z7qmsW9YI2GP5xLOz5AgQq+vZ1TP2fXCz9YORQ/vHTTPvIcKD0eglg/BwD3vdbvhT7nuHE/GM5MvvT9lD7D9Ug/w/4jvVUedz82z9c5KusCPS/pfD8rLxs+WDkUP8P1SD+cTlc+L/5wP+/r7LtjXBI/vgdRPwIepD30/ZQ+vHTTPq9HBD4zzYc/GAnpPe3S3j7s8Fc/7yehPlg5FD+8dNM+xSgwOb2lMj9RRH+9xJllPihecz9Ok1u+AisHP3E9Cj8XJwA7mFNBP8ecwD3feGU+ZtdsP3zbnD5Eiyw/cT0KP1qAOD77UBY/+NiDvYugGD9OsEo/9SEIvgIrBz/pJrE+7FQ6PtX+JD/2Zbw9RPsXP+ebSD9+WDs+RIssP+kmsT46cCG9RughP4lhC72R6ZA9mqZ0PyFXkr70/ZQ+w/VIPx7gdz0+lCk/l9c1PgW+xj772Ew/jBXqPlg5FD/D9Ug/GMBDPuXiAz+IWBK+Ti8ZP+VCNj98Kby+9P2UPrx00z4XCpU+3Y4LP+SujD2A/j4/SNgpP+LXZz1YORQ/vHTTPoohKb0OGSI/bO0jPppqXj3Wt0g/qEkePxsvXT4OLbI+d28kPeWeGT9v6Nm84Y68PnDUbT90BBM9MzPzPg4tsj45Cyc+/cosP789fz6RpgE/+YMsP8C2CT8bL10+rkdhPXlvej7VUCQ/iiaAPci4Lz/2cTM/tEhGPjMz8z6uR2E9Za+YO/5NDj+zh409qExYPjW8HT/8PkI/9P2UPsP1SD/98+I9OLsqP8txprxpU0M/HLUXPx4xhD5YORQ/w/VIP9uDAz5wXxY/iTldPvJ2AD+6nwc/OwovP/T9lD68dNM+XzhwPqrMMj92pwE+2eU6PznvAj/VC+g+WDkUP7x00z40oOO8hacdPx7SLT6ogzY+P7slP+ezPT8bL10+Di2yPq4isr0IA0I/MBszvXFvKb4ur14/ue/tvjMz8z4OLbI+JjF8PobEIj+QAMA9Z6xSPziACz/GiyQ+Gy9dPq5HYT3Wkz8+CSBHP0Qx9b34bTs/x9gUP/Gqtb4zM/M+rkdhPSJMAD2AkDA/io6uPRd7dT3ZGmI/0yLuPvT9lD7D9Ug/PxsZPklhFz8bGYQ9EQq4Pm+yWD/ZGsk+WDkUP8P1SD8A+nY9Jg4yPyM3gD6LyDI+IohHP8YHGj/0/ZQ+vHTTPrfGNj7u3hg/jzNrPsKxvT5whkA/sIwLP1g5FD+8dNM+Sg3wuxqYaz9Amzc9CFSuvrwKaj9o9GC+9P2UPsP1SD+qlP89nxZgP7HsO7uhPbA+WOJUP1cr375YORQ/w/VIP2Cwe72oWoU/c0DXvXHJT748i04/3QsOv/T9lD68dNM+Tr2QPdUzfz+8dhy+uegsPs9MPz/oiCS/WDkUP7x00z6z8MO9S8RBP0x4rL002HC+RftCP7OSGr9aZDs//KlRP2bYBD3Mujk/314LPaI6rT70c20/aHsivv7UeD/8qVE/gPwLPdvDUj8xTGa+sYCLPuRYMD9f9yu/WmQ7P1yPAj+TLSY+XLpKP6dw2r1goBQ/8VY0P7MI0b7+1Hg/XI8CPzgSu7w5PyA/WJ9vvVPWCr8uEBs/kgwVv/T9lD7D9Ug/txLXvSccND8G6eA8SplUv+1dCT9IQxm+WDkUP8P1SD9N+Qi+//wuP2eBKL5qjfO+Bc0hP3GcHL/0/ZQ+vHTTPmEgXb7u2UI/4figvaXTL79Tbx8/RNm/vlg5FD+8dNM+lu07vrIgXD8PPgu9V8ILv7M6Uz+Z5BQ+Gy9dPg4tsj5C5b+6gI07P2kL07zxYLu9SeJ5P/XOST4zM/M+Di2yPloKR75L3EE/BvBSPreLo76vm0c/itwJPxsvXT6uR2E948hJvBlJIT8cXls+ZftAPE+9UD/bKxQ/MzPzPq5HYT2RQZi8P5sHP8UBND2njE2+WB95P1Px5r30/ZQ+w/VIP8ENAT7MsTg/aSX/u5u0QT6HPHM/B9V9vlg5FD/D9Ug/+jvdvfY6+D6dA1O+dYRTvkBQVD+95gS/9P2UPrx00z7X3xU9CDQtP53+g77K+Uo9c9BNP3O1F79YORQ/vHTTPjsIAT06gA8/9JaNPQV+kj5x4HA/bHI5PlpkOz/8qVE/XoUuPccFJz9jdk4+63OOPnY7Uj/zEf8+/tR4P/ypUT9Jf1I+DLIfP5tqXz3fFhg/wrJMP4KAsz1aZDs/XI8CP5HeXT6aNzc/kIU/PgcZFD/Om0A/jE6hPv7UeD9cjwI/iua6PZt7Lj83DAi99BG1PdhLQT9TUCa/Gy9dPg4tsj6cZ5q9lzZRP1ZxrD37tEW/cRciPyw6Uz0zM/M+Di2yPgOTer0SShA/J5B/vnIUY77HABI/s3lKvxsvXT6uR2E91Etpvg4FMz9vVAe+zxcjv9rdEz8QqQK/MzPzPq5HYT0cdxq+xslcP5AMBL26FBi/XkRGP2mfXj4CKwc/cT0KP+WUhj3F0GY/12jUvVwzrj7HtG8/AS2xvUSLLD9xPQo/U2aUvTamPT9RLFI+1t1RvV2DNz8SAjI/AisHP+kmsT5ljhM+Nq1HPwn7CD6Avu0+QPQ2Pz7qBT9Eiyw/6SaxPhX/RL2zsBo/xw/VvEPsFzvnQ38/jPuaPQIrBz9xPQo/38EDvjFXRj8sFa891RJRvq2TaT8OnbU+RIssP3E9Cj+kRhM+miwUP/zF5j2Yut8+XedYP/+Ymj4CKwc/6SaxPhOJgT0Y0z8/jY9lPsJ+kD569FI/eoL7PkSLLD/pJrE+AHolPeSHNj+JyNk9VUlIvh+Hdj+H2z0+Gy9dPg4tsj5LUSI+PJBQP+GjmL1qHTc+VTBoP9Q6w74zM/M+Di2yPjThM74LNzY/H1wOvZ5u+L45H1s/bvM2vhsvXT6uR2E9pLlrvWQ/UD88zVy+nuVkvm+SUD/A9gi/MzPzPq5HYT2hR8k6gQxyP86Qz73gRYu+79JzP9qpDL4bL10+Di2yPuwqvz1rpEw/2QHkPEpearygE3k/4hRsPjMz8z4OLbI+LuVAvhHNgz+Hrwk9YDvuvnaFXj/ZMCs+Gy9dPq5HYT2OxMW9CzJiP4S0Jj42BpK+bx9dP0ey1D4zM/M+rkdhPX9gCz4NDA8/zq7yvIy7yT4T4E0/H9bjvhsvXT4OLbI+7LYUvpe7ED9x9FW8/rMWvxXIOj+hLrK+MzPzPg4tsj51E/I9s/gnP17lqr4ee3s+xBwXP5rYRL8bL10+rkdhPbENJ748qCk/FWqivlnYib4w4hk/w6BAvzMz8z6uR2E9OiA4Pn8MHD+SVKC9brEmP2UEQj9VUCW9Gy9dPg4tsj7N+J89tzMjP3EirjxNZsw+Hl5ePzVAlj4zM/M+Di2yPv8ylD646go/OygKPfzMND+n7C4/4aw9PhsvXT6uR2E9LEJAPvAREj+meAg+fUMNP7tzOz8RYMw+MzPzPq5HYT1xbR29MYc9P44Q6Tzf6iu/niI9PzjlZj30/ZQ+w/VIP03pEbyFXi8/+OgOvrhC8r4BWyU/mV0Zv1g5FD/D9Ug/7NRqvpkcNT9WH6e78fE6v0xmLj+1B1K99P2UPrx00z4kmEy+7fMmPwVEMb6rfx+/tEklPwUQ4r5YORQ/vHTTPjLJub1/Myk/bp08vTuTFb8VrAk/MpgbvxsvXT4OLbI+MYG9PXwoBz93Ep29JYiAPlf9ED8d9Ui/MzPzPg4tsj6lmga+7fgyP3hHlL6W7Ym+ypn+Pn4gU78bL10+rkdhPTAqVD3r7RA/aPijvtXMAD7ycvc+lspdvzMz8z6uR2E9b+AyvdLGSj8wxem8ziIxvhTGaT8l8by+9P2UPsP1SD+ohtE94M1bP9z+/rs/SpA++AdpP25Gm75YORQ/w/VIPzApnLwWF0k/7nVOvvWMBj0VDE8/dlIWv/T9lD68dNM+SvYBPiQeWj8/NTm+k8iiPp49ST9Vsge/WDkUP7x00z6yiA6+DqYyP8fcQr4Zq2y+jqI+P8hKIL9aZDs//KlRPwSad7xhzEk/byNFvCqj7z3HOHg/5Pxbvv7UeD/8qVE/hlmOPeEhGz/Nzqu+YEGTPmZnLz9ZUCu/WmQ7P1yPAj/VO0Y+NEgyPwkTIb6MOws/sgk+P81byL7+1Hg/XI8CP8o5C75bBko/QJzVvT/4zr7ONw0/CcY6vwIrBz9xPQo/pIF8vMbIJD8ADHA9SLqHPg+mdj8L5Rs9RIssP3E9Cj9IbKU9hTpmP+KEh76579E+OAIIP57JPb8CKwc/6SaxPtMnTj7x/EA/SXHQva1aOz9sIxA/Q47EvkSLLD/pJrE+z/QEPmzNQD/PvZu943LePqt/Zj+lnb68WmQ7P/ypUT+y5dQ8/NlkP+RHkzzUIDE+V8V0P5gRcj7+1Hg//KlRP0RAjD6Mzjk/djGqPddtGT8kgkI/CgeBPlpkOz9cjwI/byguPhvbXT+fYDU+oTfiPi0kSj/CANo+/tR4P1yPAj+Q4Qk+yrcwPxsznLyHrR0/u7kyP+bguj4CKwc/cT0KP3JizrzxlRk/dG/+uljXdb5xd1A/WEcHP0SLLD9xPQo/3p8fPjJvJz9taTc+pUbrPpDfGD90Tig/AisHP+kmsT4GwIG7WU0QP/HySD7cgJk9VMclP4AgQj9Eiyw/6SaxPo7neLqs0Ts/TKtfPRisk75lvGg/J9yZPvT9lD7D9Ug/TAqaPTlrJD+yiyw+njuCvXBbUj9W/BA/WDkUP8P1SD9ogBi+Rc9IP7E/HT5N8ci+UWdUP3Y8yz70/ZQ+vHTTPrUElb3SaDE/SPCIPsooa754vkc/v+8UP1g5FD+8dNM+FbWYPNDdRz/Nx9M9UcqjPsIIUz/nHO8+Gy9dPg4tsj4ESkY9iHpJPzt1O722N+0+jfBgP/76670zM/M+Di2yPhFUOD4rwlg/nN0KPgPdIT+nHjM/Z1KqPhsvXT6uR2E9789WPuNeWj+VOV68NKU0P6JgNT8X1xU8MzPzPq5HYT1PrgW95kw0P30sLb0OS4s9e0Z3PwK+f74CKwc/cT0KP1VtQz3lHVY/ZcrhPe1xlz5ZaW8/O15HPkSLLD9xPQo/TT8zPvsqSD+AUhu+y+QAP3wPSj/X7rO+AisHP+kmsT4bw4I++/tpP6vRXToJLCI/kDFFP/jclb1Eiyw/6SaxPgAAAAABAAAAAwAAAAAAAAADAAAAAgAAAAQAAAAFAAAABwAAAAQAAAAHAAAABgAAAAgAAAAJAAAACwAAAAgAAAALAAAACgAAAAwAAAANAAAADwAAAAwAAAAPAAAADgAAABAAAAARAAAAEwAAABAAAAATAAAAEgAAABQAAAAVAAAAFwAAABQAAAAXAAAAFgAAABgAAAAZAAAAGwAAABgAAAAbAAAAGgAAABwAAAAdAAAAHwAAABwAAAAfAAAAHgAAACAAAAAhAAAAIwAAACAAAAAjAAAAIgAAACQAAAAlAAAAJwAAACQAAAAnAAAAJgAAACgAAAApAAAAKwAAACgAAAArAAAAKgAAACwAAAAtAAAALwAAACwAAAAvAAAALgAAADAAAAAxAAAAMwAAADAAAAAzAAAAMgAAADQAAAA1AAAANwAAADQAAAA3AAAANgAAADgAAAA5AAAAOwAAADgAAAA7AAAAOgAAADwAAAA9AAAAPwAAADwAAAA/AAAAPgAAAEAAAABBAAAAQwAAAEAAAABDAAAAQgAAAEQAAABFAAAARwAAAEQAAABHAAAARgAAAEgAAABJAAAASwAAAEgAAABLAAAASgAAAEwAAABNAAAATwAAAEwAAABPAAAATgAAAFAAAABRAAAAUwAAAFAAAABTAAAAUgAAAFQAAABVAAAAVwAAAFQAAABXAAAAVgAAAFgAAABZAAAAWwAAAFgAAABbAAAAWgAAAFwAAABdAAAAXwAAAFwAAABfAAAAXgAAAGAAAABhAAAAYwAAAGAAAABjAAAAYgAAAGQAAABlAAAAZwAAAGQAAABnAAAAZgAAAGgAAABpAAAAawAAAGgAAABrAAAAagAAAGwAAABtAAAAbwAAAGwAAABvAAAAbgAAAHAAAABxAAAAcwAAAHAAAABzAAAAcgAAAHQAAAB1AAAAdwAAAHQAAAB3AAAAdgAAAHgAAAB5AAAAewAAAHgAAAB7AAAAegAAAHwAAAB9AAAAfwAAAHwAAAB/AAAAfgAAAIAAAACBAAAAgwAAAIAAAACDAAAAggAAAIQAAACFAAAAhwAAAIQAAACHAAAAhgAAAIgAAACJAAAAiwAAAIgAAACLAAAAigAAAIwAAACNAAAAjwAAAIwAAACPAAAAjgAAAJAAAACRAAAAkwAAAJAAAACTAAAAkgAAAJQAAACVAAAAlwAAAJQAAACXAAAAlgAAAJgAAACZAAAAmwAAAJgAAACbAAAAmgAAAJwAAACdAAAAnwAAAJwAAACfAAAAngAAAKAAAAChAAAAowAAAKAAAACjAAAAogAAAKQAAAClAAAApwAAAKQAAACnAAAApgAAAKgAAACpAAAAqwAAAKgAAACrAAAAqgAAAKwAAACtAAAArwAAAKwAAACvAAAArgAAALAAAACxAAAAswAAALAAAACzAAAAsgAAALQAAAC1AAAAtwAAALQAAAC3AAAAtgAAALgAAAC5AAAAuwAAALgAAAC7AAAAugAAALwAAAC9AAAAvwAAALwAAAC/AAAAvgAAAMAAAADBAAAAwwAAAMAAAADDAAAAwgAAAMQAAADFAAAAxwAAAMQAAADHAAAAxgAAAMgAAADJAAAAywAAAMgAAADLAAAAygAAAMwAAADNAAAAzwAAAMwAAADPAAAAzgAAANAAAADRAAAA0wAAANAAAADTAAAA0gAAANQAAADVAAAA1wAAANQAAADXAAAA1gAAANgAAADZAAAA2wAAANgAAADbAAAA2gAAANwAAADdAAAA3wAAANwAAADfAAAA3gAAAOAAAADhAAAA4wAAAOAAAADjAAAA4gAAAOQAAADlAAAA5wAAAOQAAADnAAAA5gAAAOgAAADpAAAA6wAAAOgAAADrAAAA6gAAAOwAAADtAAAA7wAAAOwAAADvAAAA7gAAAPAAAADxAAAA8wAAAPAAAADzAAAA8gAAAPQAAAD1AAAA9wAAAPQAAAD3AAAA9gAAAPgAAAD5AAAA+wAAAPgAAAD7AAAA+gAAAPwAAAD9AAAA/wAAAPwAAAD/AAAA/gAAAAABAAABAQAAAwEAAAABAAADAQAAAgEAAAQBAAAFAQAABwEAAAQBAAAHAQAABgEAAAgBAAAJAQAACwEAAAgBAAALAQAACgEAAAwBAAANAQAADwEAAAwBAAAPAQAADgEAABABAAARAQAAEwEAABABAAATAQAAEgEAABQBAAAVAQAAFwEAABQBAAAXAQAAFgEAABgBAAAZAQAAGwEAABgBAAAbAQAAGgEAABwBAAAdAQAAHwEAABwBAAAfAQAAHgEAACABAAAhAQAAIwEAACABAAAjAQAAIgEAACQBAAAlAQAAJwEAACQBAAAnAQAAJgEAACgBAAApAQAAKwEAACgBAAArAQAAKgEAACwBAAAtAQAALwEAACwBAAAvAQAALgEAADABAAAxAQAAMwEAADABAAAzAQAAMgEAADQBAAA1AQAANwEAADQBAAA3AQAANgEAADgBAAA5AQAAOwEAADgBAAA7AQAAOgEAADwBAAA9AQAAPwEAADwBAAA/AQAAPgEAAEABAABBAQAAQwEAAEABAABDAQAAQgEAAEQBAABFAQAARwEAAEQBAABHAQAARgEAAEgBAABJAQAASwEAAEgBAABLAQAASgEAAEwBAABNAQAATwEAAEwBAABPAQAATgEAAFABAABRAQAAUwEAAFABAABTAQAAUgEAAFQBAABVAQAAVwEAAFQBAABXAQAAVgEAAFgBAABZAQAAWwEAAFgBAABbAQAAWgEAAFwBAABdAQAAXwEAAFwBAABfAQAAXgEAAGABAABhAQAAYwEAAGABAABjAQAAYgEAAGQBAABlAQAAZwEAAGQBAABnAQAAZgEAAGgBAABpAQAAawEAAGgBAABrAQAAagEAAGwBAABtAQAAbwEAAGwBAABvAQAAbgEAAHABAABxAQAAcwEAAHABAABzAQAAcgEAAHQBAAB1AQAAdwEAAHQBAAB3AQAAdgEAAHgBAAB5AQAAewEAAHgBAAB7AQAAegEAAHwBAAB9AQAAfwEAAHwBAAB/AQAAfgEAAIABAACBAQAAgwEAAIABAACDAQAAggEAAIQBAACFAQAAhwEAAIQBAACHAQAAhgEAAIgBAACJAQAAiwEAAIgBAACLAQAAigEAAIwBAACNAQAAjwEAAIwBAACPAQAAjgEAAJABAACRAQAAkwEAAJABAACTAQAAkgEAAJQBAACVAQAAlwEAAJQBAACXAQAAlgEAAJgBAACZAQAAmwEAAJgBAACbAQAAmgEAAJwBAACdAQAAnwEAAJwBAACfAQAAngEAAKABAAChAQAAowEAAKABAACjAQAAogEAAKQBAAClAQAApwEAAKQBAACnAQAApgEAAKgBAACpAQAAqwEAAKgBAACrAQAAqgEAAKwBAACtAQAArwEAAKwBAACvAQAArgEAALABAACxAQAAswEAALABAACzAQAAsgEAALQBAAC1AQAAtwEAALQBAAC3AQAAtgEAALgBAAC5AQAAuwEAALgBAAC7AQAAugEAALwBAAC9AQAAvwEAALwBAAC/AQAAvgEAAMABAADBAQAAwwEAAMABAADDAQAAwgEAAMQBAADFAQAAxwEAAMQBAADHAQAAxgEAAMgBAADJAQAAywEAAMgBAADLAQAAygEAAMwBAADNAQAAzwEAAMwBAADPAQAAzgEAANABAADRAQAA0wEAANABAADTAQAA0gEAANQBAADVAQAA1wEAANQBAADXAQAA1gEAANgBAADZAQAA2wEAANgBAADbAQAA2gEAANwBAADdAQAA3wEAANwBAADfAQAA3gEAAOABAADhAQAA4wEAAOABAADjAQAA4gEAAOQBAADlAQAA5wEAAOQBAADnAQAA5gEAAOgBAADpAQAA6wEAAOgBAADrAQAA6gEAAOwBAADtAQAA7wEAAOwBAADvAQAA7gEAAPABAADxAQAA8wEAAPABAADzAQAA8gEAAPQBAAD1AQAA9wEAAPQBAAD3AQAA9gEAAPgBAAD5AQAA+wEAAPgBAAD7AQAA+gEAAPwBAAD9AQAA/wEAAPwBAAD/AQAA/gEAAAACAAABAgAAAwIAAAACAAADAgAAAgIAAAQCAAAFAgAABwIAAAQCAAAHAgAABgIAAAgCAAAJAgAACwIAAAgCAAALAgAACgIAAAwCAAANAgAADwIAAAwCAAAPAgAADgIAABACAAARAgAAEwIAABACAAATAgAAEgIAABQCAAAVAgAAFwIAABQCAAAXAgAAFgIAABgCAAAZAgAAGwIAABgCAAAbAgAAGgIAABwCAAAdAgAAHwIAABwCAAAfAgAAHgIAACACAAAhAgAAIwIAACACAAAjAgAAIgIAACQCAAAlAgAAJwIAACQCAAAnAgAAJgIAACgCAAApAgAAKwIAACgCAAArAgAAKgIAACwCAAAtAgAALwIAACwCAAAvAgAALgIAADACAAAxAgAAMwIAADACAAAzAgAAMgIAADQCAAA1AgAANwIAADQCAAA3AgAANgIAADgCAAA5AgAAOwIAADgCAAA7AgAAOgIAADwCAAA9AgAAPwIAADwCAAA/AgAAPgIAAEACAABBAgAAQwIAAEACAABDAgAAQgIAAEQCAABFAgAARwIAAEQCAABHAgAARgIAAEgCAABJAgAASwIAAEgCAABLAgAASgIAAEwCAABNAgAATwIAAEwCAABPAgAATgIAAFACAABRAgAAUwIAAFACAABTAgAAUgIAAFQCAABVAgAAVwIAAFQCAABXAgAAVgIAAFgCAABZAgAAWwIAAFgCAABbAgAAWgIAAFwCAABdAgAAXwIAAFwCAABfAgAAXgIAAGACAABhAgAAYwIAAGACAABjAgAAYgIAAGQCAABlAgAAZwIAAGQCAABnAgAAZgIAAGgCAABpAgAAawIAAGgCAABrAgAAagIAAGwCAABtAgAAbwIAAGwCAABvAgAAbgIAAHACAABxAgAAcwIAAHACAABzAgAAcgIAAHQCAAB1AgAAdwIAAHQCAAB3AgAAdgIAAHgCAAB5AgAAewIAAHgCAAB7AgAAegIAAHwCAAB9AgAAfwIAAHwCAAB/AgAAfgIAAIACAACBAgAAgwIAAIACAACDAgAAggIAAIQCAACFAgAAhwIAAIQCAACHAgAAhgIAAIgCAACJAgAAiwIAAIgCAACLAgAAigIAAIwCAACNAgAAjwIAAIwCAACPAgAAjgIAAJACAACRAgAAkwIAAJACAACTAgAAkgIAAJQCAACVAgAAlwIAAJQCAACXAgAAlgIAAJgCAACZAgAAmwIAAJgCAACbAgAAmgIAAJwCAACdAgAAnwIAAJwCAACfAgAAngIAAKACAAChAgAAowIAAKACAACjAgAAogIAAKQCAAClAgAApwIAAKQCAACnAgAApgIAAKgCAACpAgAAqwIAAKgCAACrAgAAqgIAAKwCAACtAgAArwIAAKwCAACvAgAArgIAALACAACxAgAAswIAALACAACzAgAAsgIAALQCAAC1AgAAtwIAALQCAAC3AgAAtgIAALgCAAC5AgAAuwIAALgCAAC7AgAAugIAALwCAAC9AgAAvwIAALwCAAC/AgAAvgIAAMACAADBAgAAwwIAAMACAADDAgAAwgIAAMQCAADFAgAAxwIAAMQCAADHAgAAxgIAAMgCAADJAgAAywIAAMgCAADLAgAAygIAAMwCAADNAgAAzwIAAMwCAADPAgAAzgIAANACAADRAgAA0wIAANACAADTAgAA0gIAANQCAADVAgAA1wIAANQCAADXAgAA1gIAANgCAADZAgAA2wIAANgCAADbAgAA2gIAANwCAADdAgAA3wIAANwCAADfAgAA3gIAAOACAADhAgAA4wIAAOACAADjAgAA4gIAAOQCAADlAgAA5wIAAOQCAADnAgAA5gIAAOgCAADpAgAA6wIAAOgCAADrAgAA6gIAAOwCAADtAgAA7wIAAOwCAADvAgAA7gIAAPACAADxAgAA8wIAAPACAADzAgAA8gIAAPQCAAD1AgAA9wIAAPQCAAD3AgAA9gIAAPgCAAD5AgAA+wIAAPgCAAD7AgAA+gIAAPwCAAD9AgAA/wIAAPwCAAD/AgAA/gIAAAADAAABAwAAAwMAAAADAAADAwAAAgMAAAQDAAAFAwAABwMAAAQDAAAHAwAABgMAAAgDAAAJAwAACwMAAAgDAAALAwAACgMAAAwDAAANAwAADwMAAAwDAAAPAwAADgMAABADAAARAwAAEwMAABADAAATAwAAEgMAABQDAAAVAwAAFwMAABQDAAAXAwAAFgMAABgDAAAZAwAAGwMAABgDAAAbAwAAGgMAABwDAAAdAwAAHwMAABwDAAAfAwAAHgMAACADAAAhAwAAIwMAACADAAAjAwAAIgMAACQDAAAlAwAAJwMAACQDAAAnAwAAJgMAACgDAAApAwAAKwMAACgDAAArAwAAKgMAACwDAAAtAwAALwMAACwDAAAvAwAALgMAADADAAAxAwAAMwMAADADAAAzAwAAMgMAADQDAAA1AwAANwMAADQDAAA3AwAANgMAADgDAAA5AwAAOwMAADgDAAA7AwAAOgMAADwDAAA9AwAAPwMAADwDAAA/AwAAPgMAAEADAABBAwAAQwMAAEADAABDAwAAQgMAAEQDAABFAwAARwMAAEQDAABHAwAARgMAAEgDAABJAwAASwMAAEgDAABLAwAASgMAAEwDAABNAwAATwMAAEwDAABPAwAATgMAAFADAABRAwAAUwMAAFADAABTAwAAUgMAAFQDAABVAwAAVwMAAFQDAABXAwAAVgMAAFgDAABZAwAAWwMAAFgDAABbAwAAWgMAAFwDAABdAwAAXwMAAFwDAABfAwAAXgMAAGADAABhAwAAYwMAAGADAABjAwAAYgMAAGQDAABlAwAAZwMAAGQDAABnAwAAZgMAAGgDAABpAwAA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AB0AAAAeAAAAHgAAAB0AAAAfAAAAIAAAACEAAAAiAAAAIgAAACEAAAAjAAAAHgAAACQAAAAcAAAAJAAAACUAAAAcAAAAHAAAACYAAAAdAAAAIQAAACcAAAAjAAAAJwAAACIAAAAjAAAAKAAAACQAAAAeAAAAKQAAACcAAAAhAAAAKgAAACIAAAAnAAAAKgAAACsAAAAiAAAALAAAAC0AAAAuAAAALgAAABYAAAAsAAAAGAAAAC8AAAAWAAAAMAAAADEAAAAyAAAAMwAAADQAAAAxAAAANQAAADYAAAA3AAAAOAAAADkAAAA6AAAAOwAAADwAAAA9AAAAPgAAAD8AAABAAAAAOAAAADoAAAA3AAAAQQAAAA0AAABCAAAAQwAAAEQAAABFAAAARgAAABgAAABHAAAALwAAAEgAAAAsAAAALAAAABYAAAAvAAAALAAAAEkAAAAtAAAASQAAAEoAAABLAAAASQAAAEsAAABMAAAATAAAAA8AAABNAAAATgAAABwAAAAlAAAATwAAACYAAAAcAAAAKQAAAFAAAAAnAAAAJwAAAFAAAABRAAAAFgAAAFIAAABTAAAAUwAAABcAAAAWAAAAVAAAAFUAAABWAAAARwAAAFcAAABYAAAAWQAAAFoAAABbAAAAXAAAAFoAAABZAAAAMwAAAF0AAAA0AAAAXgAAAF8AAABgAAAAXwAAAF4AAABhAAAAYgAAAGMAAAA8AAAAYwAAAGQAAAA8AAAAZAAAAGUAAAA8AAAAZgAAAGcAAABoAAAAYgAAADwAAAA7AAAAaQAAAGoAAABrAAAAaQAAAGEAAABqAAAAXwAAAGwAAABgAAAAbQAAAG4AAABvAAAAcAAAAHEAAABvAAAAcgAAAEUAAABYAAAARwAAAFgAAABEAAAAcwAAAFcAAABHAAAARwAAABgAAABzAAAAWAAAAEUAAABEAAAAdAAAAEUAAAByAAAAdQAAAD8AAAA+AAAAPAAAAGUAAAA/AAAANQAAAGYAAAA2AAAAdgAAADYAAABmAAAAbgAAAHcAAABvAAAANAAAAHAAAAB4AAAAeQAAADEAAAA0AAAAegAAADAAAAAyAAAAewAAAHwAAAB9AAAARQAAAH4AAABDAAAARwAAAEQAAABGAAAALAAAAEgAAABKAAAASgAAAEkAAAAsAAAASwAAAA0AAAAPAAAADQAAAEsAAABKAAAAGAAAAEYAAAB/AAAANAAAAIAAAAB5AAAAeAAAAHAAAACBAAAAggAAAIMAAACEAAAAggAAAD4AAACDAAAAdgAAAD4AAACCAAAAZgAAADUAAABnAAAAhQAAADcAAAA6AAAAOQAAADsAAAA9AAAAPAAAAIYAAAA9AAAAhgAAAIcAAAA9AAAAOQAAAD0AAACIAAAAiAAAADoAAAA5AAAAaAAAADcAAACFAAAANQAAADcAAABoAAAAPgAAAHYAAABmAAAAiQAAAIQAAACDAAAANAAAAHgAAACAAAAAeQAAADIAAAAxAAAAfQAAAHoAAAAyAAAAigAAAIsAAAB7AAAAjAAAAI0AAACOAAAARgAAAEQAAABDAAAAfwAAAC8AAAAYAAAAjwAAAA4AAAANAAAAJQAAAJAAAABOAAAAHAAAAE4AAABPAAAAUQAAACoAAAAnAAAAUQAAAJEAAAAqAAAAkQAAAFEAAACSAAAALgAAAJMAAAAWAAAAlAAAAJUAAACWAAAAlwAAABIAAACYAAAAmAAAAJkAAACXAAAAmgAAABgAAAAXAAAAmgAAAHMAAAAYAAAACwAAAFcAAABzAAAAmwAAAA0AAABBAAAAcAAAADQAAABdAAAAcQAAAIwAAABvAAAAjAAAAG0AAABvAAAAjAAAAI4AAABtAAAAXgAAAH0AAABhAAAAOwAAADkAAABiAAAAgwAAAD4AAABAAAAAnAAAAIgAAAA9AAAAZwAAADUAAABoAAAAnQAAAGQAAABjAAAAagAAAH0AAAAyAAAAfQAAAF4AAAB7AAAAfwAAAJ4AAAAvAAAALwAAAJ4AAABcAAAAWQAAAEgAAAAvAAAAWQAAAEoAAABIAAAADQAAAJsAAACPAAAAjwAAAJ8AAAAOAAAADwAAAA4AAACgAAAAUAAAAKEAAABRAAAAogAAAJUAAACUAAAAmgAAAAsAAABzAAAAVwAAAAsAAAAKAAAAWwAAAEIAAAANAAAASgAAAFkAAABbAAAAXQAAAHEAAABwAAAAigAAAF4AAABgAAAAagAAAGEAAAB9AAAAMgAAAGsAAABqAAAAMgAAAHkAAABrAAAAZgAAAHUAAAA+AAAAhgAAADwAAACjAAAAigAAAHsAAABeAAAAWQAAAC8AAABcAAAAWwAAAA0AAABKAAAAnwAAAI8AAACbAAAADgAAAJ8AAACgAAAAoQAAAFAAAACkAAAApQAAAJIAAABRAAAAVgAAAKYAAABUAAAAmAAAABIAAAARAAAAEwAAAKcAAAAUAAAAqAAAAKkAAACnAAAAqgAAAKsAAACsAAAAqgAAABsAAACrAAAAlQAAAK0AAACuAAAAogAAAK0AAACVAAAAGQAAAKoAAACpAAAAGQAAAKkAAACoAAAAqAAAAKcAAAATAAAArwAAAKgAAAATAAAAlQAAAK4AAACwAAAAGgAAAKgAAACvAAAAqAAAABoAAAAZAAAArwAAALEAAAAaAAAArAAAALIAAACpAAAAswAAAFQAAACmAAAAtAAAAJoAAAAXAAAAtAAAAAsAAACaAAAACwAAALUAAAAMAAAArQAAALYAAAC3AAAArQAAAKIAAAC2AAAAuAAAALkAAACrAAAAVwAAALoAAABYAAAAcgAAAFgAAAC7AAAAmwAAALwAAACfAAAAvQAAAE8AAABOAAAAvQAAAL4AAABPAAAApAAAAL8AAAChAAAAUQAAAL8AAAClAAAAwAAAALcAAAC2AAAAwQAAAMIAAADDAAAAwQAAALIAAADCAAAAxAAAAMUAAADGAAAAxwAAAMgAAADJAAAABwAAAMoAAADLAAAAvgAAAMwAAABPAAAAzQAAAL8AAACkAAAAwgAAALIAAAC5AAAAxgAAAMgAAADEAAAAyQAAAMgAAADOAAAAzwAAAAYAAADQAAAAzAAAACYAAABPAAAACAAAAAQAAADPAAAAzwAAANEAAAAIAAAA0QAAAM8AAADSAAAACAAAANEAAADSAAAA0wAAANQAAAC+AAAAvgAAANUAAADTAAAA1QAAAL4AAAC9AAAABAAAAMoAAAAHAAAA1AAAAMwAAAC+AAAABAAAAAYAAADPAAAA1gAAALkAAAC4AAAA1gAAAMIAAAC5AAAAwgAAANcAAADDAAAAxgAAAM4AAADIAAAAAwAAAAEAAADJAAAA2AAAAMYAAADFAAAAxgAAAAMAAADOAAAAAwAAAMYAAADYAAAA1gAAANcAAADCAAAAzgAAAAMAAADJAAAAuwAAANkAAADaAAAAuwAAANsAAADZAAAA3AAAAMQAAADIAAAAugAAANsAAAC7AAAACQAAAMoAAAAEAAAAUQAAAKEAAAC/AAAA3QAAAHIAAAC7AAAA3QAAALsAAADaAAAAWAAAALoAAAC7AAAAwQAAAMMAAADeAAAAqwAAALkAAACsAAAArAAAALkAAACyAAAAqQAAALIAAADfAAAAqQAAAN8AAACnAAAAGwAAAKoAAAAZAAAArAAAAKkAAACqAAAAgQAAAG8AAAB3AAAAgQAAAHAAAABvAAAAewAAAIsAAAB8AAAAfgAAAEUAAAB0AAAAFgAAAJMAAABSAAAADwAAAEwAAABLAAAAnAAAAD0AAACHAAAAPAAAAD8AAADgAAAAPwAAAHUAAADgAAAAZgAAAGgAAADhAAAAaAAAAIUAAADiAAAAhQAAADoAAADjAAAAhQAAAOMAAADiAAAAOgAAAIgAAADjAAAAiAAAAJwAAADkAAAAowAAADwAAADlAAAAdQAAAGYAAADmAAAAZgAAAOEAAADmAAAAnAAAAIcAAADnAAAA5QAAADwAAADoAAAAPAAAAOAAAADoAAAA4AAAAHUAAADmAAAA4QAAAGgAAADpAAAAaAAAAOIAAADqAAAAaAAAAOoAAADpAAAA4gAAAOMAAADrAAAA4gAAAOsAAADqAAAA4wAAAIgAAADrAAAAiAAAAOQAAADsAAAA5AAAAJwAAADtAAAA5AAAAO0AAADsAAAAnAAAAOcAAADtAAAA4AAAAOYAAADuAAAA6wAAAIgAAADvAAAAiAAAAOwAAADvAAAA5QAAAOgAAADwAAAA5QAAAPAAAADxAAAA6AAAAOAAAADwAAAA5gAAAOEAAADyAAAA4QAAAOkAAADyAAAA6QAAAOoAAADzAAAA6QAAAPMAAADyAAAA6gAAAOsAAADzAAAA7AAAAO0AAAD0AAAA7QAAAOcAAAD1AAAA7QAAAPUAAAD0AAAA4AAAAO4AAADwAAAA5gAAAPIAAADuAAAA6wAAAO8AAADzAAAA7wAAAOwAAAD2AAAA7AAAAPQAAAD2AAAA8QAAAPAAAAD3AAAA8QAAAPcAAAD4AAAA8gAAAPMAAAD5AAAA9AAAAPUAAAD6AAAA8AAAAO4AAAD7AAAA8AAAAPsAAAD3AAAA7gAAAPIAAAD7AAAA+QAAAPMAAAD8AAAA8wAAAO8AAAD8AAAA7wAAAPYAAAD8AAAA+wAAAPIAAAD9AAAA8gAAAPkAAAD9AAAA9gAAAPQAAAD+AAAA9AAAAPoAAAD+AAAA+AAAAPcAAAD/AAAA/AAAAPYAAAAAAQAA9gAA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AABpAAAAagAAAGsAAABpAAAAawAAAGwAAABsAAAAawAAAG0AAABrAAAAbgAAAG0AAABtAAAAbgAAAG8AAABtAAAAbwAAAHAAAABxAAAAcgAAAHMAAAByAAAAdAAAAHMAAABzAAAAdAAAAHUAAABzAAAAdQAAAHYAAAB2AAAAdQAAAHcAAAB2AAAAdwAAAHgAAAB4AAAAdwAAAHkAAAB4AAAAeQAAAHoAAAB7AAAAfAAAAH0AAAB7AAAAfgAAAH8AAAB7AAAAfwAAAHwAAAB9AAAAfAAAAIAAAAB8AAAAgQAAAIAAAAB8AAAAggAAAIEAAACBAAAAggAAAIMAAACCAAAAhAAAAIMAAACDAAAAhAAAAIUAAACGAAAAgwAAAIUAAACHAAAAiAAAAIkAAACJAAAAiAAAAIoAAACJAAAAigAAAIsAAACJAAAAiwAAAIwAAACNAAAAiQAAAI4AAACJAAAAjAAAAI4AAACOAAAAjAAAAI8AAACQAAAAjgAAAI8AAACQAAAAjwAAAJEAAACQAAAAkQAAAJIAAACSAAAAkQAAAJMAAACRAAAAlAAAAJMAAACTAAAAlQAAAJYAAACTAAAAlAAAAJUAAACWAAAAlwAAAJgAAACWAAAAlQAAAJcAAACYAAAAlwAAAJkAAACYAAAAmQAAAJoAAACbAAAAnAAAAJ0AAACeAAAAmwAAAJ0AAACeAAAAnQAAAJ8AAACfAAAAnQAAAKAAAACfAAAAoAAAAKEAAACiAAAAnwAAAKEAAACiAAAAoQAAAKMAAACiAAAAowAAAKQAAACkAAAAowAAAKUAAACjAAAApgAAAKUAAAClAAAApwAAAKgAAAClAAAApgAAAKcAAACoAAAApwAAAKkAAACnAAAAqgAAAKkAAACpAAAAqwAAAKwAAACpAAAAqgAAAKsAAACtAAAArgAAAK8AAACtAAAArwAAALAAAACwAAAArwAAALEAAACvAAAAsgAAALEAAACyAAAAswAAALEAAACzAAAAsgAAALQAAACzAAAAtQAAALYAAACzAAAAtAAAALUAAAC3AAAAuAAAALkAAAC4AAAAugAAALsAAAC8AAAAtwAAALkAAAC4AAAAuwAAALkAAAC5AAAAuwAAAL0AAAC9AAAAuwAAAL4AAAC9AAAAvgAAAL8AAADAAAAAvQAAAL8AAAC+AAAAwQAAAL8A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AFkAAABbAAAAWAAAAFsAAABaAAAAXAAAAF0AAABfAAAAXAAAAF8AAABeAAAAYAAAAGEAAABjAAAAYAAAAGMAAABiAAAAZAAAAGUAAABnAAAAZAAAAGcAAABmAAAAaAAAAGkAAABrAAAAaAAAAGsAAABqAAAAbAAAAG0AAABvAAAAbAAAAG8AAABuAAAAcAAAAHEAAABzAAAAcAAAAHMAAAByAAAAdAAAAHUAAAB3AAAAdAAAAHcAAAB2AAAAeAAAAHkAAAB7AAAAeAAAAHsAAAB6AAAAfAAAAH0AAAB/AAAAfAAAAH8AAAB+AAAAgAAAAIEAAACDAAAAgAAAAIMAAACCAAAAhAAAAIUAAACHAAAAhAAAAIcAAACGAAAAiAAAAIkAAACLAAAAiAAAAIsAAACKAAAAjAAAAI0AAACPAAAAjAAAAI8AAACOAAAAkAAAAJEAAACTAAAAkAAAAJMAAACSAAAAlAAAAJUAAACXAAAAlAAAAJcAAACWAAAAmAAAAJkAAACbAAAAmAAAAJsAAACaAAAAnAAAAJ0AAACfAAAAnAAAAJ8AAACeAAAAoAAAAKEAAACjAAAAoAAAAKMAAACiAAAApAAAAKUAAACnAAAApAAAAKcAAACmAAAAqAAAAKkAAACrAAAAqAAAAKsAAACqAAAArAAAAK0AAACvAAAArAAAAK8AAACuAAAAsAAAALEAAACzAAAAsAAAALMAAACyAAAAtAAAALUAAAC3AAAAtAAAALcAAAC2AAAAuAAAALkAAAC7AAAAuAAAALsAAAC6AAAAvAAAAL0AAAC/AAAAvAAAAL8AAAC+AAAAwAAAAMEAAADDAAAAwAAAAMMAAADCAAAAxAAAAMUAAADHAAAAxAAAAMcAAADGAAAAyAAAAMkAAADLAAAAyAAAAMsAAADKAAAAzAAAAM0AAADPAAAAzAAAAM8AAADOAAAA0AAAANEAAADTAAAA0AAAANMAAADSAAAA1AAAANUAAADXAAAA1AAAANcAAADWAAAA2AAAANkAAADbAAAA2AAAANsAAADaAAAA3AAAAN0AAADfAAAA3AAAAN8AAADeAAAA4AAAAOEAAADjAAAA4AAAAOMAAADiAAAA5AAAAOUAAADnAAAA5AAAAOcAAADmAAAA6AAAAOkAAADrAAAA6AAAAOsAAADqAAAA7AAAAO0AAADvAAAA7AAAAO8AAADuAAAA8AAAAPEAAADzAAAA8AAAAPMAAADyAAAA9AAAAPUAAAD3AAAA9AAAAPcAAAD2AAAA+AAAAPkAAAD7AAAA+AAAAPsAAAD6AAAA/AAAAP0AAAD/AAAA/AAAAP8AAAD+AAAAAAEAAAEBAAADAQAAAAEAAAMBAAACAQAABAEAAAUBAAAHAQAABAEAAAcBAAAGAQAACAEAAAkBAAALAQAACAEAAAsBAAAKAQAADAEAAA0BAAAPAQAADAEAAA8BAAAOAQAAEAEAABEBAAATAQAAEAEAABMBAAASAQAAFAEAABUBAAAXAQAAFAEAABcBAAAWAQAAGAEAABkBAAAbAQAAGAEAABsBAAAaAQAAHAEAAB0BAAAfAQAAHAEAAB8BAAAeAQAAIAEAACEBAAAjAQAAIAEAACMBAAAiAQAAJAEAACUBAAAnAQAAJAEAACcBAAAmAQAAKAEAACkBAAArAQAAKAEAACsBAAAqAQAALAEAAC0BAAAvAQAALAEAAC8BAAAuAQAAMAEAADEBAAAzAQAAMAEAADMBAAAyAQAANAEAADUBAAA3AQAANAEAADcBAAA2AQAAOAEAADkBAAA7AQAAOAEAADsBAAA6AQAAPAEAAD0BAAA/AQAAPAEAAD8BAAA+AQAAQAEAAEEBAABDAQAAQAEAAEMBAABCAQAARAEAAEUBAABHAQAARAEAAEcBAABGAQAASAEAAEkBAABLAQAASAEAAEsBAABKAQAATAEAAE0BAABPAQAATAEAAE8BAABOAQAAUAEAAFEBAABTAQAAUAEAAFMBAABSAQAAVAEAAFUBAABXAQAAVAEAAFcBAABWAQAAWAEAAFkBAABbAQAAWAEAAFsBAABaAQAAXAEAAF0BAABfAQAAXAEAAF8BAABeAQAAYAEAAGEBAABjAQAAYAEAAGMBAABiAQAAZAEAAGUBAABnAQAAZAEAAGcBAABmAQAAaAEAAGkBAABrAQAAaAEAAGsBAABqAQAAbAEAAG0BAABvAQAAbAEAAG8BAABuAQAAcAEAAHEBAABzAQAAcAEAAHMBAAByAQAAdAEAAHUBAAB3AQAAdAEAAHcBAAB2AQAAeAEAAHkBAAB7AQAAeAEAAHsBAAB6AQAAfAEAAH0BAAB/AQAAfAEAAH8BAAB+AQAAgAEAAIEBAACDAQAAgAEAAIMBAACCAQAAhAEAAIUBAACHAQAAhAEAAIcBAACGAQAAiAEAAIkBAACLAQAAiAEAAIsBAACKAQAAjAEAAI0BAACPAQAAjAEAAI8BAACOAQAAkAEAAJEBAACTAQAAkAEAAJMBAACSAQAAlAEAAJUBAACXAQAAlAEAAJcBAACWAQAAmAEAAJkBAACbAQAAmAEAAJsBAACaAQAAnAEAAJ0BAACfAQAAnAEAAJ8BAACeAQAAoAEAAKEBAACjAQAAoAEAAKMBAACiAQAApAEAAKUBAACnAQAApAEAAKcBAACmAQAAqAEAAKkBAACrAQAAqAEAAKsBAACqAQAArAEAAK0BAACvAQAArAEAAK8BAACuAQAAsAEAALEBAACzAQAAsAEAALMBAACyAQAAtAEAALUBAAC3AQAAtAEAALcBAAC2AQAAuAEAALkBAAC7AQAAuAEAALsBAAC6AQAAvAEAAL0BAAC/AQAAvAEAAL8BAAC+AQAAwAEAAMEBAADDAQAAwAEAAMMBAADCAQAAxAEAAMUBAADHAQAAxAEAAMcBAADGAQAAyAEAAMkBAADLAQAAyAEAAMsBAADKAQAAzAEAAM0BAADPAQAAzAEAAM8BAADOAQAA0AEAANEBAADTAQAA0AEAANMBAADSAQAA1AEAANUBAADXAQAA1AEAANcBAADWAQAA2AEAANkBAADbAQAA2AEAANsBAADaAQAA3AEAAN0BAADfAQAA3AEAAN8BAADeAQAA4AEAAOEBAADjAQAA4AEAAOMBAADiAQAA5AEAAOUBAADnAQAA5AEAAOcBAADmAQAA6AEAAOkBAADrAQAA6AEAAOsBAADqAQAA7AEAAO0BAADvAQAA7AEAAO8BAADuAQAA8AEAAPEBAADzAQAA8AEAAPMBAADyAQAA9AEAAPUBAAD3AQAA9AEAAPcBAAD2AQAA+AEAAPkBAAD7AQAA+AEAAPsBAAD6AQAA/AEAAP0BAAD/AQAA/AEAAP8BAAD+AQAAAAIAAAECAAADAgAAAAIAAAMCAAACAgAABAIAAAUCAAAHAgAABAIAAAcCAAAGAgAACAIAAAkCAAALAgAACAIAAAsCAAAKAgAADAIAAA0CAAAPAgAADAIAAA8CAAAOAgAAEAIAABECAAATAgAAEAIAABMCAAASAgAAFAIAABUCAAAXAgAAFAIAABcCAAAWAgAAGAIAABkCAAAbAgAAGAIAABsCAAAaAgAAHAIAAB0CAAAfAgAAHAIAAB8CAAAeAgAAIAIAACECAAAjAgAAIAIAACMCAAAiAgAAJAIAACUCAAAnAgAAJAIAACcCAAAmAgAAKAIAACkCAAArAgAAKAIAACsCAAAqAgAALAIAAC0CAAAvAgAALAIAAC8CAAAuAgAAMAIAADECAAAzAgAAMAIAADMCAAAyAgAANAIAADUCAAA3AgAANAIAADcCAAA2AgAAOAIAADkCAAA7AgAAOAIAADsCAAA6AgAAPAIAAD0CAAA/AgAAPAIAAD8CAAA+AgAAQAIAAEECAABDAgAAQAIAAEMCAABCAgAARAIAAEUCAABHAgAARAIAAEcCAABGAgAASAIAAEkCAABLAgAASAIAAEsCAABKAgAATAIAAE0CAABPAgAATAIAAE8CAABOAgAAUAIAAFECAABTAgAAUAIAAFMCAABSAgAAVAIAAFUCAABXAgAAVAIAAFcCAABWAgAAWAIAAFkCAABbAgAAWAIAAFsCAABaAgAAXAIAAF0CAABfAgAAXAIAAF8CAABeAgAAYAIAAGECAABjAgAAYAIAAGMCAABiAgAAZAIAAGUCAABnAgAAZAIAAGcCAABmAgAAaAIAAGkCAABrAgAAaAIAAGsCAABqAgAAbAIAAG0CAABvAgAAbAIAAG8CAABuAgAAcAIAAHECAABzAgAAcAIAAHMCAAByAgAAdAIAAHUCAAB3AgAAdAIAAHcCAAB2AgAAeAIAAHkCAAB7AgAAeAIAAHsCAAB6AgAAfAIAAH0CAAB/AgAAfAIAAH8CAAB+AgAAgAIAAIECAACDAgAAgAIAAIMCAACCAgAAhAIAAIUCAACHAgAAhAIAAIcCAACGAgAAiAIAAIkCAACLAgAAiAIAAIsCAACKAgAAjAIAAI0CAACPAgAAjAIAAI8CAACOAgAAkAIAAJECAACTAgAAkAIAAJMCAACSAgAAlAIAAJUCAACXAgAAlAIAAJcCAACWAgAAmAIAAJkCAACbAgAAmAIAAJsCAACaAgAAnAIAAJ0CAACfAgAAnAIAAJ8CAACeAgAAoAIAAKECAACjAgAAoAIAAKMCAACiAgAApAIAAKUCAACnAgAApAIAAKcCAACmAgAAqAIAAKkCAACrAgAAqAIAAKsCAACqAgAArAIAAK0CAACvAgAArAIAAK8CAACuAgAAsAIAALECAACzAgAAsAIAALMCAACyAgAAtAIAALUCAAC3AgAAtAIAALcCAAC2AgAAuAIAALkCAAC7AgAAuAIAALsCAAC6AgAAvAIAAL0CAAC/AgAAvAIAAL8CAAC+AgAAwAIAAMECAADDAgAAwAIAAMMCAADCAgAAxAIAAMUCAADHAgAAxAIAAMcCAADGAgAAyAIAAMkCAADLAgAAyAIAAMsCAADKAgAAzAIAAM0CAADPAgAAzAIAAM8CAADOAgAA0AIAANECAADTAgAA0AIAANMCAADSAgAA1AIAANUCAADXAgAA1AIAANcCAADWAgAA2AIAANkCAADbAgAA2AIAANsCAADaAgAA3AIAAN0CAADfAgAA3AIAAN8CAADeAgAA4AIAAOECAADjAgAA4AIAAOMCAADiAgAA5AIAAOUCAADnAgAA5AIAAOcCAADmAgAA6AIAAOkCAADrAgAA6AIAAOsCAADqAgAA7AIAAO0CAADvAgAA7AIAAO8CAADuAgAA8AIAAPECAADzAgAA8AIAAPMCAADyAgAA9AIAAPUCAAD3AgAA9AIAAPcCAAD2AgAA+AIAAPkCAAD7AgAA+AIAAPsCAAD6AgAA/AIAAP0CAAD/AgAA/AIAAP8CAAD+AgAAAAMAAAEDAAADAwAAAAMAAAMDAAACAwAABAMAAAUDAAAHAwAABAMAAAcDAAAGAwAACAMAAAkDAAALAwAACAMAAAsDAAAKAwAADAMAAA0DAAAPAwAADAMAAA8DAAAOAwAAEAMAABEDAAATAwAAEAMAABMDAAASAwAAFAMAABUDAAAXAwAAFAMAABcDAAAWAwAAGAMAABkDAAAbAwAAGAMAABsDAAAaAwAAHAMAAB0DAAAfAwAAHAMAAB8DAAAeAwAAIAMAACEDAAAjAwAAIAMAACMDAAAiAwAAJAMAACUDAAAnAwAAJAMAACcDAAAmAwAAKAMAACkDAAArAwAAKAMAACsDAAAqAwAALAMAAC0DAAAvAwAALAMAAC8DAAAuAwAAMAMAADEDAAAzAwAAMAMAADMDAAAyAwAANAMAADUDAAA3AwAANAMAADcDAAA2AwAAOAMAADkDAAA7AwAAOAMAADsDAAA6AwAAPAMAAD0DAAA/AwAAPAMAAD8DAAA+AwAAQAMAAEEDAABDAwAAQAMAAEMDAABCAwAARAMAAEUDAABHAwAARAMAAEcDAABGAwAASAMAAEkDAABLAwAASAMAAEsDAABKAwAATAMAAE0DAABPAwAATAMAAE8DAABOAwAAUAMAAFEDAABTAwAAUAMAAFMDAABSAwAAVAMAAFUDAABXAwAAVAMAAFcDAABWAwAAWAMAAFkDAABbAwAAWAMAAFsDAABaAwAAXAMAAF0DAABfAwAAXAMAAF8DAABeAwAAYAMAAGEDAABjAwAAYAMAAGMDAABiAwAAZAMAAGUDAABnAwAAZAMAAGcDAABmAwAAaAMAAGkDAABrAwAAaAMAAGsDAABqAwAAbAMAAG0DAABvAwAAbAMAAG8DAABuAwAAcAMAAHEDAABzAwAAcAMAAHMDAAByAwAAdAMAAHUDAAB3AwAAdAMAAHcDAAB2AwAAeAMAAHkDAAB7AwAAeAMAAHsDAAB6AwAAfAMAAH0DAAB/AwAAfAMAAH8DAAB+AwAAgAMAAIEDAACDAwAAgAMAAIMDAACCAwAAhAMAAIUDAACHAwAAhAMAAIcDAACGAwAAiAMAAIkDAACLAwAAiAMAAIsDAACKAwAAjAMAAI0DAACPAwAAjAMAAI8DAACOAwAAkAMAAJEDAACTAwAAkAMAAJMDAACSAwAAlAMAAJUDAACXAwAAlAMAAJcDAACWAwAAmAMAAJkDAACbAwAAmAMAAJsDAACaAwAAnAMAAJ0DAACfAwAAnAMAAJ8DAACeAwAAoAMAAKEDAACjAwAAoAMAAKMDAACiAwAApAMAAKUDAACnAwAApAMAAKcDAACmAwAAqAMAAKkDAACrAwAAqAMAAKsDAACqAwAArAMAAK0DAACvAwAArAMAAK8DAACuAwAAsAMAALEDAACzAwAAsAMAALMDAACyAwAAtAMAALUDAAC3AwAAtAMAALcDAAC2AwAAuAMAALkDAAC7AwAAuAMAALsDAAC6AwAAvAMAAL0DAAC/AwAAvAMAAL8DAAC+AwAAwAMAAMEDAADDAwAAwAMAAMMDAADCAwAAAgAAAAAAAAD4AQAAMQUAAB4AAAB3aWxkX3RyZWVfc21hbGxfMDJfZGlmZl8xay5qcGcAAAAAjx/wvexVTD/estc9TQiBvrq9F7/D00M/kjIYP3gf1D0Qp/i9t69LPw/g7T1v/FS8PbE8v3H5LL9wYxQ/jIwHPhCn+L23r0s/D+DtPW/8VLw9sTy/cfksvwK4GT8Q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AAAAKAAAACkAAAAqAAAABQAAACsAAAADAAAALAAAAC0AAAAuAAAALwAAADAAAAAxAAAAMgAAABAAAAAzAAAAMwAAADQAAAAgAAAANQAAADYAAAA3AAAAOAAAADkAAAA6AAAAOwAAADwAAAA9AAAAPgAAAD8AAABAAAAAGAAAAEEAAABCAAAAQwAAAEQAAABFAAAARgAAACQAAABHAAAAOgAAAEgAAABJAAAASgAAAEsAAABMAAAADgAAAE0AAAAMAAAATgAAAEcAAAAkAAAASgAAAE8AAABLAAAAUAAAAFEAAABSAAAAPgAAAFMAAABUAAAAVQAAAAwAAAAKAAAAVgAAAFcAAABYAAAAWQAAAFoAAABbAAAAXAAAAEUAAABdAAAADAAAAE0AAAAKAAAAXgAAAF8AAABgAAAAYQAAADIAAABiAAAAYwAAAE4AAABkAAAAXQAAAGUAAABcAAAAIAAAAGYAAAAzAAAAZwAAAGgAAABpAAAAVwAAAGoAAABrAAAAbAAAACsAAABtAAAAbgAAAG8AAABwAAAAcQAAAHIAAABzAAAAdAAAAFMAAABAAAAAdQAAAHYAAAAdAAAAdwAAADkAAAA4AAAAPgAAAEAAAABTAAAASAAAAHgAAABJAAAAeQAAAHoAAAB7AAAAfAAAAH0AAAB+AAAAPgAAAH8AAACAAAAAgQAAAIIAAACDAAAAIAAAAIQAAACFAAAAhgAAAIcAAACIAAAAiQAAAIoAAACLAAAAiQAAAIwAAACNAAAAjgAAAI8AAACQAAAAEAAAADIAAAARAAAAkQAAAJIAAAA9AAAAkwAAAJQAAACVAAAAlgAAAJcAAACYAAAAmQAAAEoAAACaAAAAdgAAAJsAAACcAAAAnQAAAJ4AAACfAAAAoAAAAKEAAACiAAAAowAAAKQAAAChAAAApQAAAKYAAACnAAAAqAAAAKkAAABBAAAAqgAAAKsAAACsAAAArQAAAKQAAACuAAAAIAAAADQAAAAhAAAAIgAAAEYAAACvAAAAsAAAALEAAACyAAAAPgAAALMAAAC0AAAAtQAAALYAAAC3AAAAuAAAALkAAAC6AAAArAAAALsAAACqAAAAvAAAALkAAAC4AAAAvQAAAGQAAAAjAAAAvgAAAL8AAADAAAAAwQAAAKIAAADCAAAAwwAAAMQAAADFAAAAMgAAAD8AAAA+AAAAgwAAAIIAAADGAAAAxwAAAMgAAADJAAAAygAAAMsAAADMAAAASgAAAM0AAABPAAAAzgAAAM8AAAC3AAAAzgAAALcAAAC2AAAA0AAAANEAAADSAAAA0wAAADsAAADUAAAALwAAANUAAAAwAAAA1gAAANcAAADYAAAAkwAAANkAAADaAAAA2wAAAE4AAADcAAAA3QAAAN4AAADfAAAABgAAAAgAAAADAAAA4AAAAOEAAADiAAAA4wAAAOQAAABsAAAAEQAAADIAAAA+AAAA5QAAAOYAAACyAAAA5wAAAOgAAADpAAAA6gAAAOsAAADsAAAA7QAAAO4AAAApAAAA7wAAAN0AAADwAAAABQAAAPEAAADyAAAA8gAAAPEAAABtAAAA8wAAAPQAAAD1AAAA9QAAAPQAAAD2AAAA3wAAAPAAAADdAAAA9wAAANMAAADUAAAA+AAAAPkAAAA7AAAAkwAAAPoAAADZAAAA+wAAALwAAAC4AAAAcwAAAPwAAABxAAAA/QAAAP4AAAC4AAAAGwAAAHUAAAAcAAAAEAAAAP8AAAAzAAAAAAEAAJIAAACRAAAAFAAAAKwAAAASAAAALAAAAD4AAACAAAAAAQEAAAIBAAADAQAALAAAAC4AAAA+AAAASAAAAAQBAAACAQAAKwAAAAYAAAADAAAAOwAAAIgAAAApAAAABQEAAAYBAAAHAQAABwAAAOQAAAAIAQAACQEAAAoBAAALAQAADAEAAA0BAAAOAQAAlQAAAA8BAACTAAAAywAAAMoAAABSAAAAKQAAABABAAAqAAAABgAAAOQAAAAHAAAAywAAAFIAAABRAAAApQAAAKcAAAARAQAAKAAAABIBAAATAQAAFAEAABUBAACtAAAAFgEAAFkAAABbAAAALwAAABcBAAAYAQAAAAAAABkBAAAaAQAAGgAAABsBAAAbAAAAsAAAAGoAAABXAAAAHAEAAFgAAABXAAAAHQEAAB4BAAAfAQAAIAEAACEBAACtAAAAIgEAACMBAAAkAQAA1AAAADsAAAAoAAAACAEAACUBAAAIAAAACAAAAAcAAAAIAQAAJgEAAAEAAAAAAAAAJQAAACcBAAAmAAAACwAAAE0AAAAVAAAAfAAAACgBAAB9AAAARAAAACkBAABFAAAAKgEAACsBAAAsAQAALQEAAC4BAAAvAQAArAAAADABAAAxAQAAMgEAAGIAAAAzAAAAJAEAADMBAAA0AQAANAEAADUBAAAkAQAANgEAAKkAAAA3AQAANgEAADcBAAA4AQAAOQEAAGgAAAA6AQAAlAAAAJMAAAA7AQAAPAEAAAABAACRAAAABgAAAGwAAADkAAAAPQEAAMgAAAA+AQAA8gAAAG0AAAAFAAAAPwEAABoAAABAAQAAIwAAACIAAAC9AAAAQQEAAEIBAAAkAQAACAAAAEMBAAADAAAAFgAAAA4AAABEAQAA/gAAAP0AAABFAQAApQAAAOgAAACmAAAAKQAAAIcAAADtAAAAWQAAABYBAABGAQAApAAAAK0AAABHAQAAeAAAADUAAAA3AAAAjwAAAEgBAACQAAAA1gAAANgAAABJAQAAmAAAAEoBAACWAAAASwEAAEwBAABNAQAATgEAAE8BAAAFAQAAgAAAAH8AAABQAQAALAEAAFEBAAAqAQAAXgAAAGAAAABSAQAAUwEAAFQBAAD4AAAAogAAAMEAAACgAAAAVAEAAFUBAAD4AAAAOwAAACkAAAAoAAAAhAAAACAAAAAfAAAA+gAAAJMAAABWAQAAVwEAACsBAAAqAQAAWAEAAFkBAABLAAAAWQEAAFoBAABLAAAAAwAAAEMBAAAEAAAAWwAAAFsBAABcAQAAXwAAAF4AAABdAQAAXgEAAAoBAABfAQAAYAEAAGEBAABiAQAASwAAAE8AAABjAQAAMwAAAP8AAAA0AAAAYQEAAGQBAABiAQAAZAEAAGEBAABlAQAAZgEAAGEBAABgAQAAVwAAAGsAAABnAQAACQAAAGgBAAAKAAAArwAAAEYAAABpAQAAPQEAAD4BAABqAQAAdwAAAAQBAAA5AAAAgAAAAGsBAABsAQAACgAAAE0AAAALAAAASgAAAG0BAACaAAAA1wAAANYAAABuAQAAbwEAAHABAAAtAQAAcQEAAKQAAACjAAAAcgEAAG4AAABwAAAAcwEAAHIBAABwAAAAdAEAAHUBAAB2AQAAWwEAAHcBAABcAQAAeAEAAOIAAAAkAQAAeQEAAHoBAACNAAAAmwAAAHYAAAB1AAAAOwAAAPkAAACIAAAAFAEAACEBAAB7AQAAAQEAAHgAAABIAAAAfAEAABoBAAAZAQAABQEAAH0BAAB+AQAAfwEAANEAAADQAAAAgAEAAIEBAACCAQAAZgAAAIMBAAAzAAAATQEAAEwBAACEAQAAbAAAAIUBAADjAAAArQAAABUBAAB7AAAACwEAAAoBAABeAQAAbwEAAC0BAAAvAQAArgAAAIYBAACtAAAAIgAAACQAAABGAAAAVQEAAFQBAACHAQAAsgAAAOYAAACIAQAAbQEAAEoAAABMAAAAAQAAAIkBAAACAAAAXQAAAEUAAACKAQAAcAEAAC4BAAAtAQAAiwEAAJYAAABKAQAAEwEAANQAAAAoAAAAGgAAAIwBAAAbAQAAjQEAAFAAAACOAQAAwwAAAMUAAABjAAAAJAAAACMAAABkAAAAjwEAAHoBAACQAQAAkQEAALYAAAC1AAAAdwEAAFsBAABaAAAAOgAAADkAAABIAAAAZQAAAJIBAABcAAAAQAEAABwAAAA/AQAAcAEAAC8AAACTAQAAhgAAAO0AAACHAAAAYAAAAJQBAABSAQAAlQEAAGgAAAA5AQAAlQEAAGkAAABoAAAAlgEAAJQBAABgAAAALgAAAC0AAAA+AAAAYwEAAJcBAACYAQAA6gAAAJkBAADrAAAAaAEAAAsAAAAVAAAANgEAAEIAAACpAAAAogAAAKQAAABHAQAA2gAAANkAAABzAAAAlwEAAGMBAABPAAAAYwAAANwAAABOAAAA4gAAAOEAAAAkAQAAMwAAAGIAAAAyAAAAmgEAAFoAAACbAQAADgAAABUAAABNAAAAnAEAACIBAAAkAQAAnQEAAJ4BAACfAQAA9wAAAKABAAChAQAAbgAAAKIBAABvAAAALAEAACsBAACjAQAA+wAAALgAAAD+AAAAOwAAAD0AAABTAQAApAEAADwBAADTAAAAHgEAAB0BAAClAQAAngEAAKYBAAALAQAA6QAAAOgAAAClAAAAAQEAAEgAAAACAQAANwAAADgAAAA6AAAApwEAAKgBAAACAAAAXAAAAEMAAABFAAAAKwAAAGwAAAAGAAAAqQEAAKoBAACrAQAAyAAAAMcAAAA+AQAAiQEAAKcBAAACAAAArAEAAK0BAACuAQAArQAAAHsAAACvAQAAsAEAAI0AAAB6AQAAgAEAANIAAADRAAAAsQEAAL4AAADAAAAAsgEAALMBAAC0AQAABAEAAEgAAAA5AAAAtQEAACkAAADuAAAAtgEAALcBAAC4AQAAtwEAALkBAAC6AQAAVQAAAA0AAAAMAAAAPAAAADwBAACRAAAA8wAAALsBAAD0AAAAzQAAALwBAABPAAAAqwAAABIAAACsAAAAqwEAAL0BAAC+AQAATgEAAAUBAAB+AQAACwAAAGgBAAAJAAAAvwEAAMABAAASAQAAEgEAAMABAAATAQAAwQEAAGEAAABiAAAAwgEAAMMBAADEAQAAwwEAAMUBAADEAQAAxgEAADQAAAD/AAAAogAAAKEAAACkAAAAdgEAAHUBAADHAQAAoAEAAPcAAADUAAAAyAEAAMkBAADKAQAAkQEAAMsBAAC2AAAAaAAAAMwBAADNAQAAWgAAAFsBAABbAAAADQAAAEQBAAAOAAAA7wAAAM4BAADdAAAAhgEAAM8BAACtAAAAMQAAABcBAAAvAAAAaAAAAM0BAADQAQAAKgAAABABAADRAQAAPgAAALQAAAARAAAAlwEAAE8AAAC8AQAAOwAAADwBAAA8AAAAnQEAAJ8BAADSAQAArQAAAM8BAAAgAQAA0wAAANMBAACkAQAADAEAANQBAAANAQAABAEAAHcAAAA4AAAA1QEAAHMBAABwAAAALwEAANYBAABvAQAAXgEAAJ8BAACeAQAAngEAAAsBAABeAQAAgQEAAIABAADRAAAAzgEAANcBAADdAAAAygAAAFAAAABSAAAAjgEAAFAAAADKAAAA2AEAAK0BAACsAQAAfwAAAD4AAABUAAAALgEAAHABAACTAQAApAAAAHEBAACuAAAAUAEAAGsBAACAAAAAHQEAAB8BAADZAQAAHAAAAEABAAAaAAAADwEAANoBAACTAAAAlQAAAJQAAADbAQAAhwAAACkAAACIAAAA3AEAAJEBAAC1AAAAiwEAAJcAAACWAAAAvQAAAIMAAADGAAAArwEAAN0BAADCAAAAMAAAAN4BAAAxAAAAMQAAAN4BAADfAQAARQAAACkBAADgAQAAQQAAABcAAADhAQAAGAAAABcAAABBAAAALwAAABgBAADiAQAAaAAAAGcAAADMAQAA4wEAALsBAADzAAAAiwAAAIwAAACJAAAA5AEAAOMAAACFAQAARwEAAK0AAACvAQAAFQAAABYAAADlAQAAQgAAAEEAAACpAAAAxQAAANwAAABjAAAAMQEAALsAAACsAAAAcAEAANUAAAAvAAAAuQEAALcBAAC2AQAAvQAAACIAAACDAAAATAAAAEsAAABaAQAA5gEAAHoBAAB5AQAAZwEAAGsAAADnAQAAKQAAALUBAAAQAQAAeAEAACQBAAA1AQAA5QAAALIAAACxAAAAwgAAAEcBAACvAQAArQAAACEBAAAUAQAACgEAAOgBAABfAQAAygEAAOkBAACzAQAAswEAAOkBAAC0AQAAsgAAAGoAAACwAAAAaAEAABUAAADqAQAAGgEAACYBAAAAAAAAcgAAANoAAABzAAAAIwEAAEEBAAAkAQAANQAAAHgAAAABAQAA6wEAAFkAAABGAQAAwgAAAKIAAABHAQAA3QEAAOwBAADCAAAAiQAAAI0AAACwAQAABQAAAG0AAAArAAAA7QEAACoAAADRAQAA7gEAAPQAAAC7AQAA9gAAAPQAAADvAQAAuQEAAPABAAC6AQAAqwEAAL4BAACpAQAAkgAAAFMBAAA9AAAA8QEAAJUBAADyAQAAlQEAAPEBAABpAAAA8wEAAL4AAACxAQAAOwAAANMAAAA8AQAAOgAAAHgAAAA3AAAAWgAAAFkAAACbAQAAkwAAANoAAAA7AQAAswAAAD4AAAAtAAAA4wEAAPQBAAC7AQAANQEAADQBAAD1AQAAnAEAACQBAADhAAAABgEAAAUBAABPAQAA3QEAAK8BAAB7AAAAyQEAAOkBAADKAQAAewAAABUBAAB5AAAA1gEAAHABAABvAQAAOwAAAFMBAAD4AAAAegEAAOYBAACQAQAAZwEAABwBAABXAAAAtAAAAA8AAAARAAAAegAAAN0BAAB7AAAAOAAAADcAAAAEAQAAGgEAAHwBAAAmAQAAoAAAAKMAAAChAAAAdQAAAB0AAAAcAAAAHgAAAPYBAAAcAAAArgEAAK0BAAD3AQAAZAAAAE4AAAAkAAAAAwAAAAAAAADxAAAAVAMAACgAAAB3aWxkX2phY2FyYW5kYV90cmVlX2JyYW5jaGVzX2RpZmZfMWsuanBnAAAAANS4iT5NygM//QSEPbdpcz9kmjs+jLN/PgAAAADab6rAcQGMPni9/j4WgFw91dp7P33Umj29ZiY+AAAAAKSeZcDNsow+4Fr6Pu19Rj0XkXs/iDg0vRdROD4AAAAAqrs5wMXmhT55sgI/xVBLPcE9ZT+q4sM+APRoPgAAAACbDrPApByMPsgb8z7VjBE9jF18P8PPFb5wwag9AAAAAKpV4b+CS4I+UGgIPy/u6T1NCE8/KE0WPz/SEb0AAAAAJuK8wfWngj7n6gc/oyrVPUkRXz8a7Pg+v12HvQAAAACv4JnBVROCPskBCD+mGsE9LyBQP1aoFD9rty+9AAAAADY0ecFBboI+gpAIP9romT2qBhM/OcgrP9oV8D4AAAAAMp4fwTdkhj4EYgg/2qKWPT03cj90KII+uzhNPgAAAABQDQDBGHOGPkzWBj+kJZM9cQyxvrQj6L6ETVI/AACAPlANAMGsu4Y+HYALP6inW73GOlU/v7YVvr6hCL8AAAAAmWiJwHOhiD5YxgY/1NpRvWa4Sj8cSJ05olUcvwAAAACIvWzAd4CNPpKXAj9LPgy9o2lQP+TCRr5gHAy/AAAAANzE7b85GcU+2fgBP7KIvr27Z0g+nIh5v8Bf3D0AAAAAF2BPwfHQuT7fSQA/DT6WvTAhsj4lhW+/sIl0PQAAAAAcg/zADWO5PgjhBD9x7aC9eba3PiKfYb8bZZ2+AAAAAEbK7MAuqtQ+FCwNPzZU6r0rfqw+lKBov4NqfL4AAAAAB+DgwWaLzD5PwQo/BUjHvQG79D56+1e/jEJ6vgAAAAA08n3BzJDTPnrXDD9qKOC9Tj6IPn+8dL+n7fy9AAAAAJQ9rcEznMA+yj0HP/seqr3xfuw+h71Tv83xo74AAAAAsYwIwesIwj77vAc/h8unvRPHKz9qujq/s0sIvgAAAACiGx7BjB2mPjmJAz8rR4G8i9hLP270GL9j8MG9AAAAACbo6r9EBqM+yqoBP17gVbxga6k+PIA2v5VIHj8AAAAAGMu9v+qGmD7K4Ps+ukMrvAxwTj8GpP++k0CivgAAAADu21O/cJLNPsMQFz+mhGG9AHkWP/IVR7+BWGS+AAAAAFBr6cBUt8o+nSwVP/g3Ur0ifi8/rsEqv9Vnlb4AAAAAwC/UwChIvD7fog0/jgAKvaGcJz+inTW/V4mFvgAAAAC0EYzAnvOnvmEJzT4l8Ty9nO+lvr32hL7w4Gi/AAAAAH5X6sBOJp++RUbGPr7sL71GuZ69V4Wtvv4HcL8AAAAA2cDIwEsumL6vpsQ+P0wYvVitYL7VnUW/yLwYPzMzMz+ib6vAajemvn75yj4AWty8fKutvjfuWr5YhWq/AAAAABgSDcE9Ta6+VevaPvGYyLqcpim/uWaVPhSQML8AAAAAXkhvwTxVrL7XsNM+DiNJvMMWNL8MZYY+0xQpvwAAAACMYETB+citvgQB0D7Oqsi8H0tIvhgci75IOnG/AAAAAEa1JcHtFo2+lyS/PqD4J73WEUe94OM2vouTe78AAAAAIm2RwMtzer4zD7Y+gYoNveeotT0QfbC+ITxvvwAAAAD0qUnAasdrvsK6sD6Q6Pq8m9PnvEbYnb5MbHO/AAAAAGfMIsADmly+P56pPkMA47yO5nI9Ew11vvoYeL8AAAAAmOj9vxY5Wb4mCaw+eZhQvIZXFr923II9kY5OvwAAAACubbu/ZRZHvnCppT6Z7rS8YALnPfiAYj3T+H2/AAAAAEyqjL9OfTm+vvehPirWsLziZlG+CZ18vnGAcr8AAAAATKqMvyY9Lb64XZo+DguWu0+wrr43PwO/IrJJP6uqKj98JUC/K6g3vtPLpj44tpm8jjRePmkmIT/R/z6/q6oqPkyqjL/ej3G+aWXNPmLlODwbs9C+0FskPrAgZr8AAAAAEEFHwMJSVb4+UNU+WxGRPMEr577cgYQ+5ZlavwAAAABanXrAjnZfvokzsT4OCvG7IfoPvw00sz20fFK/AAAAAEp27L/lC72+4u3pPhiFkj0UKqW+Q1W7PpB6X78AAAAAhKS1wdPQvr7cLuw+7l+EPYh7IT4X1Ik+4zhzvwAAAACqfpnBYLKuvpTY7j73uog9vdm7PkF+6j0cVmy/AAAAAMJ5LsF8kKK+PNbuPqjQjz0+Aye+SleKPnfqcr8AAAAAPBIDwelcs74V0uw+HRqUPVdgab54xJM+rw9uvwAAAAD/olHBb9zMvoUVBz/RPdg9yvO5vP22nj7tUXO/AAAAACj+3MFK1su+MtoAP+fD2D2iXIC+aty5Ppe9Zb8AAAAAUkPVwdQXwr7biQA/rrK6PSlxzrxOqdU+841ovwAAAACC+ZzBqImuvhhU7z4HJIo9zq/rPtBqQj8oYeu+AAAAPsJ5LsH8qLe+knzyPrFWfD1M7UA+PIgWPjmVeL8AAAAAur9IweuPrb43Hf0+vK+ePVj6XD7sK9S8UeF5vwAAAAD8EijB6LexvucF+T72Q689chtrvczs3D5DeWa/AAAAAFd9YcEH4Lq+LwP8Pqt/sz2ANe88hSK9Pn7Gbb8AAAAAvSyFwSr/qr4uff4+lV6yPR0Ypr0FQuA+3zJlvwAAAAAmpUHBtVunvgSP9j6NyJw9B5KpvI/saz56Dnm/AAAAAFR4FMGCG7O+07ECP3RzkT0PpKM+Og11vny1ar8AAAAAGIY+wRrHsr7g2AI/yU6SPcQJOD8mEZY+SFshv83MzD0Yhj7BSzS6vndIDz+Co+k8LpDgPjC7x77yQU+/AAAAAEkMp8HMwMG+ptsOPwY/uzxq7OA+6bNqvgxdXr8AAAAAgjnCwRExur7yRw4/oPn9PCtU0j096ea+/fdivwAAAABKJZHBInLevvbTDD/EOmc9PmpnvfE/IL6Kbny/AAAAAC/s4sH1Ode+r9EKP7mkWD25XeW7xf1uvnXseL8AAAAAmELCwXXQzr5lvwg/xzZcPYUisD3E62a+mm54vwAAAACy5afBqGjBvqXHJD9ZR/k8JAnOveK02z4Wy2W/zczMPSauUMHOYMu+ABMjPxuwuLvA+Vy+0HCbvUE2eb8AAAAAWx69wfwszL5VCxw/ohLiPOqx6L4QcmQ+DsRcvwAAAACudsDBTFe4vk45BT8Yj4A98kS6PkTWeL4mM2a/AAAAAAjJWMF6Opu+h9/oPsduhj1XRz+9lzY4PiWKe78AAAAADt3mwJahvb5OkAk/BbZ4vFrunjyWoE2+e7x6vwAAAACcWozBcl20vhUHCD/WejC8sDWtPrB5x74tSlu/AAAAAEIlcMGuELG+ufYJP8qUpLomcyS+QDA3vgR+eL8AAAAA0SY3wUU4qb66Ywc/gYpquCbXAT4b/26+6c12vwAAAABEsSPBTNWhvhUxBT+G7O87qJcqPgUDpb7ajm6/AAAAACQEEsHtbpq+Wj8CPzIAQTxN8bA9Acilvmgycb8AAAAA0tIBwdLFkr6ytwE/trv6PMAqtL4aeSW9SWdvvwAAAAD/DcrAVLSNvpQG+T4XSeQ8F7laPv4g/b7Hs1e/AAAAACOJtsA4tYu+qib6PmYd8DxBJKw+i87uPfU9b7+rqqo9I4m2wHL8i74gL/g+XmXxPKAU0LyBy6G+eMtyvwAAAAAjibbAjuiHvpsv8T5SHf487LuSvsEfH76SA3K/AAAAABsdpMAIH6q+IKM0P6NDyDyIKgc+0nZcvsKzd78AAAAAqKXPwQUxqL4SRzA/w9rwPFxfBz7GlXK+QWZ2vwAAAAAuF7fBgE+mvu89LT/6jA89h/0lvtLw9D19wHq/AAAAAJU7ocH7Q5++4TspP5+UCj2/HgU+gliovSz0fL8AAAAAdmuQwVAXl74wpiI/DOT5PGU3q7xckY89bVB/vwAAAABW+IPBk3GUvsk4Ij8EyhM9muWuvQ0rZT4PjHi/AAAAAC5YacH425m+bLYlP+RsHT3GOYE9jGcRvQZUf78AAAAAYrmBwchFkb5QjR0/6nrrPICFjb2WYIc+K0F2vwAAAADa3VHB40iTvng/FD/EB7Y8bvLjvXhrPLxwZH6/AAAAAEP9KMEZ3Za+lsUPP21n0TxSug2+zixpvl6+dr8AAAAATfQWwcYgoL5swg4/ATnoPJlgNr7g7a2+d2tsvwAAAADvOAbBgI2bvq9SCj+jE/88yQdovpB5cr5I3HG/AAAAAKTc9MAv+7G+doIbPxFpDz2HozG/nBRuPuJ2Lr8AAAAAkwlEwUL/sL4fQhs/giiQPE2hlL43Yzu+gXRwvwAAAAAZLi/BEUyrvpf2Fj9Bm6E8EPVXvv0omr5DE26/AAAAAMZ3IMGpfdu+V2onP2cTjTx6q+A9Wo5Xvt+ueL8AAAAAWU+ewZkS0r7aliY/gb2tPAjygT5uHTi+VU1zvwAAAACmXo7BLJjEvscOJz/nkw49gAjwvp4ooL1mPGG/AAAAACL7Y8G7dL2+f/wiP0cT0jyFhti+pWo8vFr2Z78AAAAAJq5QwSsst76oeh8/Hh6oPKEEwb4ZIVu9SbdsvwAAAAAfLT/BcSKmvoGQEj/k2sI8VTtBvu0hv75Ch2i/AAAAANvcEsEq14O+h4boPpji8TzmbMu+hWAYvCLqar8AAAAA0LCSwAcjhL5Zt+E+SaBGPWG+D7+AtNc+oVI2vwAAAADWcJjAowV/vlXj3z5yv8U85KzavksT4T2awmW/AAAAAKougsDUene+YvfWPuONkTxbINS+nM4qPmIMZb8AAAAA9AdlwCnUZT6FRRI/IB4NPo3CsT0Nyzw/bHYrvwAAAACEejHBj3hmPuvyDz9cf+Y9xi1UPV1lfb8Prwe+AADAPiVpPsEpAkg+Z/MPP5lB7z3xoNC+OmYCP5gJQr8AAAAALYLbwBZXcD7OKQ0/L2iwPduaZz9Q3qI+FBqRPgAAAAA/bo3BR+FxPrkAED+qKs89Y5BPPzz+g74Jhwa/AAAAAE52+MENq3U+yYsVPxA8oD3EPT2/RPXuPoCV+L4AAAAA7ll6wdi0bD4NRBE/WbjHPcHrfz+PtQS8oYLAPAAAAAD+78zBeoFyPohPED/E5OU9I4MrPsbleL8uNie+AADAPoyEYcHxF1c+jYgQPzpm4D0rdBO/AigNP2J+Gr8AAAAA1esOwcjkgz4F8hc/OJyDPSjcFr93xgs/enIYvwAAAABKrq7BTUd+PkjQFj/XK5E9jHsvv0cs/z5w4Qe/AAAAAI9fksFVFHM+EZUaPy4Ihj2jy3y/GfwHPeHlHb4AAAAASuFwwfVtZj5o1x8/KiLAPFvVeb84ZF2+lTXvPAAAAAAf1sDB1QFtPt9rHT+RTTg9wudkvz2ikL5y3LE+AAAAAPR5lsHIVGg+We4aP/HSRj1K1nm/vIwbvqFCID4AAAAAFS+jwZu+VD7lBSM/GNo7PK1YR78WHta+IHbvPgAAAABFmxjC7FZaPtMkIj/DU2I7AyRbv9sXqL4rcsw+AAAAACKUBMJBWVk+G0ogP6xFxjyzzWW/qNrGvo0wVT4AAAAAeGQAwksGbj5NQyM/400VPX6leL8T1lK+91H0PQAAAAAy0efBsB9cPmgFIj88qJI7X2Tfvta8Jr/u7R6/AAAAAKbj3sGQoGw+4q0TP+ISzz25VX8/zQWSPWnBKDwAAAAAAK/7wS6ZXj6yXxI/e+flPcMYOL8F/+c+s90GvwAAAADBlgvB71WTvJv2CT+bM0c+ged5v6hdOr0ZMFm+AAAAAPbxTcCPdq28zPgMPwH8Uz4+tXq/dAksvJvaTr4AAAAAG5eBwBOoTrxYuAU/oMYyPrW+dL+97cC9BzCOvgAAAABhFwbAYJ4ivdiBHT8UgXI+ccBAv6bbjD5RCxm/AAAAAIiXYMEOuza9JZAZP2qZcD4uSVO/ccCOPWVxD78AAAAA2f42wd2TCb13FRs/3rZjPpmdP78wcim/PuMlvQAAAAD32R/BcDT2vLr0Fz9Fb08+Vgz5OhRNez8lSUO+AAAAALZzFcJCHgO9j5wRP3rsTz5FlXq/bahKvjEAVb0AAAAApI0rwTH127yKMC8/iYluPt3tG7/3Aza/keqzvgAAAABIKi7C6Av/vDAqJz9adWM+k3Bcv4pwbL4d7+e+AAAAAGB4x8F67be8UywoP0evZD7r0FW/q3TGPXKTCr8AAAAA3DfAwQeqA7zGVjA/aUhyPn+ulj4i0o++J9tpvwAAAADQN4nCCyX5vMR+LD+l24E+FoEAPoWfYr+cT+W+AAAAPpp6/8H6rBq9BE8cP1WqXj72o1G/gCgOv0F7FL4AAAAAtCA0weG3w7xmThI/T8FjPiIAeb/uXkM9xr5ovgAAAAB1Ra7A2mz/vC65Ej93/WY+lZNFvwNVfb4n9hW/AAAAACjw3cBCyvq8i5MsP7aggT5BSQ6/oxMhvwsWC78AAAAAmnr/wZT4Hr2+oyc/mN2IPmNvI794rYu+nT84vwAAAACw37PBgsj8vGIBLT8AM4Q+pRj5vlcQi73A+16/AAAAANOc58F/7fm8I/0sPygshD6n6Dc+aQWSvpwFcb8AAAA+05znwYbC9Lz30R4//oeEPjl+d7+JWn69rvF9vgAAAAA2rxrBaDnpvG4jHT+AQIE+xbx7v9d4YDzejjm+AAAAAIpPD8Enb9q8he8XP5yscT6N2Xi/1QHnPKOVbr4AAAAAfO3hwHT9B73TxiE/vl2KPvr7eL/4n4m84HZtvgAAAAAKyTPBJ58BvRNHID+sMIc+1aNzv+sYFT2ID5y+AAAAAIzPJsG7bky9lVsMP/nwRj4ZdEE/NJi5PtakC78AAIA+ODyTwWuaV71nvgo/+Oo4PjwpDL+xJVU/PmurvQAAAAAAsHvBsMsgPhL0+T7BRjY+6G/FvfeH/D65Ul2/AAAAAIrWGcHgShw+YLHxPtsxKz7eyqq9YpMDPx2PWr8AAAAAfg8EwZv2GT5kAuk+mW8iPiNF+j102AE/w2VavwAAAADqB+LAAx0lPggr5j4iMys+MlkTPm9xZj/OedK+AAAAAAKU28B3Fw8+oNDcPvVkCT570JG9HuU+P6WYKb8AAAAA+k+mwKkZHT6f1+I+HWMePsDc4D1S0Vw/Id78vgAAAABmNMDAU3odPg7B4D42Rxo+oDckP4KP3D6OgCK/AAAAPmY0wMAQsy0+JQbjPsTTSz6/wOE+DiNiPyHTIj4AAAAAzUMPwVluMD6k+Oc+GGI9Pi3hej48n2s/kgGcvgAAAADSnPjASPwqPrl35D4iZTw+bipbP3cx6r7TRnY+AAAAPgKU28BZbWc+ndntPl/5iT7wXNM+j49oP0KPhj0AAAAANll2wXULYT5nB+8+sBeAPhOejz6cVHM/zM4IvgAAAABoNVrBe9BpPh3s7D44oHg+UO6LPiRmaD9l3qK+AAAAAJAzQcEEqFw+5yDtPq3raD50VVs+iulxPyQ6fb4AAAAADgguwQ9bwj4OM+c+w0ikPtWVMr3F6XU/NIuMPgAAAADU1xTC1hzIPju56D4+yKA+4it+vrStYD+c7tG+AAAAANvVKcLgJr8+M7jmPq1TpT62xp6+pTZfP8AAwr4AAAAA1NcUwo6eTD5lb+s+KPdYPlamxj0A72Q/jq/fvgAAAACXSBzBEno+PjiC6D4CsU0+xPeoPaN2ZT+cCd++AAAAAOPCC8EDKAW+sxcSP9QgEr7Bo50+ofQ3v+qiH78AAAAA9P2WwLFF9b3ahw0/stj/vSJCrT0Q//++q6RcvwAAAABmlGnA7/b+vdTlDz9IUgi+0SdLPv0YIL+KMkG/AAAAALd4hcBR4g++CZIWP6X6Nr5rgkA+bDBYv99hAL8AAAAAHUjRwJ7xCb51ixM/kcsdvvcRkD6jOku/1QAKvwAAAAB5aqnAa4IIvvcTEz/Btgy+kCQrvyH83j6tUho/VVUVP/T9lsCbqO29Ud0HP3Pj9L2w/t28sP5dPZSHf78AAAAAknIrwBup5L1zLAc/Alfxvco0ED8jfh0+pNJPv6uqqj2ScivAIhXZvXm+Az8INOq9XXhpPcmdnr6793K/AAAAAIl+DsBLDc29948AP7hf5r1taDO9QuduvseueL8AAAAAqLHlv/Bjwr0MJfo+C4vevU+qrTtsSKy+bRFxvwAAAADU4rC/XTfBvZ5E9j7girq98SGuPuoGMD+uOSQ/zczMPsixHL+tRJa9S+XoPsILwL2O8QU9sh2rvmEicb8AAAAADPyBvjNwW73/kt8+X4C6vcu+Er5MOKu9u3N8vwAAAAAOF9E+uF0zvR2y2T4eMb29Y9ssvgRjMr6aWni/AAAAAMRFND/1Sg+9TLnTPjpxuL0BbhK+rCSVvoclcr8AAAAAAACAP13dT72BCuY+UfatvVIoYD4mOwE/g8NVv7B6cj5gbH0+JDqEvsFKAj8Jug89hYIVPWgnVT+deA2/AAAAAKjdPMJoIIG+hZABPyFy+zxmm5G9ZelRP/pmEb8AAAAAfIwdwqTXdL4kHQE/MKyzPMcdBb4dpkc/lb4cvwAAAAD4n+vBG0WGPpxEDD/W+OU9nko5P55Kub4gZhY/iFafPvhsqr9QnoY+6pMNP8U96D3pHXc/JUp7Puzitj0AAAAAeOa8wQmUl77zhro+d/0QvcDJND/fxiu/nlJnvs4qRz+4D/w9qeyWvs0uuj4ULAG9mZAxP2LHG78uYcW+5ZtJPyx08r7a2Jy+9yXFPqo4dby0QNc9Aul9v/7ek71cLYe+KN+dv4lbn74TtMQ+I5bTu7r2ZD/yXqc+00+cPkiUYj7WLa6/+7zDvlKPFT8325E8OR6avqsZlT0UanO/AAAAAAaIr8FLTMa+IdUUP6P/+zzG8qM+q0TNvpW7W78AAAAAZk/0wdkwxr7eAxk/TIijPCoWt77u6/w9JflsvwAAAABetqjBe0yyvtqNET8OoCo8R0cuvwtoLr8wxok+mJ92vaCZ6r2wTLy+sbMRP7rVW7r2N8E+bHhyu7ARbb/NzMw9nitlwaOswL4/7Qg/YRA+PCKiSj9qnAY/s3GfPlosbT4sYfG+26q1vkgtCz9goyo8EZcgP/tx+75Huho/xKqUPtzm0b76eZi+h8EjP/yn0zyoBV+/30bQvt6+jD7C1UU/kGytP/AElr6xrhY/oTobPLJPXr+/BOW+DCNbPochPz+dsnQ/X4uSvqofGT8ID8Y8zVoCviuPQj4ON3m/AAAAAOKIPMHqwoq+rfLjPsNEcD0gCdu+LFeMPq9+XL8AAAAAinCwwFz9kr71lOU+mZyFPapNFb4Z00A+WKJ4vwAAAAD6dMrAOrhhvU4zEz9c72Q+cyKZPpZr5b5orFc/XGdNPwDiqL8JZ2K9fZsiP+ALjj7+zyK/+hX3vuwoGr8AAAAAV4Vjwi3rV71r+SU/4RuMPnVvZL89/+W+QXU1vQAAAACW4F7CAeQyPkt47z5H6UI+Ws8HvwTT777b3TS/hyE/P52ydD8ZFxg+MsPuPgwbNT4O9Gw+VRC4vntsZz+fKEQ/taEVQGF2Aj6Xruw+bOMwPmgKk74SpAy/FuBIP+WbST8sdPK+fjcHPkjV7D4DKDM++tDVvpMkGb8kFS8/zipHP7gP/D1hMjg+D8/ZPhbCbj5epwc/PXE7P3IV2z4AAAAAygI9wY7WST61Atg+CU1wPsM6Ij9ghyc/+jPTvgAAAAACVx7CmLQyPqOp3z6QSV4+/T/mPvc4Vz/ta5o+AAAAAAScJMEQEYI+8IjpPtY6pD5E4Zw+1VZvP7hMN74AAAAAqXi0wTOkbT7csOI+eM2nPhjnRz9a2vW+W5bMvszlMb24WPq/cxBxPjOB5D5MlKk+iC09P4sQ477H1gG/IPAHvdTSib/5P3Y+WM/vPu/ZhD44uQ0+9nddP6rW9r4AAAAAiApWwZ+ehD79Ceg+F+uGPlnXFb/A586+m/Izv8LVRT+QbK0/fpGCPqT/6j5Xh4I+XNcUv9w1z74ysDS/wtVFP5BsrT9Ifo4+NivvPqqlmz4auR4/cpRIP01ZKL0AAAAAlSiRwXJziD6Wnug+fE6sPhIZtT5Fa20/qgr5vQAAAACkitDB8IyNPhL75j6jaqU+I+mMPMmuG79uLEu/zipHP7gP/D3HQQY+yI3cPl5xGj4hzq6+GdMRvxJlPz/lm0k/LHTyvu/mBT6PfNU+qz36Pc0ZBL69AQ8/l79RvwAAAADQv43A/ITtPROUzT6xEuI9/CdjP19l3b7VDCQ+zOUxvbhY+r8tNvo9AqfMPkQs7D2LLwi+LS7ZPnFQZb8AAAAAXMVswIXc6b39wRI/AJgfvn4pOb+lsso+utcQv0iUYj7WLa6/AAAAAAEAAAACAAAAAAAAAAIAAAADAAAAAQAAAAAAAAADAAAAAQAAAAMAAAACAAAAAQAAAAIAAAAEAAAAAQAAAAQAAAACAAAABQAAAAYAAAAHAAAABQAAAAcAAAAGAAAABwAAAAgAAAAJAAAABwAAAAkAAAAIAAAACQAAAAgAAAAKAAAACAAAAAkAAAAKAAAACgAAAAkAAAAAAAAACQAAAAoAAAAAAAAACwAAAAwAAAANAAAACwAAAA0AAAAMAAAADgAAAA8AAAAQAAAADgAAABAAAAAPAAAAEQAAABIAAAATAAAAEQAAABMAAAASAAAAFAAAABAAAAAVAAAAFAAAABUAAAAQAAAAFgAAABcAAAAYAAAAFwAAABYAAAAYAAAAGQAAABoAAAAbAAAAGQAAABsAAAAaAAAAHAAAAB0AAAAeAAAAHAAAAB4AAAAdAAAAHQAAAB4AAAAfAAAAIAAAACEAAAAiAAAAIAAAACIAAAAhAAAAIgAAACEAAAAfAAAAIQAAACIAAAAfAAAAHwAAAB4AAAAjAAAAHQAAAB8AAAAjAAAAIwAAAB4AAAAdAAAAJAAAACUAAAAmAAAAJAAAACYAAAAlAAAAJQAAACYAAAAnAAAAJQAAACcAAAAmAAAAJgAAACgAAAAnAAAAJgAAACcAAAAoAAAAJwAAACgAAAApAAAAJwAAACkAAAAqAAAAKAAAACcAAAArAAAAKAAAACsAAAApAAAALAAAAC0AAAAuAAAALwAAADAAAAAxAAAALwAAADEAAAAwAAAAMQAAADAAAAAvAAAAMAAAADEAAAAvAAAAMQAAADIAAAAzAAAAMgAAADEAAAAzAAAANAAAADUAAAA2AAAANAAAADYAAAA1AAAANwAAADEAAAA4AAAAOAAAADEAAAA3AAAANwAAADEAAAAyAAAAMQAAADcAAAAyAAAAOQAAADoAAAA7AAAAOQAAADsAAAA6AAAAOwAAADoAAAA5AAAAOwAAADkAAAA6AAAAOgAAADwAAAA9AAAAOQAAADoAAAA9AAAAOQAAAD0AAAA8AAAAOgAAADkAAAA8AAAAPgAAADkAAAA/AAAAQAAAAEEAAABCAAAAQAAAAEIAAABBAAAAPgAAAD8AAAA5AAAAOQAAAD8AAAA+AAAAPwAAADkAAAA+AAAAQwAAAEQAAABFAAAAQwAAAEUAAABEAAAARgAAAEcAAABIAAAARwAAAEYAAABIAAAASQAAAD4AAAA/AAAASQAAAD8AAAA+AAAAPQAAADIAAABKAAAAMgAAAD0AAABKAAAASwAAAEwAAABNAAAASwAAAE0AAABMAAAATAAAAE4AAABNAAAATAAAAE0AAABOAAAATgAAAE8AAABQAAAATgAAAFAAAABPAAAAUQAAAFIAAABTAAAAUgAAAFQAAABVAAAAUgAAAFUAAABTAAAAUgAAAFEAAABTAAAAUgAAAFMAAABUAAAAVgAAAFcAAABYAAAAVgAAAFgAAABXAAAAWAAAAFcAAABZAAAAVwAAAFgAAABZAAAAWQAAAFoAAABbAAAAWQAAAFsAAABcAAAAWQAAAFwAAABbAAAAWQAAAFsAAABaAAAAWwAAAFoAAABdAAAAXAAAAFsAAABdAAAAWwAAAFwAAABdAAAAWgAAAFsAAABdAAAAVgAAAFcAAABYAAAAVgAAAFgAAABXAAAAXgAAAF8AAABgAAAAXgAAAGAAAABfAAAAYAAAAF8AAABhAAAAXwAAAGAAAABhAAAAYgAAAGMAAABkAAAAYgAAAGQAAABjAAAAZQAAAGYAAABGAAAAZgAAAGUAAABGAAAAZgAAAEYAAABnAAAAZgAAAGcAAABGAAAAZwAAAEYAAABoAAAAaAAAAEYAAABnAAAAZwAAAGgAAABpAAAAZwAAAGkAAABoAAAAYwAAAGQAAABqAAAAYwAAAGoAAABkAAAAVAAAAFMAAABVAAAAVQAAAGsAAABsAAAAVQAAAGwAAABrAAAAbAAAAGsAAABtAAAAawAAAGwAAABtAAAAbAAAAG0AAABuAAAAbQAAAGwAAABuAAAALAAAAC4AAAAtAAAALQAAAC4AAAAnAAAALQAAACcAAAAqAAAALQAAACoAAAAuAAAALgAAACoAAAAnAAAAJwAAACoAAAArAAAAKQAAACsAAAAqAAAAbwAAAHAAAABxAAAAcAAAAG8AAABxAAAAcgAAAHMAAAB0AAAAcgAAAHQAAABzAAAAcwAAAHUAAABwAAAAcwAAAHAAAAB2AAAAdQAAAHMAAAB2AAAAdQAAAHYAAABwAAAAcAAAAHUAAAB3AAAAdQAAAHAAAAB3AAAAeAAAAHkAAAB0AAAAeAAAAHQAAAB5AAAAdAAAAHkAAAB6AAAAeAAAAHkAAAB6AAAAeAAAAHoAAAB5AAAAegAAAHkAAAB0AAAAewAAAHwAAAB9AAAAewAAAH0AAAB8AAAAfgAAAH8AAACAAAAAfgAAAIAAAAB/AAAAgQAAAIIAAAB8AAAAggAAAIEAAAB8AAAAfgAAAHsAAACCAAAAfgAAAIIAAAB7AAAAggAAAH8AAAB7AAAAggAAAHsAAAB/AAAAgwAAAIQAAABxAAAAhAAAAIMAAABxAAAAhQAAAIYAAACHAAAAiAAAAIkAAACKAAAAiAAAAIoAAACJAAAAiwAAAIwAAACGAAAAjAAAAIsAAACGAAAAhgAAAIUAAACHAAAAjQAAAI4AAACPAAAAjQAAAI8AAACOAAAAkAAAAJEAAACNAAAAkQAAAJAAAACNAAAAjgAAAJIAAACIAAAAkgAAAI4AAACIAAAAkwAAAJQAAACGAAAAlAAAAJMAAACGAAAAlQAAAJYAAACXAAAAlQAAAJEAAACWAAAAkQAAAJUAAACXAAAAkQAAAJcAAACWAAAAlgAAAJcAAACYAAAAmAAAAJcAAACWAAAAmQAAAJoAAACbAAAAmQAAAJsAAACaAAAAnAAAAJ0AAACZAAAAnAAAAJkAAACdAAAAngAAAIwAAACfAAAAjAAAAJ4AAACfAAAAoAAAAKEAAACiAAAAoAAAAKIAAACjAAAAoAAAAKMAAAChAAAAoQAAAKMAAACiAAAAogAAAKQAAAClAAAAowAAAKIAAAClAAAAogAAAKMAAAClAAAAogAAAKUAAACkAAAApAAAAKUAAACmAAAApwAAAKgAAACpAAAApwAAAKkAAACoAAAAqQAAAKgAAACjAAAAqQAAAKMAAAClAAAAqQAAAKUAAACoAAAAqgAAAKsAAACsAAAAqgAAAKwAAACrAAAArAAAAKsAAACtAAAAqwAAAKwAAACtAAAArgAAAK8AAACwAAAArgAAALAAAACvAAAArQAAALEAAACyAAAAsQAAAK0AAACyAAAAqAAAAKUAAACjAAAAowAAAKUAAACmAAAAowAAAKYAAAClAAAApgAAAKUAAACkAAAAswAAALQAAAC1AAAAtgAAALcAAAC4AAAAtwAAALYAAAC4AAAAuAAAALcAAACzAAAAtwAAALgAAACzAAAAswAAALUAAAC0AAAAuAAAALMAAAC0AAAAswAAALgAAAC0AAAAtAAAALkAAAC6AAAAtAAAALoAAAC5AAAAuwAAALwAAAC9AAAAuwAAAL0AAAC8AAAAvgAAAL0AAAC/AAAAvQAAAL4AAADAAAAAvQAAAMAAAAC/AAAAvgAAAL8AAADAAAAAwAAAAMEAAADCAAAAwwAAAMAAAADCAAAAwAAAAMMAAADBAAAAwQAAAMMAAADCAAAAxAAAAMUAAADGAAAAxAAAAMYAAADFAAAAxwAAAMgAAAAGAAAABgAAAMgAAADHAAAAyQAAAMoAAAAeAAAAHgAAAMoAAADJAAAAywAAAMwAAAAfAAAAHwAAAMwAAADLAAAAzQAAAM4AAADPAAAAzwAAAM4AAADNAAAAQAAAANAAAADRAAAA0QAAANAAAABAAAAATQAAANIAAADTAAAA0wAAANIAAABNAAAAXAAAANQAAABbAAAAWwAAANQAAABcAAAAXgAAANUAAADWAAAA1gAAANUAAABeAAAAbAAAANcAAADYAAAAbAAAANgAAADXAAAAjAAAANkAAACUAAAAlAAAANkAAACMAAAA2gAAAJwAAADbAAAA2wAAAJwAAADaAAAAkwAAAJQAAACKAAAAkwAAAIoAAACUAAAA3AAAALIAAACoAAAAqAAAALIAAADcAAAAqAAAAN0AAACgAAAAoAAAAN0AAACoAAAA3QAAAN4AAADfAAAA3wAAAN4AAADdAAAA4AAAAOEAAADiAAAA4gAAAOAAAADhAAAA4gAAAOEAAADgAAAA4gAAAOEAAADgAAAA4wAAAOQAAADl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hQAAAH4AAAB2AAAAgwEAAHYAAAB2AQAAgwEAAH4AAACJAQAAdgAAAEQBAAA7AQAAhQAAAH0AAABsAAAAfgAAAH0AAAB+AAAAgwEAAH0AAACDAQAAgAEAAH0AAACAAQAAgQEAAH8BAACCAQAAhwAAAIMBAACEAQAAgAEAAH4AAABsAAAAfQAAAH4AAAB9AAAAgwEAAGwAAAB9AAAAfwEAAGwAAAB/AQAAhwAAAIUAAAA7AQAAhwAAAIcAAAA7AQAAhQEAAIUBAABsAAAAhwAAAJABAACFAQAARAEAAIUBAAA7AQAARAEAAJABAABsAAAAhQEAAGwAAABoAAAAiQEAAGwAAACJAQAAfgAAAI4BAAB4AQAAiQEAAI4BAABEAQAAeAEAAEQBAACOAQAAkAEAAGwAAACQAQAAaAAAAIkBAABoAAAAjgEAAJUBAABiAAAAkAEAAJUBAACQAQAAjgEAAGUAAABcAAAAYgAAAJkBAACQAQAAYgAAAJABAACZAQAAaAAAAJkBAACiAQAAaAAAAGgAAACiAQAAjgEAAI4BAACiAQAAlQEAAGIAAACVAQAAlgEAAGIAAACWAQAAZQAAAGUAAAAQAgAAXAAAAJkBAABiAAAAXAAAAJUBAACiAQAAlgEAAGUAAACmAQAAEAIAABACAACmAQAApwEAAJkBAACuAQAAogEAAK4BAABcAAAAogEAAK4BAACZAQAAqwEAAKsBAACZAQAAXAAAALYBAACyAQAAXAAAAFwAAACyAQAAqwEAAKsBAACyAQAAswEAALMBAACyAQAAtAEAALMBAAC0AQAArgEAALMBAACuAQAAqwEAAK4BAAC0AQAAXAAAALQBAAC2AQAAXAAAALgBAACyAQAAtgEAALIBAAC4AQAAUgAAAFIAAAC5AQAAsgEAALkBAAC0AQAAsgEAALQBAAC8AQAAtgEAALwBAAC4AQAAtgEAAFEAAABSAAAAuAEAAFIAAABRAAAAwQEAAMEBAADEAQAAvAEAAMEBAAC8AQAAtAEAAMEBAAC0AQAAUgAAAFIAAAC0AQAAuQEAALwBAADEAQAAUQAAALwBAABRAAAAuAEAAFEAAADHAQAAwwEAAMEBAABRAAAAwwEAAMEBAADDAQAAxwEAAMQBAADBAQAAxwEAAMcBAABRAAAAxAEAAEEAAAA/AAAAwwEAAD8AAAAvAAAAwwEAAEEAAADDAQAA0AEAAEEAAADQAQAA1gEAANYBAAA/AAAAQQAAAC8AAADQAQAAwwEAACQAAADWAQAALwAAACQAAAAvAAAA1gEAANYBAADQAQAALwAAANYBAAAgAAAAJAAAACQAAADZAQAA1gEAACQAAADaAQAA2QEAANoBAADWAQAA2AEAANoBAADYAQAA2QEAANkBAADYAQAA1gEAAOYBAADbAQAAIAAAANoBAAAkAAAAIAAAANoBAAAgAAAA1gEAACAAAADbAQAA5gEAAOcBAAAJAAAAIAAAAOkBAAAJAAAACAAAAOkBAAAIAAAA5wEAACAAAADpAQAA5wEAAOcBAAAIAAAACQAAAOcBAAAIAAAACQAAAO4BAAAJAAAA6QEAAAkAAADuAQAAIAAAAO4BAADpAQAAIAAAAAgAAAAJAAAA8AEAAPABAADyAQAACAAAAAgAAADnAQAACQAAAAgAAADyAQAA8AEAAAgAAADwAQAA9QEAAPIBAAAIAAAA9QEAAPUBAADwAQAA8gEAAPABAAAJAAAA8gEAABACAACiAQAAXAAAAJYBAAARAgAAZQAAAKYBAABlAAAAEQIAAKIBAAAQAgAAEQIAABECAACWAQAAogEAABQCAACmAQAAEQIAACQCAACnAQAApgEAABQCAAAkAgAApgEAAKcBAAAeAgAAGgIAABACAACnAQAAGgIAABECAAAfAgAAFAIAACQCAAAeAgAApwEAABoCAAAfAgAAEQIAABoCAAARAgAAEAIAACICAAAkAgAAFAIAACQCAABOAAAAHgIAABoCAAAeAgAAIgIAACICAAAfAgAAGgIAACICAAAUAgAAHwIAACQCAAAiAgAATgAAAB4CAABOAAAATAAAAB4CAABMAAAAJwIAACcCAAAiAgAAHgIAAEwAAAAiAgAAJwIAACICAAAuAgAAMAIAACICAAAwAgAATgAAAE4AAAAwAgAATAAAAEwAAAAxAgAAMwIAAC4CAAAiAgAAMwIAADYCAAAzAgAAIgIAADYCAABMAAAAMwIAADECAAAoAAAAMwIAADMCAAAoAAAALgIAAC4CAAAxAgAAMAIAADECAABMAAAAMAIAAEACAAAoAAAAMQIAAEcCAABAAgAAMQIAACgAAABAAgAARQIAACgAAABFAgAAQAIAACgAAABAAgAAJQAAACUAAABAAgAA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8gEAABACAACiAQAAXAAAAJYBAAARAgAAZQAAAKYBAABlAAAAEQIAAKIBAAAQAgAAEQIAABECAACWAQAAogEAABQCAACmAQAAEQIAACQCAACnAQAApgEAABQCAAAkAgAApgEAAKcBAAAeAgAAGgIAABACAACnAQAAGgIAABECAAAfAgAAFAIAACQCAAAeAgAApwEAABoCAAAfAgAAEQIAABoCAAARAgAAEAIAACICAAAkAgAAFAIAACQCAABOAAAAHgIAABoCAAAeAgAAIgIAACICAAAfAgAAGgIAACICAAAUAgAAHwIAACQCAAAiAgAATgAAAB4CAABOAAAATAAAAB4CAABMAAAAJwIAACcCAAAiAgAAHgIAAEwAAAAiAgAAJwIAACICAAAuAgAAMAIAACICAAAwAgAATgAAAE4AAAAwAgAATAAAAEwAAAAxAgAAMwIAAC4CAAAiAgAAMwIAADYCAAAzAgAAIgIAADYCAABMAAAAMwIAADECAAAoAAAAMwIAADMCAAAoAAAALgIAAC4CAAAxAgAAMAIAADECAABMAAAAMAIAAEACAAAoAAAAMQIAAEcCAABAAgAAMQIAACgAAABAAgAARQIAACgAAABFAgAAQAIAACgAAABAAgAAJQAAACUAAABAAgAARQIAAEACAABHAgAAKAAAAEUCAABAAgAAKAAAACgAAABHAgAAJQAAACgAAAAlAAAARQIAAEcCAAAxAgAALgIAAC4CAABLAgAARwIAACUAAABHAgAASQIAACUAAABJAgAAQgIAAEICAABJAgAAlAAAAEICAACUAAAAJQAAACgAAAAlAAAASwIAACgAAABLAgAALgIAAEsCAABJAgAARwIAAJQAAABNAgAATwIAAJQAAABTAgAAWwIAAFsCAABVAgAAJQAAAFsCAAAlAAAAlAAAACUAAABVAgAASwIAAE0CAACUAAAASQIAAE0CAABYAgAATwIAAFsCAABJAgAASwIAAFsCAABLAgAAVQIAAFsCAABNAgAASQIAAFwCAABYAgAATQIAAFwCAABPAgAAWAIAAE8CAABcAgAATQIAAE8CAABNAgAAWwIAAFECAABmAgAAYQIAAFECAABbAgAAUwIAAFsCAABRAgAATwIAAGYCAABRAgAAYQIAAF4CAABPAgAAXAIAAF4CAABcAgAATwIAAGkCAAByAgAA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AGcAAABmAAAAaAAAAGkAAABrAAAAaAAAAGsAAABqAAAAbAAAAG0AAABvAAAAbAAAAG8AAABuAAAAcAAAAHEAAABzAAAAcAAAAHMAAAByAAAAdAAAAHUAAAB3AAAAdAAAAHcAAAB2AAAAeAAAAHkAAAB7AAAAeAAAAHsAAAB6AAAAfAAAAH0AAAB/AAAAfAAAAH8AAAB+AAAAgAAAAIEAAACDAAAAgAAAAIMAAACCAAAAhAAAAIUAAACHAAAAhAAAAIcAAACGAAAAiAAAAIkAAACLAAAAiAAAAIsAAACKAAAAjAAAAI0AAACPAAAAjAAAAI8AAACOAAAAkAAAAJEAAACTAAAAkAAAAJMAAACSAAAAlAAAAJUAAACXAAAAlAAAAJcAAACWAAAAmAAAAJkAAACbAAAAmAAAAJsAAACaAAAAnAAAAJ0AAACfAAAAnAAAAJ8AAACeAAAAoAAAAKEAAACjAAAAoAAAAKMAAACiAAAApAAAAKUAAACnAAAApAAAAKcAAACmAAAAqAAAAKkAAACrAAAAqAAAAKsAAACqAAAArAAAAK0AAACvAAAArAAAAK8AAACuAAAAsAAAALEAAACzAAAAsAAAALMAAACyAAAAtAAAALUAAAC3AAAAtAAAALcAAAC2AAAAuAAAALkAAAC7AAAAuAAAALsAAAC6AAAAvAAAAL0AAAC/AAAAvAAAAL8AAAC+AAAAwAAAAMEAAADDAAAAwAAAAMMAAADCAAAAxAAAAMUAAADHAAAAxAAAAMcAAADGAAAAyAAAAMkAAADLAAAAyAAAAMsAAADKAAAAzAAAAM0AAADPAAAAzAAAAM8AAADOAAAA0AAAANEAAADTAAAA0AAAANMAAADSAAAA1AAAANUAAADXAAAA1AAAANcAAADWAAAA2AAAANkAAADbAAAA2AAAANsAAADaAAAA3AAAAN0AAADfAAAA3AAAAN8AAADeAAAA4AAAAOEAAADjAAAA4AAAAOMAAADiAAAA5AAAAOUAAADnAAAA5AAAAOcAAADmAAAA6AAAAOkAAADrAAAA6AAAAOsAAADqAAAA7AAAAO0AAADvAAAA7AAAAO8AAADuAAAA8AAAAPEAAADzAAAA8AAAAPMAAADyAAAA9AAAAPUAAAD3AAAA9AAAAPcAAAD2AAAA+AAAAPkAAAD7AAAA+AAAAPsAAAD6AAAA/AAAAP0AAAD/AAAA/AAAAP8AAAD+AAAAAAEAAAEBAAADAQAAAAEAAAMBAAACAQAABAEAAAUBAAAHAQAABAEAAAcBAAAGAQAACAEAAAkBAAALAQAACAEAAAsBAAAKAQAADAEAAA0BAAAPAQAADAEAAA8BAAAOAQAAEAEAABEBAAATAQAAEAEAABMBAAASAQAAFAEAABUBAAAXAQAAFAEAABcBAAAWAQAAGAEAABkBAAAbAQAAGAEAABsBAAAaAQAAHAEAAB0BAAAfAQAAHAEAAB8BAAAeAQAAIAEAACEBAAAjAQAAIAEAACMBAAAiAQAAJAEAACUBAAAnAQAAJAEAACcBAAAmAQAAKAEAACkBAAArAQAAKAEAACsBAAAqAQAALAEAAC0BAAAvAQAALAEAAC8BAAAuAQAAMAEAADEBAAAzAQAAMAEAADMBAAAyAQAANAEAADUBAAA3AQAANAEAADcBAAA2AQAAOAEAADkBAAA7AQAAOAEAADsBAAA6AQAAPAEAAD0BAAA/AQAAPAEAAD8BAAA+AQAAQAEAAEEBAABDAQAAQAEAAEMBAABCAQAARAEAAEUBAABHAQAARAEAAEcBAABGAQAASAEAAEkBAABLAQAASAEAAEsBAABKAQAATAEAAE0BAABPAQAATAEAAE8BAABOAQAAUAEAAFEBAABTAQAAUAEAAFMBAABSAQAAVAEAAFUBAABXAQAAVAEAAFcBAABWAQAAWAEAAFkBAABbAQAAWAEAAFsBAABaAQAAXAEAAF0BAABfAQAAXAEAAF8BAABeAQAAYAEAAGEBAABjAQAAYAEAAGMBAABiAQAAZAEAAGUBAABnAQAAZAEAAGcBAABmAQAAaAEAAGkBAABrAQAAaAEAAGsBAABqAQAAbAEAAG0BAABvAQAAbAEAAG8BAABuAQAAcAEAAHEBAABzAQAAcAEAAHMBAAByAQAAdAEAAHUBAAB3AQAAdAEAAHcBAAB2AQAAeAEAAHkBAAB7AQAAeAEAAHsBAAB6AQAAfAEAAH0BAAB/AQAAfAEAAH8BAAB+AQAAgAEAAIEBAACDAQAAgAEAAIMBAACCAQAAhAEAAIUBAACHAQAAhAEAAIcBAACGAQAAiAEAAIkBAACLAQAAiAEAAIsBAACKAQAAjAEAAI0BAACPAQAAjAEAAI8BAACOAQAAkAEAAJEBAACTAQAAkAEAAJMBAACSAQAAlAEAAJUBAACXAQAAlAEAAJcBAACWAQAAmAEAAJkBAACbAQAAmAEAAJsBAACaAQAAnAEAAJ0BAACfAQAAnAEAAJ8BAACeAQAAoAEAAKEBAACjAQAAoAEAAKMBAACiAQAApAEAAKUBAACnAQAApAEAAKcBAACmAQAAqAEAAKkBAACrAQAAqAEAAKsBAACqAQAArAEAAK0BAACvAQAArAEAAK8BAACuAQAAsAEAALEBAACzAQAAsAEAALMBAACyAQAAtAEAALUBAAC3AQAAtAEAALcBAAC2AQAAuAEAALkBAAC7AQAAuAEAALsBAAC6AQAAvAEAAL0BAAC/AQAAvAEAAL8BAAC+AQAAwAEAAMEBAADDAQAAwAEAAMMBAADCAQAAxAEAAMUBAADHAQAAxAEAAMcBAADGAQAAyAEAAMkBAADLAQAAyAEAAMsBAADKAQAAzAEAAM0BAADPAQAAzAEAAM8BAADOAQAA0AEAANEBAADTAQAA0AEAANMBAADSAQAA1AEAANUBAADXAQAA1AEAANcBAADWAQAA2AEAANkBAADbAQAA2AEAANsBAADaAQAA3AEAAN0BAADfAQAA3AEAAN8BAADeAQAA4AEAAOEBAADjAQAA4AEAAOMBAADiAQAA5AEAAOUBAADnAQAA5AEAAOcBAADmAQAA6AEAAOkBAADrAQAA6AEAAOsBAADqAQAA7AEAAO0BAADvAQAA7AEAAO8BAADuAQAA8AEAAPEBAADzAQAA8AEAAPMBAADyAQAA9AEAAPUBAAD3AQAA9AEAAPcBAAD2AQAA+AEAAPkBAAD7AQAA+AEAAPsBAAD6AQAA/AEAAP0BAAD/AQAA/AEAAP8BAAD+AQAAAAIAAAECAAADAgAAAAIAAAMCAAACAgAABAIAAAUCAAAHAgAABAIAAAcCAAAGAgAACAIAAAkCAAALAgAACAIAAAsCAAAKAgAADAIAAA0CAAAPAgAADAIAAA8CAAAOAgAAEAIAABECAAATAgAAEAIAABMCAAASAgAAFAIAABUCAAAXAgAAFAIAABcCAAAWAgAAGAIAABkCAAAbAgAAGAIAABsCAAAaAgAAHAIAAB0CAAAfAgAAHAIAAB8CAAAeAgAAIAIAACECAAAjAgAAIAIAACMCAAAiAgAAJAIAACUCAAAnAgAAJAIAACcCAAAmAgAAKAIAACkCAAArAgAAKAIAACsCAAAqAgAALAIAAC0CAAAvAgAALAIAAC8CAAAuAgAAMAIAADECAAAzAgAAMAIAADMCAAAyAgAANAIAADUCAAA3AgAANAIAADcCAAA2AgAAOAIAADkCAAA7AgAAOAIAADsCAAA6AgAAPAIAAD0CAAA/AgAAPAIAAD8CAAA+AgAAQAIAAEECAABDAgAAQAIAAEMCAABCAgAARAIAAEUCAABHAgAARAIAAEcCAABGAgAASAIAAEkCAABLAgAASAIAAEsCAABKAgAATAIAAE0CAABPAgAATAIAAE8CAABOAgAAUAIAAFECAABTAgAAUAIAAFMCAABSAgAAVAIAAFUCAABXAgAAVAIAAFcCAABWAgAAWAIAAFkCAABbAgAAWAIAAFsCAABaAgAAXAIAAF0CAABfAgAAXAIAAF8CAABeAgAAYAIAAGECAABjAgAAYAIAAGMCAABiAgAAZAIAAGUCAABnAgAAZAIAAGcCAABmAgAAaAIAAGkCAABrAgAAaAIAAGsCAABqAgAAbAIAAG0CAABvAgAAbAIAAG8CAABuAgAAcAIAAHECAABzAgAAcAIAAHMCAAByAgAAdAIAAHUCAAB3AgAAdAIAAHcCAAB2AgAAeAIAAHkCAAB7AgAAeAIAAHsCAAB6AgAAfAIAAH0CAAB/AgAAfAIAAH8CAAB+AgAAgAIAAIECAACDAgAAgAIAAIMCAACCAgAAhAIAAIUCAACHAgAAhAIAAIcCAACGAgAAiAIAAIkCAACLAgAAiAIAAIsCAACKAgAAjAIAAI0CAACPAgAAjAIAAI8CAACOAgAAkAIAAJECAACTAgAAkAIAAJMCAACSAgAAlAIAAJUCAACXAgAAlAIAAJcCAACWAgAAmAIAAJkCAACbAgAAmAIAAJsCAACaAgAAnAIAAJ0CAACfAgAAnAIAAJ8CAACeAgAAoAIAAKECAACjAgAAoAIAAKMCAACiAgAApAIAAKUCAACnAgAApAIAAKcCAACmAgAAqAIAAKkCAACrAgAAqAIAAKsCAACqAgAArAIAAK0CAACvAgAArAIAAK8CAACuAgAAsAIAALECAACzAgAAsAIAALMCAACyAgAAtAIAALUCAAC3AgAAtAIAALcCAAC2AgAAuAIAALkCAAC7AgAAuAIAALsCAAC6AgAAvAIAAL0CAAC/AgAAvAIAAL8CAAC+AgAAwAIAAMECAADDAgAAwAIAAMMCAADCAgAAxAIAAMUCAADHAgAAxAIAAMcCAADGAgAAyAIAAMkCAADLAgAAyAIAAMsCAADKAgAAzAIAAM0CAADPAgAAzAIAAM8CAADOAgAA0AIAANECAADTAgAA0AIAANMCAADSAgAA1AIAANUCAADXAgAA1AIAANcCAADWAgAA2AIAANkCAADbAgAA2AIAANsCAADaAgAA3AIAAN0CAADfAgAA3AIAAN8CAADeAgAA4AIAAOECAADjAgAA4AIAAOMCAADiAgAA5AIAAOUCAADnAgAA5AIAAOcCAADmAgAA6AIAAOkCAADrAgAA6AIAAOsCAADqAgAA7AIAAO0CAADvAgAA7AIAAO8CAADuAgAA8AIAAPECAADzAgAA8AIAAPMCAADyAgAA9AIAAPUCAAD3AgAA9AIAAPcCAAD2AgAA+AIAAPkCAAD7AgAA+AIAAPsCAAD6AgAA/AIAAP0CAAD/AgAA/AIAAP8CAAD+AgAAAAMAAAEDAAADAwAAAAMAAAMDAAACAwAABAMAAAUDAAAHAwAABAMAAAcDAAAGAwAACAMAAAkDAAALAwAACAMAAAsDAAAKAwAADAMAAA0DAAAPAwAADAMAAA8DAAAOAwAAEAMAABEDAAATAwAAEAMAABMDAAASAwAAFAMAABUDAAAXAwAAFAMAABcDAAAWAwAAGAMAABkDAAAbAwAAGAMAABsDAAAaAwAAHAMAAB0DAAAfAwAAHAMAAB8DAAAeAwAAIAMAACEDAAAjAwAAIAMAACMDAAAiAwAAJAMAACUDAAAnAwAAJAMAACcDAAAmAwAAKAMAACkDAAArAwAAKAMAACsDAAAqAwAALAMAAC0DAAAvAwAALAMAAC8DAAAuAwAAMAMAADEDAAAzAwAAMAMAADMDAAAyAwAANAMAADUDAAA3AwAANAMAADcDAAA2AwAAOAMAADkDAAA7AwAAOAMAADsDAAA6AwAAPAMAAD0DAAA/AwAAPAMAAD8DAAA+AwAAQAMAAEEDAABDAwAAQAMAAEMDAABCAwAARAMAAEUDAABHAwAARAMAAEcDAABGAwAASAMAAEkDAABLAwAASAMAAEsDAABKAwAATAMAAE0DAABPAwAATAMAAE8DAABOAwAAUAMAAFEDAABTAwAAUAMAAFMDAABSAwAAVAMAAFUDAABXAwAAVAMAAFcDAABWAwAAWAMAAFkDAABbAwAAWAMAAFsDAABaAwAAXAMAAF0DAABfAwAAXAMAAF8DAABeAwAAYAMAAGEDAABjAwAAYAMAAGMDAABiAwAAZAMAAGUDAABnAwAAZAMAAGcDAABmAwAAaAMAAGkDAABrAwAAaAMAAGsDAABqAwAAbAMAAG0DAABvAwAAbAMAAG8DAABuAwAAcAMAAHEDAABzAwAAcAMAAHMDAAByAwAAdAMAAHUDAAB3AwAAdAMAAHcDAAB2AwAAeAMAAHkDAAB7AwAAeAMAAHsDAAB6AwAAfAMAAH0DAAB/AwAAfAMAAH8DAAB+AwAAgAMAAIEDAACDAwAAgAMAAIMDAACCAwAAhAMAAIUDAACHAwAAhAMAAIcDAACGAwAAiAMAAIkDAACLAwAAiAMAAIsDAACKAwAAjAMAAI0DAACPAwAAjAMAAI8DAACOAwAAkAMAAJEDAACTAwAAkAMAAJMDAACSAwAAlAMAAJUDAACXAwAAlAMAAJcDAACWAwAAmAMAAJkDAACbAwAAmAMAAJsDAACaAwAAnAMAAJ0DAACfAwAAnAMAAJ8DAACeAwAAoAMAAKEDAACjAwAAoAMAAKMDAACiAwAApAMAAKUDAACnAwAApAMAAKcDAACmAwAAqAMAAKkDAACrAwAAqAMAAKsDAACqAwAArAMAAK0DAACvAwAArAMAAK8DAACuAwAAsAMAALEDAACzAwAAsAMAALMDAACyAwAAtAMAALUDAAC3AwAAtAMAALcDAAC2AwAAuAMAALkDAAC7AwAAuAMAALsDAAC6AwAAvAMAAL0DAAC/AwAAvAMAAL8DAAC+AwAAwAMAAMEDAADDAwAAwAMAAMMDAADCAwAAxAMAAMUDAADHAwAAxAMAAMcDAADGAwAAyAMAAMkDAADLAwAAyAMAAMsDAADKAwAAzAMAAM0DAADPAwAAzAMAAM8DAADOAwAA0AMAANEDAADTAwAA0AMAANMDAADSAwAA1AMAANUDAADXAwAA1AMAANcDAADWAwAA2AMAANkDAADbAwAA2AMAANsDAADaAwAA3AMAAN0DAADfAwAA3AMAAN8DAADeAwAA4AMAAOEDAADjAwAA4AMAAOMDAADiAwAA5AMAAOUDAADnAwAA5AMAAOcDAADmAwAA6AMAAOkDAADrAwAA6AMAAOsDAADqAwAA7AMAAO0DAADvAwAA7AMAAO8DAADuAwAA8AMAAPEDAADzAwAA8AMAAPMDAADyAwAA9AMAAPUDAAD3AwAA9AMAAPcDAAD2AwAA+AMAAPkDAAD7AwAA+AMAAPsDAAD6AwAA/AMAAP0DAAD/AwAA/AMAAP8DAAD+AwAAAAQAAAEEAAADBAAAAAQAAAMEAAACBAAABAQAAAUEAAAHBAAABAQAAAcEAAAGBAAACAQAAAkEAAALBAAACAQAAAsEAAAKBAAADAQAAA0EAAAPBAAADAQAAA8EAAAOBAAAEAQAABEEAAATBAAAEAQAABMEAAASBAAAFAQAABUEAAAXBAAAFAQAABcEAAAWBAAAGAQAABkEAAAbBAAAGAQAABsEAAAaBAAAHAQAAB0EAAAfBAAAHAQAAB8EAAAeBAAAIAQAACEEAAAjBAAAIAQAACMEAAAiBAAAJAQAACUEAAAnBAAAJAQAACcEAAAmBAAAKAQAACkEAAArBAAAKAQAACsEAAAqBAAALAQAAC0EAAAvBAAALAQAAC8EAAAuBAAAMAQAADEEAAAzBAAAMAQAADMEAAAyBAAANAQAADUEAAA3BAAANAQAADcEAAA2BAAAOAQAADkEAAA7BAAAOAQAADsEAAA6BAAAPAQAAD0EAAA/BAAAPAQAAD8EAAA+BAAAQAQAAEEEAABDBAAAQAQAAEMEAABCBAAARAQAAEUEAABHBAAARAQAAEcEAABGBAAASAQAAEkEAABLBAAASAQAAEsEAABKBAAATAQAAE0EAABPBAAATAQAAE8EAABOBAAAUAQAAFEEAABTBAAAUAQAAFMEAABSBAAAVAQAAFUEAABXBAAAVAQAAFcEAABWBAAAWAQAAFkEAABbBAAAWAQAAFsEAABaBAAAXAQAAF0EAABfBAAAXAQAAF8EAABeBAAAYAQAAGEEAABjBAAAYAQAAGMEAABiBAAAZAQAAGUEAABnBAAAZAQAAGcEAABmBAAAaAQAAGkEAABrBAAAaAQAAGsEAABqBAAAbAQAAG0EAABvBAAAbAQAAG8EAABuBAAAcAQAAHEEAABzBAAAcAQAAHMEAAByBAAAdAQAAHUEAAB3BAAAdAQAAHcEAAB2BAAAeAQAAHkEAAB7BAAAeAQAAHsEAAB6BAAAfAQAAH0EAAB/BAAAfAQAAH8EAAB+BAAAgAQAAIEEAACDBAAAgAQAAIMEAACCBAAAhAQAAIUEAACHBAAAhAQAAIcEAACGBAAAiAQAAIkEAACLBAAAiAQAAIsEAACKBAAAjAQAAI0EAACPBAAAjAQAAI8EAACOBAAAkAQAAJEEAACTBAAAkAQAAJMEAACSBAAAlAQAAJUEAACXBAAAlAQAAJcEAACWBAAAmAQAAJkEAACbBAAAmAQAAJsEAACaBAAAnAQAAJ0EAACfBAAAnAQAAJ8EAACeBAAAoAQAAKEEAACjBAAAoAQAAKMEAACiBAAApAQAAKUEAACnBAAApAQAAKcEAACmBAAAqAQAAKkEAACrBAAAqAQAAKsEAACqBAAArAQAAK0EAACvBAAArAQAAK8EAACuBAAAsAQAALEEAACzBAAAsAQAALMEAACyBAAAtAQAALUEAAC3BAAAtAQAALcEAAC2BAAAuAQAALkEAAC7BAAAuAQAALsEAAC6BAAAvAQAAL0EAAC/BAAAvAQAAL8EAAC+BAAAwAQAAMEEAADDBAAAwAQAAMMEAADCBAAAxAQAAMUEAADHBAAAxAQAAMcEAADGBAAAyAQAAMkEAADLBAAAyAQAAMsEAADKBAAAzAQAAM0EAADPBAAAzAQAAM8EAADOBAAABAAAAAIAAACeAgAAbA8AAB0AAAB3aWxkX3JvY2tfZmFjZV8wMl9kaWZmXzJrLmpwZx8AAAB3aWxkX3JvY2tfZmFjZV8wMl9ub3JfZ2xfMmsuanBn1yS9PoZQ4j5GAVo9NQfMvpG04T6H5U0/q1Y6P5ojMj9yQsg+SQrKPhiupD1W8LS+P3ANP5ZAQT8Gxy8/CDwwP4mD3T6eUuQ+77umPQvKvz5beNY+scFTP6XttD68D+M+/sGfPtEL0T4GhDc9DvcBPqwYyD65Y2k/fws6PxVJJT+vyaA+Ml+4Ph7K9j1jmY281TJTP7+bED8PUCs/U7YgP4bmnz4h7d8+RjT2PEuqgT4EhiO/zP05Px7oPz/LsiY/stzmPj6oyj6qiC49YEQ9P7RB4z7vnwE/MdNfPZD+Hz74VuI+Zn71PpwwGD03pA8/YzsPP2wqHD+MuMI+J/LfPtt+Hj4mrvQ+Ag44O49Dij61ZEI+iaZxP+hcOj9ejVk/hUFIPkTY9T495h08BaK0Plrn2T1B/G0/rR1TP2wzQj++WEQ+jxDyPkPWvTyxe9A+RfgYvriqZj8/C1g/vVBZP8Lsxz4Fk6o+TqQ6PnG14D5MKxM/i8kwP0BVJD/lhFQ/8tjbPv5Rzj7VGco9DBMXPnqjEj/vaU4/Akc7PvzEoT4oAOA+mMzwPjiIgz1L4aU+ANdsP5mJSj4dDbk+VJDhPnoGzj4HwsM+zjsOPvgN6b1NaWo/j17FPpJsJj9Roi4/8ELAPtGyrD5QvVQ+CbQEP9dMvr4eKUU/michP7znKD/sJcA+l66QPpPfRD4niW0/nD29vlI7Sr2MMo0+M8DsPQV1xj6ykpU+jTNBPlA3UD/Z/Jy+gCX9PtieZj7Hsx0+tv3HPjHhkj55+nU+dFJ2Pw2EIb7PXWM+EDW1PgoY+D4GCd0+72mTPg4y6z1psjU/fjcsPtsfLz/HGbw+QrYlPk3cyT5VII8+MKQsPm6FTT/pqEi+iycQPxMWqj7YbUA+gF/tPulJPD4t/7E9G5V2vVo2TT9URRg/0HIyP0AeAD05Duk+QceNPlZybT13uWQ/Lt2+PSL24D6g/L8+DCAHPsgT0T5+4XQ+TaEpPmBJcD8olGQ+DKeGPszeMT/EHN89Kp7uPgQVzj47kYo8rNSNPs5NSD6m1HA/95iPPYQIDj5E0JU+LL2+PsfHpj0gJTk/bHAvP8n7rj1PpzM/roYgP5kHzD7edYE+3u9BPiexEj+fVTI/UwndPi0VGD/wwaU9NDjBPreNgT746Uc+JIEzP5OECz/hXOs+6nr6PlBGPj2t+cY+1zltPmxkZT5582g+Dg0sP3JlND8FkgM/UPNGPd4j0j4Kg40+CqQDPn5sYD940/O+1jWMvcF/vT5yHj4+f2C0PokcrT7QRRg+K3Yzvzsjzr6xrxY/VF4qP2zhTz9GSZ4+g4uYPnAbWz6t0RG+LNdUP71/CT/pTjE/zcluP5J2jz63iLE+gA3/PQybbT6YdE++VY1zPwPWQD/D/VQ/3WK1PoWaiD5WYIY+h48BPt8Ujr6qzXM/Qpr6Pn+8Lj9sW6U+4E1oPtifhD4ohOs+MHthvio1XD+6CLs+4DIePlZQpD43pnk+WsuIPnAgsj26xbi9W/t9P2y0AD+oXCs/DAyUPjaUXj7+dYg+XIiMPs2ONb8vPSY/5/gOP9Yr5T5IlL4+W96FPg0RfT4lQgA/C7Rbv6GP5D0xFjg+uC09PldErj4d3IE+1fuKPourGT9Y2Hm9rSZMP1L51T7oAQ8/Dhu0PgrDeT6eAXA+3JrWPojYGD/XGS8/6F3OPiCe4z1GAgU/OpzhPhrp7L0NnW0/DB8SPlz4rz49V/M9YKdSPbfg9j7YS/I++U4NvdYxPz++ANW9USQoP2XCeT3CLKI9aNAAP0LCzz5+wTC9lFH7PqIGzT43FUY/SlDUPVir1z12NgM/QfK5Pschi71LfHA/VLBhvmFzhj6fBg0+OL7pPf+cAz8kMtU+DyC/vRGseT+rfTu+NlX9PQtU+T0YVJc9IYcAP/Wpqz5XtRK9ebpYPzhK6j1tEQU/fQcHPtQSEz4jR+I+yanPPtIVVDyjUG8/Em5nPo09jD5qI3Q9GGUQPuFj6z5s8OU+0osHPNrWXz93j+2+eYERPga4Sj0AxO89taj0Pil/9j7nRQ+8d1VFP5LKpb7jcAw/bQsqPQzzrj2U5/0+K3yOPvazdbyQEFk/ygHNPWhGBT+gwcE+9Iq7PVDi6T5pIwc/nkj2vLhCPz8csXK+gPoeP0JpQj9salA/wc/jPqhyBz/JCJy79EptPz9N8r28U7Y+qDNFPx1HSz+OqvY+AFoHP3wTTb2ePyw/giHIPjHKID8gwsY+kEviPs83Bj9hmQ0/rK6AvWEcr76+/1Y+9XpqPyxW+j58e/4+Hrv4PuIlDT9QRJe8hgldP1BUmj57Hc8+z/ZXP71qQj9K3QE/TfIHPzejjb0oLbs+Ea8xv1bDHj+A1EA+SLdOPjSCBz8JaAg/tqdQvfrNuz04d8++f9xoPz9saj0A+cw8HB77PqwsFT+Xhj69YYnDPmzQFT/SHjc/qjVaP3QANT+f1Po+dl8QP31nE72WWXE+D26BPjw5cD9Ig10/yO41PzeH6j4sfws/rVyRuu0D0D5aNGm/UTiSPeTsVT+kCkU/adcEP7YmGD++xpG9GEEpP1zXBj5nFT0/estYP8W0Lz8Dyfk+etQCP0XxQ7zmmuY+j5UzP5NjDT9cHQI9AHiTPdvu6D4bBv4+jz2LO+rwKT+M5As/r7YCP24zhj65faU+Dk7+PlMHIj/0M429H2CwPrXOUb/2buo+VQRGP7CRCz8GpOo+H/AWP4Pr0Lw/kGY/w79BPo9NyD5Mp1k/BEk7P3buAT82xiU/h6pqvXYTULwz+X+/UtLeO8CPNT+g8sE+aijgPhvNID/9xAG9wr8rPy8W7r7x3xM/MWs+P6ggBz9gZ/E+J0YlPzyBOr3URh4+tlfMvkteZz+pIjQ/MO/KPoaUBT/LmBo/Xo5GversLT+gp5g9s986P6q7Vj+eazE/KCkHP9EcJD/R3Jq9KLt+P/tT2jxtNcQ9FE9BPwnw8j62DeI+HCEtP8wrIr1fpzM+k9ksP65qNz8swCs/PTnOPk9B3D7kgSU/bVtRvKD9Rj+K/xG/D/2HPsR1Lz9G+tk+OoAHP0jGLT+KTwG+uqR/P7kLEbwQCVW9FsE2P/5Grj5eoQg/7ugkP+/D470PVnw/4McHPrkx1T1UDkY/hPMBP/f54j46swg/BigRPWEoNz+0QfO++yEDPww5Vz+WCEU/IkAKP7LuFj/ev+O9bntuPuU57j7/nVo/TEs+P36Saz+Pff4+ME0uP6P+Mr25f6u8cAsPPz89VD/g/S8/RgPEPgNEAD+MxzQ/3k2jvSH3hj3DgTU/jr0zP0JWLj+OIrs+CnHuPlhQMj/787+9x2HfPsCiIT9wHiQ/DBoqP3bVvz7cpQI/dOgwP9eLqb1wZZs+wUC1Prp2Yj88eTE/Zvu7PiBTBT9MkSs/iUxXvUGYzL1x0h4/ViRHP+YyND9Cvr4+hfMGP6KzNz+bTe+9kCYnPxLQAj/tHw8/YpYwPzFhrD7n0uA+gWMVP2DLQju9iqw+6SomPwWXLj+Jj1s/iY1AP3vzsz7XUxM/Q1gauqCJQb5p+TA/L4kyP8kHVT+HD04/vLaePrSnDz+lfFg8ox9yvVnqvz4/2mw/vpRUPwlNVT+ziro+fzgNPxQXHj3D9dW+yWOqvRiZZz/G9lw/ajhPP5cikD4cWAM/YoVVPG5Pbb55Hti+SV1gP75JWD+XeFE/tfm1PjmrBT/ClhE9ScuiPisSRr4pnG0/wYVdP458Tj+HdqE+/8YEP3Ol8zyYoAk9VBTQPNfFfz/o0l0/0DlZPw5txz7YRg8/fIfzPOYLxD7BYJQ8w3FsP5yEXT/Eoko/K7PPPn4+BD/Zwl09/eRDvnqHp73WZXo/5v9ZP15BRD/g9N4+ufsPP0MVGj30b0w/dboHP6HdkT7W3WA/BD1EPz0SzT4cUxk/Pw71uyHIxz616my+4SRkP8h2Sj970ik/QxrSPqClGj9R69S8GyP7Pt0TMD94/Ag/GklVP1ihQT8FWaA+SLgYP384XbvAJx0/sBxFvgT8Qz+NDzo/OjMhP00Rxz7g2SU/8Tr+u+MCST7cNC++CSt3P7QMLD/oJ+Q+UIS1PowNIj+lji680PqjPZS7Qz5BcXo/oBcrP++N7z4C+dc+dP40PzlYlr2ae668IWEfP9JCSD9cCSQ/qoPKPuevtD5Ouy4/b5w7vSvj8D0EsU0/ZGYVPy3kCT8Q4u8+gHa5PoWZNT+Sh7u9nwqkPTmZZz+HRNY+1JD7PjVr7T5nXL0+Q4EyP1KvoL0MNYA9pERbP7omAz9gMB4/gBTZPs6H2T4Y3jw/xOvVvbaMPD+pmd2+ohIFP9ShHj8Wwb0+Kn2sPrf9ND/3tIe9X2XmPRUlYz98A+U+bPa2PhIe/T4J/KU+4UYsP7sn2rxmYpY9jiRGP9kAIT9ztAs/QxLdPmmWRj7/CFU/Os/DvcQLlb7J6Rc/IBtAPxO1Xz0MwyE/ExxyPmyMVj9KS969fn3RPgC5gT3iBmk/pbWSPZLPND8Ho2k+JRVhP3fLMr7QYxW+9ztvPwM7pj7F11g9i+QFP4bGkD7+KCo/y34ePZOECD9B5le/rV2HPbHqHD+pfTw/LlSoPkrCKD9lOwM9GglLP8/nG7+1SR08VG92P1Dfez4lNqI+TxMkP91OibvFcCg/lBxmPe49QD996VI/A2yvPgIinj79OzY/bI8wvTu8Xj/eGLc+9rWtPvfuCT98yAk/f1qOPmcLGz9NQgY9mv8WvbP+X74zn3k/dohQPzBkIT9Bo7k+2u4BP3KPOzxY+2U+vkJYPORveT/KiUg/5m43P7joqD7cUfw++9odPeOOgT6Nfy08Vad3PxWRUz8OTjw/J5eiPuLv9T67KTI80A4IP3uDeD6fwk8/HpZHPxhnLD9SI7k+bHf6PkjK7DywARo+GNDKvmbiZz/pnUY/iGw1P2HQxT5Mo/U++hnAPGjlkL7XoUU+IINwP0p6Qj8sYzg/IOqQPtsf9T4Gy6g8/4EAv1SP9j6Z6Tc/slVLP1K/JD+IxlE+7sxNP6q9372CPxY/njV2vtfrRT+QXjg9HHVcP82QcT6GXUs/3KIAvmzgNj/PqT09CcAyP2S8jD7zZ0c/+J4sPkcxVT+dEOq9duO8voL0ST4Chmg/93aCPQlXMT+EtUY+OTtTP3+t2r2THAw/elrmvrCpND83toc9YntbP/cXJj5v2Uw/qWO7veRf/b1q3Is+6Dd0P0VDWT0QwVM/lLNFPpn9ST889cC9lHy/vcRHsD5LJ28/Kb0aPW6iWD/tgQ4+Vr9QP4FG/L138MO+l32MPvPWYT8aWJg91dFPP9FHtj3kO0g/q9jWvX4F1r0KuBE/+MVQP3tXZD17CEc/S7+MuiDbVj8Y1E6+VeqpvkdYJj5L4m0/FQ0APrdZNz9zYSM+QURfPw7PM76Div09YzwsP7S5Oj+yUAc+AHNTP0ta+T13bVY/hscevgUc4r7c/jc/bnoJP61G0z370kw/sp3xPc+tXD953TG+yf1Uvs+Osz69wGk/gn8DPs3iSz92++49vGZjPycEUL5aOFC+wnboPq8SXj/2xSA+ehNMP+zPrT12wlY/dewpvg3NCL4KEw6/ezFSP9737z3St0U/4sruPb5Laj+DT2i+n8aDPvnd8j4BhVc/0EXBPiO7VD/+7B8+L1psP7accb4ayG2941gFPntifT/MBMM+rEdcPwzPTT4RdGQ/zVdUvhuWBr5SVGo/6t7CPhPpIT69Q1s/+XBSPviibD+8S3a+t64NP/+Hfz5hbEs/6K2hPuPyYT8s1n4+3EliP65aTb6R5A0/fw9VP2TUMDzHjTQ+xpgBP47Tiz7HOmM/BJhZvqQqXDxeEPY9Sx9+P7gDgz4NZMM+KZx7PpK0ZT++tmW+/pwivaQOXj+H9P0+NfgqPkIKYz+XBXc+egJBPyWH4708+BY+XmZrP9CHuj7F3Ro/Vs4pPwbudD6p80Y/HIYbviYmOTwawWA/Yg71PjBndz/MRCs/JbxLPsb8QT9k1NG9pVPhPjkQ9jxRv2U/mPz/PeyEOD86QUI+ULpBP1zrsr2MCZQ+txB/PtefbD/KGwQ+fTw2PyVeOD7TPTk/BDOCvR3ger7pKkU/dMEWP3Tk4z5KfKA+P8AzPTnXMz2Z9sU+kxFuvjAAOj+PhSU/iuKqPhCX5T1rZry43Q2DPGNHwz5GGzi+s6WXPm4kcD833Lo+OJjTPfaMUj2o6AM65VDTPhnK3b2KzhQ/pnROPzV/qj7AB6M9Us14PvIGNj8Ol128Xy65PTyr771fL30/M5oRPwKQsz6611U+aqwzPxKr+7zdjG4+kCcQP5b5Sj8Iqhg/bx0FPwaJaz7JHjU/s9TvvJEAlT4hokq/wZEJP2b6ND91Dfs+Vj1OPnk7MD8/8r67JekqP161kb5hHjA/c0MMP4olDz8sQYE+/cNMP0azHL4h7yU/fbi6vnghKz8LHrg+jw1TP4a1xD3rBEM/dgDevdDXob50agw/XCtGP2+hHz2NsEc/IDL7PdAhQz/Gw7i9jxgmvligXj7+ZnY/yQILPaKPTD8l/6c9jukvP+K+t712CRG/4AxavivJSz9YR7A+IYxXPwjQIT5SBC8/jVIgvefAD7+jP1M+dCNNPxRg+T5Zrjs/UL0aPZowYj9qXk2+zpqmvkhvIr/leTM/BpO2PjK/RT+QHSM8oaVgP6SuUb7dy10+RNzVvm3kYT/rLbc+C+BAPxjRnr2+VGE/CGJ0vnntCL/pfoa+XJVNP0tnFD8FUjg/q/ovPaYUaj86Ele+oPFrvuQX8j62uVk/TrcUPyQdTz9J/qe9/1RWP24ddL50292+Jf26PvjsUj9aqa8+qEcvPxNPpr2FjGg/vU6Avr5DGr/vwYY+g95AP24GGj9WfDg/wSeKPWPPZD+HxUi+tjbnPSadnj4Tr3E/3C64PoiqSj9W/Ic9iGFsP5muVr7IPHA+LTPXPvxjYD8sLxU/k89SP/74jb2rKEw/CkVMvp271L5jfA8/TGU3P3vNyz2TkCs/OvwjveJEPz/HqyW+oRleviuh4z7te14/11RkPWajLz8/k5+9mAQ1PyF8Ib7OllS90acJv0duVz/ic0U+yvUwP6iYZT0LFkI/BwLnvTjIGL4s6gU/uc9WP34NJz1UKkE/epgnvYzKLj865xO+xMy+vjt9xD4fS1g/wpusPjCPQD9pR+y7Hdw1P3x0EL4yrYs9Db5jvckBfz+b4kA+wdg8P4A1Jz2V0y8/j1zjvfgsMb5r/oE+EJ5zP8eirz42MU8/bh0dPnghdj+QZnC++UgvP7vrkj7YgSs/IcoZP5tWZD/LKEo+ZqV1P459gL7v4KI+qAD7PrC7Tz8pgxc/akNsPw67rj2w6HU/t8pvvh0ifz3ubpC+rBV1P5XCHD9UVVk/aeczPUwOdT8QJXm+11oNPgp+MT8DEDU/5d4eP7/1UD8VkKc9CNJtP13JYr697wk/75TYPkCAOj9nBRY/NoZWPykNWT7OFHg/vm2Lvm0YRD/ya/i+5+jXPiw5GT+5LnA/hgNQPtTPfz+CiZC+tfkdP5ej5z7n0SQ/AP8eP2YtcD+vDqk9qL5/P41Lfb5+qrE+xGrtPouxUD8rNyQ/UBJbP6NGDj61h3M/NBtqvryEDD/ndRa/jCgYPzpOGD8v0WI//kWDPrDkbj9owYW+wzg0vc4RQz9GZiU/YeBLPsITZT8zH2g+FSd8P43TlL4Y2Tk/gBIPv2czzT5OARs/hyB0P/guTL1ydXo/8NCSvpBfyT4aPb28PktrP1+0KD/CBz8/kfP/vH0Ndj+2JIO+IcudPq+6JT+4czI/RIUiP72lQj9gojs9YBh9P/wCfL4hI1y+PuDjPfJieD/aniU/ywFUP9Tc8zmLwH8/AoWMvtodBL8Ffco+X4BCP/NvKz+n5Uo/0pDBvflAcD9bMY2+KE4Bv0Jm5j0GD1s/OKQvP+bH7D6NUJm9jvZ3P+W/jr7mL408nWsIP/aTWD/twjQ/Xn/sPgVkOr0Q330/DgCTvnsOBT5L9pw+a2RxP2ZiOz8XB/A+I9qOvRhbfD9gdI++dutbPgVRCb+K8VA/19ERP9ac1D4aHqa9LxV3P773a76gkx8/Loosvrp5Qz8GyT4/aAcvPsbQor22uns/4HN6vqgpBj+QEb8+y/tDP8JQQD9cSio+8XV3PoCofz/2B5u+fv3dvCuRGD8cdE0/vKAdP4azdz/diXA+imUUP+TSvDw4FUM+2IA8v1g0Jj81lEw/v7FIP2prlj5gQxY/BZbaO4uzOz+9JxC/Ny3DPhIxPT8C0iw/9+x7PpCpGj91WKE8cQj5O+274zzH5H8/TyBOP7h3Jj+CK1A+BxgbP4Pp8Dy7cHi+hJJ/vt/9bz+8Sj8/mslLPzANaT5SLgM/RBMuPLq0ij5QE/88P0x2P1NHVD/vMmc/llpYPmgCDD8bcsw7qe9rPu3ArL5gqGk/BwZMP7t4ZT+IHVc++wEJP7fCTTx5ouU+LsXAvhiETz81YU0/FM1nP+Rxdj7rHw4/1CQjPM0W4j1o0sS+BaJqPxxBTT/15V8/1A1GPsqqGD+NunM8kAXPvWvu1r7h52Y/8Q9jP7OhSz/TZI8+sQoFP+3YCD2NNck+mW0hP8JVKz/Ltlc/bDxgP+YzcD44FvY+eBXxO5TAo70CcTe+jQZ7Pyi8VD8t1DY/RMd8PuKV+z4u7LQ8gzsbvXLtCT5Ee30/QQdbP+tNZj/FZZI+2k/zPiSLNDzaQCG/eYanPkFTND/M5ks/uuQjPxoSVT6ga+s+U92FPI5FlL54x4e+CXBrP0i2Tj9jhRc/BPmQPphBHz+z8S880P3FPuageL2Mkms/tO5aP51X+j4O5U4+h74kP2iUAT0u1oe+MvRcvX9wdj9ESr4+3J52P8a6eD5WdSI/bbcSPQELNb4P4hK6l/d7P/JpAD+vN2g/0dCbPoMJLz8AS7k87KFCPyOqvr0qlCQ/GnFGP7yyGz/DhWI+g+oiPynmLzzXWuQ9uc5ZPyd1Az+6iIs+ftpzP+xiTD6UryY/SmpBOyCYOT4g1Cu/dwE4P7wgkj5icnI/aeyRPlVmIz+1DAs9x3QnvNNBD74LeH0/YOJAP6qzJz/yEJg+ZiUuPyP4wLuAiXo/vaggPhvhBz6dsnU/RHmNPmieQj61eTA/KKfKvBLusb5jKRA/GO8/P95fHT9wMTM/cO5hPeDYlz7VgxQ+E6HWvNE+Nj/oqDM/04OmPrQ0uD4vWQA+HKipPmvN6j0Gb4I+fvknPxzYNT+OxPo+tTPMPsSnDT06jp4+YIDnPXzyFb4Pk14/4JbxPlkzpD4vpKw+r8XaPSwMuj52lM09nLRIvZ6JUT8WiRI/+vE+P2wD/j49dZo90kmyPnfinT3yuEM8hvt3P4f4fT7wqR0/hebWPgKYHT63k7M+NdULPpnKbr1paTw/CassP6JaPD9yNgI/6HAlPgyruT4CIZs9nxhdPwjArL6Bv78+HlY6P6GIBz/M/To+vDXAPqCoqj0BNS8/PVg5v1xVsD02qj0/7DEIP1dsDz6TB6M+SzwDPn7TvL2oP2U/6uzePvi4wj7EdLk+Rq/LPabimj5ySyM+421SvgkHXT8u7es+1tizPn4xwD7yV+E9ACSRPukwNT48PrW97isiPynIRD+j5rQ+ij7JPtB6Iz1w2rU+NNw8PfbZAb/hXq4+Y6pKP36hHj+aZMo+1pYSPn1Cqj4uBsI9pedqvqSqTz+0swk/fAQNP9G92j5hOF4+UEKpPuRtCT4EtGa+kCloP+1Rtj52EC4/xCcjP7/xwT37B34+IFQtPtnG/75cd0K+Ul9YP9G0/T4EtfI+opAdPrYh0D4gxgE9tgPyvhPb4D6VlUM/eApJP20yCT8QXAE+zFfdPvCOujzXHRQ/oAOUPpw+Qz9qFB8/dowDP8e4qD0M6uE+QoWFO80uDD7Al3A+eFp2P2FO2D5ovgc/0Y9BPXiSyz5hC/w8jFGFPueTMT5FJnM/wQEEP1BUCD9s4Qk+5rH4PrSUeDzhNjY/P3aHPDvEMz+21wg/d/IrP3Ez8j2ySOc+slo4PNp+rD5luD2/L6wUP9dl0j5MjQQ/QU2lPYrN4T5kaMk8FFPsPvuUEb8gTC4/xl/XPvTsCD8ywR0+UpLiPtmwKzxntRC+bgkFPjA9ez8b4UE/8t01P6D/+T2KU/E+YYwsPbYIIj9rTcs+IiQqP87iyz7yegY/J6Z8Ps1f5j5ryHI8xwwcvd1xYz9gLeo+rNxKP92/HD/PxE09tWPfPtiq9DwiB+g9bWF7PjF3dj8c+9s+SmwNP/JHGz6ArSM/LANQO6vMWL4edpe+y3VuPwimkD66p2c/zGT4PYtkGD93hKs7P4iRvqW9nb23pXQ/4+xBP2grWj9hr/09iqIOP5O5MbsjJtK+9upXPqMdYz/Nqjk/BNxDP0j9JT5E6Bk/bYFqPN/zpL5RKjy+sb1tP3eiWj/+T1k/cc8lPd7v9z5zi587Gwq0vqP9Kj+Z6Sc/n7zKPsHdET+8RaI9LZIEPwaY6roYsrK+yfkzP9mfHj+GEb4+8LcMPziT6j2OCAQ/asn4Or/iqLrroyA/SFNHP03YEz/s7UE/8SakPSnFBz+xTPi8aPSXvug6Wj/VWtw+2q+1Ph5QDj8o/em8YrcDP8YOhL0LwlC+DXy1PpueaT/m4T4/T4haP531pz1IWRg/AEw+tJWZV77iQzy9FPx5P8BvJD80xFw/c/2JPXGnDT/ywCW9jKOoviHGXL9q08Q+Ef4iP8rgOj+JrBo+YBEFP/aKlzvkOHO+s1Etv7xSMj8Dxks/7ol1P6/bIj2KfRE/K4v9u7lzGL4Mb6c9xEd8P3kVLj9RBGE/j266PapaID+ZN5+8VXG5PuXS+r4DAUs/P8GLPhgmXz9urmo9wRofPxVqsbxsIsq+qhXZPpCpUD+Qpoo+HVZZP7OHKz6Oxgg/8hDuPPPKTL04S3O/yjqdPmp/XD+6sWg/CMV+Pmyqsj6WuxM+MWqVPq39Y7/kmrI+RnFFP0deNT/J1Hs+/jisPlzwMT6n0RK/ap+tPi/nPj+TnE0/e9lDPzd4kT7qcqQ+bbpHPnXXMz/1SDU/rAyRPe0YHz+IPTk/kmKUPpvIzj6/KEI9PSgpPybubT5FtjY/zqI6PyPhID/SeJU+/jPIPnifwz2yVpk+6h5QPxSv/z7KQzQ/MKscPyCZiz6GULk+w+IfPqqjoz6/WfO9bqhwP9cfLT+WHxc/czN/PrkEyj4VLJ09Es5uPfJEGz9G/Uo/BPI5P53MFj+8vI4+AjfjPmXsIj3IlV296c8IP5nuVz85i0Q/zikgP7BGaT6WUN8+iFoWPajUBr4uM3M+TmF2P8m1Rj/h7hc/8QNsPs6hzz4WTg09l19tPm4yGb2713g/BtZAP9R5FT94I1c+TcHPPtAoaj2cgXM+msqhPSrVdz/S7kI/Ch4SPz0a3D36dS4/E4e5vfUmVb/KvJa79cYNP+56rD7oRFo/0Jcivp5a/T5IG529gYPLvrwFzj7cHVM/d4KTPrV/Mj/EPQi+vB73Php7gL3OSai+JOUdPjuIbj90ZZI+BqEyP0ag/r1+fQM/Uo6OvZJYhruzy8w89+p/P2kYRj6CIDc/0gmQvWwmDT8Cbom9i3BNvqhVlD7Wk28/4ykfPyCMYz/d1Ji9ptEVP0MKr71VYPS+YiO5PoEHTT+CAYE+YFk/P+My8r1o/Qs/CeS4vRVRP74wfTM/wSgwP7i6ZD6bRzc/SfDCvXOF/D63NYu91hYYP2djvT4+3DY/jb42PrZFPD/jE5y9B7kFPzWXkL29hBC9kPkVPg0UfT+qesw+nEJQPxJ+ib1I9fk+pvNXvT04kr5BtzQ/D+4lP6pD8z6SmkI/f+02voXK4z7A1Yq9Nm4FvnwVXz97IfI+kBXaPnAQNz9KUSa9BwoQP0H7Wb0r7gW/96nmvu4xOT8bYyw/yBpmP/4nq73k7wc/JiBuvdD9Qz6vsG+/SMiWPpDHVz5h2j0/WP00vjVgBz8z/Ma9Rk/Tvm7Imj549ls/dWZWPqoNLT/Rd929ngDgPuITBL0+b5K9xuFLPwy7GT8Ect0+9dMpP5IfgTzVluk+mN5uPIAQBz/CPei9S4ZXP7Re1j6fiBI/xLC8PDzl8T6v4+g8+tuVvneVIT+H4Tc/bLzRPsfMEz9vAVE6WvzePnN6/zwU4ia+IWXdPgMHYz/U8pA+/JtAP7I7Lr2CS9k+AqM6PE30y72nHWm/1FvNPuC/5D6EXBw/BOYtPNCpCz/VMim96wHWPVvRa7/w8L8+WrhrP4CFbj84Iy69YP0AP7HZV72X0IA9bPpYvhareT9mWyg/HDdOP18sWT3lxQ0/FEp9vTtugbwnN2a/PcrfPhKyJD/mSj4/JVqmOxXbBz/El4292lsSP/b+tT3gzFA/o5klPxyNRj+u6Qq9zwILP2ydfb33In29MKz+viaFXT+Gvmg/XT92PxS9xbvwZgY/jt8tvW+i3D7/Klu/0AiSPv04bj9yH3Q/IthEvKDrhj6KVwI+hrSZvunpNz3U63M/E0mOPlSHtD4xMUe9GvluPuAs+z1Ed5G+p6tTPp+tbz+O4nw+JBy1PqnnE76A1W4+6JucPdNrFr5pL+g+AgthP7yDRT6QAp4+P3xzO7rGdj6C5Qw+pibLO+JEMr+6uDc/8jCNPlh0vj64k908PdqwPqyzjz05a4m+7dlaPyNT4z5Ohak+0jibPo8+dr33/6s+yEvQO8/RLz7aC3I/XquNPv5ckz5ApYI+E2sYvXu1mT4zndU9WZvPvjEcFz8crjI/xSqOPhSroz541CM9Ke93PjqWDD7eKL6+LdEzPhBmaT/USRE/UvYEP0KweLlQLNM+oX0SPULHl74V7sS8YWp0P3Qp6T5CrxQ/6/0tvdqGuz4oVBy7am2AvFpXMj3KuX8/J4rhPrO99j6/Tzm9dtfDPlggFj3dtk2+wJg3PnyLdj/44vU+VusaP4oLob0v9sQ+u62oPIvVvL16+sK+2YdrP9Jt9z77rSE/J9ksvHdFuT7ucUA8HdQ9v7SUBz27jCs/bOoJPz2D1D6IzJ29MsOyPlJQ6zsUmRE+a9QSPZo7fT+Sidk+rrjyPpawYL2YSrw+5F/NPDLqpj4Vczk/Pn8bPzTLAD+Jex4/G+/XO4BfvT5niwU9l/GBvlM6MD8Q8y0/WWgkPzLr/T7P9rW946nRPjkxRbtmL6O8TdOsPrvrcD9qCus+5MokPzEDLb34k60+P2uaPNPGi75JjKo+ggpnP1I3mD42ToY+cfnBveACrD4h/q88W13lvSCyZj8+atY+YeqGPrSugD4Brg++XSmbPgV3Pz1d0pq+9F3FPq4rXz/X1WQ+tCeGPj4UmLwJ/CU/zvvJvfCxwb63xVE/MXncPnGMmj7/bUc/ztK8vRgIJz9lWCG+JwO4vjHqFD9+zTo/m+agPrjXNz9mnie+ZvwbP2y+Db5sWVy+cV8+P04MIj/8uIw+x1ItP9FZAL6rxyY/QxIjvrF5i75+d8I+jlBiP41PoD6yoDI/iF+OvEtPGD+/QUq9jOzivudU1D7Acks/Q8qCPtnoSj+oSsG98O4vP4maKb5OcJu9L4wXPi1vfD8sBq4+vkA3P1dlBL7MZTE/DMs2vk3MDr/+5/u9bCBSPy/dQD7kUic/UJQkvmSM3j5h/hC9yCLuvkxJ8D5JKEA/xDbiPl9eMj9fFR++UyLHPtn9tbvGm6q+IWfAPppeXT9zsfM+QEAvP9CI770UdMo+1jitO3WEmb13AMo9Jgd+P22y8j7y+yg//KEivr6yuD7B7JY7lt4HvwXH0T5g7j0/HrEAP0qLLz9hXOy9PKS4PoZV6Dxy1AW+gdMAP8WtWj8SfwE/9kwoP+deTb6Y2rg+fLINvfbFnb4I2fo+LsNQP/08/j7Gazk/lmvQvUeLwj4sxac7mLCsvg3xnz0bK3A/rPn4Pt3+JT+lS9e9Jz/XPlCH07s0fAM9DOMIPxksWD8gpuc+mQMoP+UcI77N86g+4cQyPIyb7b6u8o8+xAlXP3Gl2T4oyQg/dJQ6vvZ+fz51IVs9O/2UvvAIOD8XnCE/fhE1PkShjj6p5wW+VsxXPnbPyD2snh4+n7ZUP+3OCD+4MUQ+Ni6qPpzdCL5Qe6k+pSy5PK0O4D1f3Oo+Or9hP8YMxj5Lqek+yO7EPv9lcz8gK3W+t7JTP0VOm7y/3A8/VW2uPgn3tD6PD8Y+6d5uP6NffL79BAC/HSPzPudiOT9kUtM+KJWFPclEzD47xHg/DvWHvv8DFD+mHlK+hyhKP/qIpT48PQU/4AWNPsLkbD8n4mi+vRekvtAaTD//8AI/H5U4Ptj/Zz8TrqU+wEpiP6cyeL4Ycbc+uNfwPODibj8uwRY/lC+EPjOUsz5bKGQ/WsOLvi8ZAj8pzA0/uNQoP4O8Jz/8TZw+bGK8PvKCaT8uboq+rC3tPgDsXb9hmzy+0ojGPqi9sD26D64+sll2P/HJgL6ZM0S+BrNNP69IED+1EFA+s6ZyP/lFyT6UUH8/qv2Svls4tDx+PjU/37Q0P3W+bj6wV3w/muOQPvqXfz+aupm+8exfP4DxdL5tz9c+7t3XPihFdD9YtLU+V6dwP0jcVL5psb88fs44P8AMMT98dDA+nF10P1ugpT6OA2k/U9FSvmP90L54FIg+HZRfP9s0aj4G2CA/cMKXPvRleD+98ZC+EAA8vTqX6j5oPmM/yLdiPv6vaz/AJ7g+7sBqPxtlfb57Qiw9MS07vuF0ez+0Csc++OVzPUTsuD7UcW0/MP5SvpEaJj+9GkC/iBUBPuXCoD44L6o+ioelPqbMaD9wBYC+CmHwPoE0Q79L6OM+Ra67PtAeWz1uTpg+8WlmP1CCXL6QJJk+vjojvxy9NT9Ag38+6sfzPh78yT6aaEw/kHpLvs3Sjz4JUkw/gHIIP6qqCz+BjaQ+nD65PnluVT87qnu+w67tPoFlRj8rj9s+g18IP6GQHD+WUKg+M6xMP97jTb7X7Ti+VTwKP15zUj+A6bI+w449P2uhzD5YH1A/N5F+vh3XRT5I8mM/uP/SPmB6Bj9wgJA+602iPnzuWD/diVe+D0NkPvGUhT5tdHA/E9BbP2O4AD9VN7U+l1pVP1xIWr7bYbg+ZD20PvYqXT+L2NU+riVXP9K3wD6DDEs/O4IxvnXVhT6ZDio/1kUzP6sACj+GuK8+Yh6oPte/RD/wYyy+SZd0vQGIRT9dHyI/OZeOPmMvND9Zs9s+G3dSP7p/g75PWfG+a3fYPW8lYD8pRQo/7BiEPgoc0D5b7VM/iZOKvvHpQD0IUpQ+5bl0Pz6pAz/kfIM+AYehPklvSj/7Ki++zBRaP/n9Ar+VweQ9PkILPyjsST8IyIs+CjdBP6MK9718zYs+g3AJP2VaTD+oZLU+bLpaP+MIkz7EmUk/sxIEvg5mzD2IP8o+5MlpP9AwfD/M8SY/FO6MPro/UT+Jyje+WUZDPv3dIT96OkA/YqAJP7pfSj/VeY0+RCBZP29lP77S57g+E/gLPyliQT9ahrg+NvjqPlwxjz6miF4/A5wFvoG1bT34K3E/8yGpPptw6z2JQtM+RXfmPvNIRj/r9j++4AUmP6irQr8TRQu9Y7McPxi5mz7laPI+ozxKPwwXN76vZkc/NR0aPtvaGz/XjBk/mNqZPur84D42d0M/MJgXvlsDAT8C1SU/AEISP6ovHD/4F6w+wtHFPkkqQz9XZAy+7dCPviUCCD85nUw//XsTP2YWvD6YD/Q+D39GP74cUb7z43w+5CXsPhkrWj8QiR8/z7CSPhU57T7wu08/o+xcvs1qWT+pCQc/u/GwvPsyFj+4YI0+vz6mPvlvPz+h4vi9DjbiPiq8Pz+Z1Pw+5/CTPmQdIz+FFbM+Obk+P5peFb6euK2+244TP1dPPj+eSPs++PXgPvb1sD4FRTg/MOH1vaocJz25RU0/d5wYP/U85z5egu4+AAuSPoOwOz/QTa29+/iSPralcz9YPt49ghLHPn7TOz/bg6M+2+A4P0Xh6L3k3K8+G3pLPy8RAD9U4MU+w/XyPn1q2z7JakE/kB3jvRLPmT4FZxc/45E/P2BsHD9s/Lg+wroCP+5nPz/2bCy+RYIpP9+LOj9CBzM+mcopPz3fmz7yEQA/vHw9PyrZAL7MUXg/fplZvkve8T1N0ig/4NKqPnZA8z7Wvzk/4PPkvQZr7j68MRM/0TcsP3DsJz/Mi7Q++FMIP3T4OT+6rxq+UlBBPxqu3z67Qvo+csUwP4UKoT4g7Y4+9iZTP1I6Br5nLSQ/FH1Cvxj22710duE9F8dvPyDygD5VTFg/IYcavuPeLD+esxs/mZ/VPmMBJT7uYBU/QShOvozbaz+C1p2+HccbP2LoOr/BLp8+hiIuP4TLYT5i0ky+G4dpP4HVi74lQ/o9BXF6v1NqKz5eLS0/dMRPPqVTi74DoGA/9PCmvpdnML5zUyg+AqN4P+NhHT9yYag+SdpovhXZZz9KLpu+gpmVvsMnCz4fWHI/hbooPzw0Zj5HgqK+sL1kP8Taqr5aqMS+1lQwPjo3aD/CGhc/nDBjPq7hmr60CHY/qNuvvrCV/ztb8m2/SNK8PvRvGT/8ADI+oElRvjWRcT+kpo++LMolvvkrF78NZko/7yUsP8ixOz5n6tG9F7B/P/qNe74NFcg9OcJRP+ybED8YzT4/1NkbPinow74WmH8/QIPGvq79wb4OF8Q+aaxXP2aTCD/QIBU+ZPi7vuV8bD8uZru+vbKKvsH/XT13CXY/dvcMP9ioTT7FTOC+rJJ7Px9iz74vZFm+szEVvlBedz8WHfw+0K8fPmSZ3b2tl3I/uvRtvrRpzb54jGg+OSxjP8TDPD+cvjM+HEUfvnz3cz+2rZi+DJByPxOjo75JLhC8m3w4P4R8TD74iQu+3ENxP9gSkr6SDSC+jzDbPkHeYz+9zzc/gHZVPkJK/L2SX2w/HnSNvkyICr7ekyG/4YVDP6T9OT/GVmU+j0givoR9ZT9sbZW+5dKrvsVE/L5ciU0/7NcrP517xD4UZjG+wWJtP1ESi77qWhw/j5JHv9X6DT4gVTE/zE5MPkmPN76xS24/F+CbvrLajL6L5lA+a4RwPzMrMT9kZ18+KsZCvs6rYT/um5S+hRgnvhovN7+C4S0/NL0iPzTn4T5RoYK+G6tiPxLWrr6yVJ8+VH65PqXqYD/Tdh8/CNPbPlJEp75sAl4/ySO0vr8Pqb4FcB6/Q3M2PzysFz8kL8k+9n2EvpobVz/wO6S+VjpsvrByUz7Ua3M/ZKUUP4YWFT9MFIW+5XhOPweZmb723Ma9gG22PlHnbT+uEQ8/5poTP4v1gr6+2E4/2iiivsisrbtfnOY9RV5+PwstDz+oCRY/pdbbvnRQSz8OVLy+DCqCvkDnmz5g/2o/dyXAPsG2Uj+he6K+Qx1LPxJyqb7GtLG+kGPmvielUj/g5g0/po4KP0FQy742gGA/YUq8vnUGY76Oy3K//QpoPvwqCD+4JHI+YEZNvpGkTD9aDpG+n3QCv6v3rT4uXUo/5eitPovgGD80Biq+1LVXP0eQjr6mxFy+G3+XvhQ6bj9eKRE/KAEnP/rAoL4isDg/7vWOvj9npr69JAg/LDJIP4Aemz6ebwU/bU2PvsNlKj+s+HS+oQHCvrUOcb7yHWU/Jy8lPk3nCT+zF4a+uOpCP7Q3kb7kEKU9P0EfP5BeRz+G86Q+s54NP7YqK74M9zg/TZhRvjG+xb6FRQo/YWs/P+NsgT1KNxg/HEGSvpcESD+klpu+L/7fvqQa+j4cRkE/8qcKP9jADz8I8Lq+cidFPzXErr7ApbW+PMQMP5CTQT9wygo/QiwDP7XY4b0s2jY/qnAsviwVvb6BNwm9o79tP0JgMT24vCI/w81NvvsgND91hFS+Kx24vqbHCD+y1kM/rGJlPTTdET+YSvW+YGxsP15czL4b/Qg+SmujvjYucD9SrOw+21NNPifMB79pN3Q/scTNvpmi+L7JQYK8S8BfP1a02j60SzQ+pwEMv9aUbj/27tK+iCSkvriBQD70qW0/ss/TPtAeQj7YG+i+GbdyP90U0r4hy5K+qFtTvjZ+bz8UhfY+aP09PrmP8b5v9HQ/bzDKvjgxvD5r+VY+Mu9nP5gF7z7U5zM+J2zcvgtkUT+Cesm+EWNDPge6Tz+Haw0/cvniPjLzNT9fy/S+KB1bPx6k176ecyc/n1qkPiZWLz8Vc/A+XsYPP+aH+L5NIVc/6XPKvo0kubxo5tC88tl/Pw3Vsj7mYXk/4H30vhkdXT+a6dG+NCMmPwlSqD2poEE/FjXcPlGi/T6149++kSdhP0Pp0b5cRJ4+AiNyv4H3yj0zbwk/ZbmkPvznAr8F/2A/sHHNvjZjAT83I40+81FRP+D73j5FN2s+yJQHv+ZmXj/ZJdi+UodBPl6xeb+xDek9ryvcPhBrfz7f1Au/21hcP5DA2r5kg76+B520vsvJWz/6X9I+C1EAPybiC7/KkVo/d1PQvh8Wez0wcF+/een3Pr0A1D6wx3Y+JxoMvwzWTj8Ud9S+rFSQvtmkxb1MX3Q/0WvKPkYEdD+Epa++6983P4CYl75NS7W+Dj0oP3FWKj+E5Zw+OIMAP9GAvr6eyTs/PpOdvkIHzL5G+wk/Zvk9P17dAz8g6wM/eQP2vrUDOD8VLLy+D96lvkjkGD/a1Ts/f5rFPjWF2D6DrAG/Tr00P0JVuL7cfNi9Ask9P4upKT9EgKE+fDfLPr9pB786Rjw/8MXGvtC2jr0i9h4/XN9HP3jC5D7CdCY/L9MLv8d3Oz+6Q8e+0labvm7kQT+CBBQ/+sDmPtpPJT823Oa+LEBEP9IlvL7Vve29dSS0PS5FfT98b90+9xEyP94N+76+AkU/rPrHvnRbvL6+sre+FJ1bPxsa5D5hBCw/v10BvyIlRD9+UsO+wmIqvBSHEr4AWn0/Gv63PoJkaz8KXZa9Gi4sPpkYTj7tjGM/Yy7UPgAQSL6ZD1c/Q9vWPiZAVb0/4x8+f6KCPsPwJj9dRiY/CDLIPkhFXz/II7U+kIhBvSrhGD5vQlw+97eaPhmKXz+WxcM+T3AoP7+Y0j7rJ9661YsPPg4kcT5trI0+ZPh1Py4Tgzx6SyU//YvfPppDVD29jR0+m2hYPl8o7b246VU/ungJP9vxZz8cbxo/DC2YvZ77KT5tpHo+e78qP83cNj8f+lg+Bg1fPwk4qz70r1W9vToKPiR6ij7vQXQ/b4w9Pn70cD5OhFw/ZkS8PhJbpr28Jhw+eQ+QPqcJFz9fqjc/MKO9Pi79WD99jaw+++byPR4XIT404o0+J1nVPUOWfT+UJ7a92JAXP9HlwD6dxQQ9r77YPanlrD6Y6MK+KYtGP0TqAD9cRao+jM4zPiUvy7y13b49ZjioPvlZeT8ue0c+pVjsPdejwD7kLTI+GKeRvUug6T3MNp8+cVyYPsuRPT9hQho/Hf83P1SPpD4Crpc6N2pgPgLGHT6ksaG+gpM7PydSGj8gj18/xpsoP3FuOb2XOj8+ZzccPtpOL77Qkkk/PpoXP7unZz8gjy0/i4nAPei3Uj6O9VQ+NfvRvch1lT5ZcHM/xHddP4j0Fj+OozW9hrpcPrV4Aj4H9oa92Uu1Po7Rbj/54w8/p08HP2D0n73IAE8+TW8BPqxIl70phxo/CDlLP1UdEj96rgc/JTbOvQzNRz7HZOE9mjZ8vnq7Bz/MsU8/s10OP3spCj+LJuu9fNJLPqnNTj4/Vak+OXRtP74hMj7LuWM/YHWWPuKqBL4xQEI+npZzPmmI+j5sqUg/E7/DPkpJXT/cCZY+TTYSvrsHUz7TtRY+m7jpPteuYT+QKfa9tMksPxBV5z6Tu/29XBtPPnAqHD4d1/A+m31fP7DfAz5vois/tr7oPuXY1L1pfDc+JU8uPijDxj7Tt2I/6oKCPg5Wbj9q1QA/MX89vt16ZD6M+hU+pF56vhC1dz/w0YA9KjloPyiscT6i8OS9kgP2PS6ppD5nmEg+cPjGPml8Zj/0108/LFOsPmUJQ77yr18+8AYGPkIhDr0W2H8/I3tyu8ziBz8tIY4+IAwDvYyjqT2JH7Q+eUNJP7PAiD6Nqg4/EBPGPiQ/Ij41Qpe9U/ypPbu7uD5Moxc+p44lP6WLPz8vzAk/X8hqPuG6kb31fFc9MSq8Ptl0zz0Da5g+igNzPyYZ0T5EVQo+xfADvocAiz3HQMA+4+Qlvetx3z7rGWY/HFIaP39hgD57oiG9qOgDOsX4xT6tJqA93munPtUYcT9VXMg+MCHFPctjSb4eP/I9/4GhPgTcDT5Ntq0+hzBuPy9BSD/s0pM+fBXYvX6vFT4+1Kc+bq1cPlXedT5cT3I/Zv9SP0zlpj7O3Fa+n7Y5PRwGvT5oM+89eOgmP2zKPz+YZDo/poeePh46Kb5gDbg99oSbPuZ8/z7nnjw+3MdYP+jMRz/wiqA+JvZCvubGGj60CpA+nPLGPotjXD/EKag+zYxQP1PIjD5bd/W97Gu/PT9KqT6GCbm++64VP+buOT8WDko/qPavPjHxBL/4GgQ/iRKFvmwsE78zhdo+abYyP31fbD56Uto+jR32vkKH8z5qhU++e6vtPeCkxD7GfWo/+NtGPh826z6qa/y+CrUTPzsHiL4SjAu/xkkdPycGEj/BIYg+rnPkPjvrDzvyeRM9LsG/PktCk72iwrs+13NtP4C0uD5wlO49m7CCO9ZtgT21hMQ+3kjQvewOHT/+eUg/PnW4PowcCT57tDY+QuT0Pb7Fsj5r2Ws/dkRHvkljrL7t6HQ+BEkrPntoST7UQrc9gPa2Pnse/L2Ml0M/pCEiP4CT/T4EN889gQ4sPgtk5T15N6E++ox7P+Dat72GYCY+1V0SP/NnZz5nI1E+xXzZPXBYxT5VFG8/oT2qPt+NBj4zuHk+AOEXPuQ0qD2mMjg98ja/Pv35e71Bg3g+zdh3PyyGnD6whus94JlCPlv5fT4gt3M+I0Ssvm4t+7xy8nA/y18qPwykKT+GJCA+PAl7PvhWVj70xem+KyPfvkePRj9ShjA/MvQhP1S9Ij4AgXU+iRdiPpsOx76gJK29fd1qP+hhMj/8jyE/b4dJPpdiJD4qppE+eCmyvr6xET8SuD4/hCNiP+Q4/j6Yakg+vcFHPrZygT6KKaW+O4i9PuADXz8AXVo/cBAEP9FqIz5TxC0+vzmEPopuATzRJ00/iRwZP52NYT8Xagg/UBWoPe/mDj6qdoc+ANysvLKvaj8YP8y+TtQbPwmOzT4n1xI+w+AXPi95lj6prLa9M+tsP9OCvD6OOGs/UOQGP0Uezj2ym1M+ayhQPpU5lj742fC9t99yPxAHXT+m5xU/O5SvPcSnID7QUWs+PoSxvlgJXj9w17Y+bJlmP9SMFD8A6OY8izONPactvD62f5m+KzFJPylyCj/tErA+2KoQPvbvGj6JIhs+/QOjPugYID4EtnY/dYxdvs3H9T6rcpo+C1RXPN+EqT0lYLY+5Q6ePqyTaz9cYXa+oeS1PtikGj6ARCc+PmS+PEvGvz5NWqI++0VjP/bMqj7jCoE+OB/LPcFqTj702VI9uXm7PlNARL1cK6Q+PCxyP0r4uj4aOt09GF3sPWHhqD09mMg+28JTverfXL6Jn3k/kjaQPow4DT6W1EE+QdQTPp6erT52eEs/4s5IPqYFE7+vfH0+fA42PokfJT5Citc9qoXGPkLWm7yBt7g+oLVuP5xGhD5sDRs+dzWFPWx0yz0/57o+sweuvih88j5lAFA/a1ufPvg2Ij6DKKU+hzWMPftJzj7hClO+wZG6PYxqeT/vVFc/SBu5PXwOjD4rntU9XRGvPsjks74O4og+xrJlP2OdXj93f5g+ynmNPsZ7qj0+Jco+MvmDPo+PJD96qjg/EVRPP9wSmj3NjYw+fMd3PiRoiD563pK9fGjtPKo7fz+n6So/C2tfP+tndT5ZBWc+X+aCPkGw2L5Qc5u9qCBnPxZiPz8UPyw/GaB7PghsID6DIZ8+Cgt1vovkMj5qgXQ/1S9fP6ym6z5jfnw+moBSPtoQgz7QUC+917GBvnhodz8m7VQ/FFP6Pq4IkT7B3FM+G+KCPgw2+D00pog+VcF0P1IOKz+ntJk+tuuLPsSEAT43lqw+N85VveKgBT55dX0/VzZiP0IE3j6dtXQ+7+gBPpRHoz6dMr6+TtvCPnDLWD9LbGQ/zvLoPrvHkj5XmTI+6OiZPn0+LD7GUpo+I0RwP3yrMz9yPZU+sIGbPvU4Jj7WJ5k+FMzOPme/fb4bb2E/LtIQPxBhAD4V+qw+ZMs4Pul+mj4bOyy+dXgHP2voVD9cqA4/6MPTPbKsoT5UOu49/FC0PrMkKr7ncdU+2sVkP3FWTT9c4Hs+8T24PgRVKT4y+JU+Lty/PGQsSr6n43o/1sERP3wOvz3qwT8+5c7XPR00oj7Yg689ltluPwnysj4icFY/ZEZ+Pk/nCz7/uBk9Q4bCPoC9rj7MZ24/VY4CvqyCij7Aesw9uLSJPkPhDz1oBsk+wv4/PemIBj5Cf30/11kYP2sn0D3SW0k+6MyaPLV9wT5JBCO+71JiP5r34D7D4W4+IF+/Pbh6kT66dRs8hqvQPnKxOz6xDMk+zLZmP3kJqj6g86g9cOuFPqndpDtmPtw+Rfx/PauHPj/3Oio/qfpBPjAWZj3MGKI+zE7sPBNGzD5QRJs97D2VPt0cdD8G+lQ/4Ar4PRyJrTwzRUU9/pm7PoMlfb12wA8/sDxTP1UAsj44Sf49cYGdPs1NRzslqNI+stAtPRJ5Sj8TRxw/mYQaP2jj7D3L2zg+Su8APs8kwT5KY1A+Fy00P6A8Lj80o4A+DNUlPq7YQj6tLMw9/RLLPuRoFT677QA+bTN7P02afD4s7hU+0PNRPoX6xztou9A+G4fcPEohdj8fH4w+2EJqPliumT2klCg+4vjLPOoL1j6AL0w+5fs5P3dYKD+XI4U+aLiXPfE4DT47w8o8pnjUPvpBD75iyjI/w68zPyYjjT4wDKA9v970PquxKj4UoBU+cnxQvYySej9NKUs+KDx6P04Wpz7ktfY+GegiPlz8bz5covY9jBN+P896sTw5nHM/3zG/PuF5Cz+1PRw+MbhdPq1eGD4KKF0/R1/2PpEpfz/MjMU+efz+PuiHKz7r+E4+FkpeP10++77PEpS9zZN4P6pKuD5QKNs+9YksPjmzeT7CRWU/R1ffPvrasr3y0lw/Qd6NPmhl2j4s0jQ+ly9NPiR2ST+Gnhg/uM4iviwcVj/0d1s+/zngPoksLj7Q3pA+gcU3P5/HLz9AW+s9Th1MP04HQD4moNk+TbgxPkA2Dj50E2Q/5JFPPvcU0D7sP1Y/WLk8PkRPzz58Ml8+nJIlPt5kEj/NuBk/thYPP30iNT/8MMs9zvntPkhAMD6YTPM9eUKcvZODfD+1MRU+u7VZPyKoMD4RjwW+qOgDOk92zD5J2bQ9jM6uPo2Nbz9mLOc+KAXFPXC3BT+ATh0++KWLPqCvZT94nM4+9Kk3PlxtdT9YRtE+tp8EP3is8j2zfqM+jacKP4hJ+j5JEi8/g5RyP/+94z46xQs//KuiPTIOxT4+Ese+TVa2PkyGWT/TUHk/qAuAPrN33D5+Zx0+36WePmSRsD5PTzI/HBUhP8GdTD/TbxY9Tu/gPkkP6D0+MLo+lyeoPkI4Az/TGEs/VzJtPz3CjT04W/s++rgGPh62sT5EJxk/odZGP+G5ST7OFnI/ffBFPgBc6T4QJss9UcvBPgTPij7dSTA/sSosP3pLbj/Y9q89g8/vPuw/GT52wp0+lVGWPmYRcT9kcSg+9LxvP0pcZT64PfI+7SyjPal0tz7VIFA73T2tPhDmcD/sP3I/9C3NPV9qAT/0XOg9svmvPpUUDD1gZiQ/dwpEP/nmcj9HCYo+tGkCP7T7sD00FLc+hHMeP8xApb4DTzc/Lol1P5NwRz4LZNE+yh4zPg1Wlz5siTQ+c+QHvzU1VD+q9xI/mFF+PUuowj7KONw922PIPoYCjb6z7UA/SskYP3QIYz/A0o89XBTZPjGY7T08LcU+oaPSPsqn6Lz4N2k/Nh9pP9DXkT1/SrI+zXjcPeskvT63YO6+G+TOPgORST8Co0o/Q1M9PnUewT4Z1r090sHGPlY+875Vdhw+stddP89RYT+o+J89mV7gPoKNTz3cIr4+VdejvjhAND+PRyI/SmdqPzg97j2+tPY+kHkYPbeG0z4F4hq+XbjhPlZ+Yj9CIHE/OAAZPoqltz596FA6s7vWPskDCb5uW0Q/6qQgP4z5Wj/Y6Rw+gigKP7Gplj3X4cI+sFprv//LmT6tF4I+yoV6Pyj/9T3Bjgo/FdI9PR0azz6oLFA+duw8Pvopdj+T6no/0HQXPqiluT76StM8Bru/PukRA76E/VM//bgLP/7nXT8wAPs9C44/vuwKsz3GnKc+J0oJP0yIzT71ET4/UmxEP1+gmz7sHZO+D5BSPjKzCT70LHY9YUhzP15enD7caLM9dM+dPvbWhr57604+0lggPqJLTL5aaWQ/NGvPPj7R9z7WB4Q+MxuIvrJ7cD60YF09sDVvvFN0Zj9T094+2Of3PaTOhT6HoHC+9DxSPgCcFz5xtYS9uIJvP4e2sT698GI/2CZRPnwpXr6LXio+KPd/PkRRuDwxzWk/PTrQPuxqUz/4vH8+PqxlvspMND7TulM+wxAYP9ptRT9XZWo+hy5ZPxASbz4eyXa+Qw8tPjcVcz7MxK2+WNpIP9bVBD+yMVM/gD9tPrjvU7449BA+Kw+jPixNpD6J/Fg+hlBsP588Sj8CB40+MeGVvv2FBT74Fn0+iUuMvj0JUD/dqgM/gNVJP+ALUz46+Fa+QA3GPNe+xz5MbQW+Tl0sPwNROj+eTBs/xEtePoLndr6/yv49a+2hPvtg9L7/fxg/eWAlP39jRj+gPoY+ot6Zvg87Hj68X1I+N1/ivqxtPT+pxgE/8MpQPxhNPT4Lxo2+URF6PbI4pz6K3Be/i3rnPjCGKj/OBTo/kKZ9PnigiL58hyg9vru8PhD7C74VODc/k1UvP87LMT/Iyow+VmZtvvCZYz1n17s+sqRSvkotBD/F0VQ/Kgg6PxyblT4N4Gi+m8CwPffIsz5SXrY+OJCNPoV/ZD/aOD8/JO+QPl4/bL7GWLs9WjKrPpaFSbwXg18/D4z5PvBmQT8ULI4+w55uvkiykj5eBKC7G+/Svi5+Cj/6szs/cmmUPmpVyz4RU5G+ArtxPqVGgjsYaQC/Kd1Vvy0YZr6+ZOk9cC1mPtAcpL7T6Uk+mDwQPrZFFL4z3/w+eH1bP5ylgj1M3Zw+iLupvrMMUD48+go+a+qVvOmyTT93Uhg/4NdyPUrfmD5B8aC+4iVmPnKz0D0zjnA/QJwvvhCMlz7wH6A9cJiNPgP7pb5a0zU+dOQlPrOcIr7d/0A/bjMjP/TR5D60dnQ+2B5NPrxHiz4X53M+stxovqAnkb6Dfm4/PIAQP2PTJD+IiHg+0auPPu/fdz5Stbq+rfCoPjXnXj9zsB0/Obg6P7wKgz7itaI+WhVUPmHHGL62TFM/42MLP2ct4T5UJdY+DwWXPoNOiT5B4Yo+/cghvpd6MD/6+zQ/EycsP7zcZD+jZJI+rmicPtKKcj4Zhyw/R1sPPzW79j479SI/n5lAP3NShz4BNpc+VCtOPhX1bD+5iLS+X80MPoQ0Nz/nLWw/qUSfviuO+T7srRe+j7zFvkyCIz+uXio/zlhCPig4Ez9OTqu+DD3OPjaWyr2/fCK/FCrtPcOWQz/cbuY+1MRSP8Xqlr6ritQ+BXW1vVzuur6fNe0+SrhOP3JH5D4+WUs/TQTBvirD3j72Kx6+OfS7vlbtDD+V8j8/YDSTPparMT9R85C+1secPiRdML0JZtU+Bv4eP3TrKT/IkQg/fkRJP81Rab6Nk+Y+E9DWvUU0wD6AyPY9ZENrP7Rc1T61+z8/O4nSvkmevj6YmBi+JAfhvjchQT620mA/yNXnPknUYz9Y59K+uGXcPrcUKr5zZaS+Xgv3Pl6eUD8+/2c+SYUaP9C2ar4+jOA+WCuivdQDlL5cxlA/11cAP64t3T6imD8/9VKMvseQvD4p6Ym9zxK0vstryz5C/Vg/cgn4PszuRz8EU4q+zkPwPpa+5L2RGL2+5hDMPr7oVj+FApM+PA0yPw8Qor5dB60+nrKXvfNXqr5nQSE/eakzP2r7AD+Hp1A/w3i/vicprz4rn9y9YzWAPWyaWz/klgI/FLr5PiiOXD86656+TuqmPqQUY72vCfU+uUlgP2tUbT1AUQU/LiZPPzIDsL4t3cc+dPDoveDWFL/vRTY+XT1LPxwZ6T7k51U/t0B+vjLkpD5Llyy9GPf1vlOCoj5TTlE/hYEFP8ZVQj/GJIu+MQ/kPm673r2Muhs/9qOSPvd+PT9Qv9Y+VldHPyxTUb40Nfo+AGe+vUsks77nbYY+/DRmPyaFkz6RLTI/vb9zvghx9z5flem9VnDdvuk57j2/42Q/Af2XPhB3Lj/oG4a+LtkEP4QDC75XRIW+IVZXPgo+cT8PilY+AqEcP4lFcr5mNg0/skkTvvON9b4etAg/lkAyP/f0bz7WlyA/XdiPvgAM/z7SrRK+JiILv5BInT7D+0c/dK1JPtioGD9Em5K+tQUOP2NMNb6TYgG/qZ1iviaCVT9vnnY+HrMWPygwlb7IBRw/WN5TvtmhET/pLws/D/gdPwn5kj4XGRU/7MSdvqDODz/USTy+d4ravrejYj6qd2A/Ift9PoQsEz/elLu+KojvPlRsJr5cm8a+kwYhPxB4LD+eQTo+L6EJP5Rmnr6+IAE/SBYivhrhC7/HYTI+b7dRPwu7UT41OBM/ImervnGG/j7V2ju+lEIJv/etg73Kdlc/ZNBQPgzPDT/0SLe+f/YEPx8pPL5gyz++xGOsPmE8bD+HJWE+94wKP9dt7b63Ggo/i0FrvkS/nb4yzbs+e7dgPxu0cj5g4u8+KjTrvu489z62H2G+7PoLvtEavj79G2s/gK5QPnLU8T5tfNm+8wcDP3BJS7584Ni9esjDPaVhfT/On18+WBD+Pm8P5r7OP6k+wOIAvvNpVb7fZ2w/+vGkPrQe+j5Y92o/+InSvvC2qz5puwK+wFrxvlidDz/SNC4/4nL2PgJnZD9+XfO+W0ysPg8lKL5BYtm+T4i9Po+FUz/+q+4+fbhwP18q6r4pL78+wOg4vuccyb6Ohmc+ljJkP+wW4T4xDm0/U2/vvhG06D69XU2+xMD1O6p3WD4QNXo/A786PsYk8D5kUwq/sSjPPhuMV778zMy9lX/ZPf5CfT9+ZxU+oFDZPm0MBL+q0ck+T2xXvqRTw74o6eK9xO5qP7TubT6eSx4/D5fnvm4RGz887JC+lILAvqeb/z6710c/MHpZPrpG4j4s7wK/C5YOPyNNib5gUwW/wTTAPslGRD8jAoM+mKrePi43y76vKvY+w1hAvun6C77MbqE+j2hwPy9bST79UgQ/yIbivrhVKj/5LaC+RELavvpALr8khRg/3de/PThUzj4UI/u+5bMnP7eOrr7WY9K+CC7FPsSKUz92vcs9IAy/PjWK+r4KwSA/Vs6ivlqPpr6yjuU+ayJVP9bUoz22B74+9CjavhxeET/ZS2u+jhaMvLhmWj+qewU/7HaCPl6v+z666wu/e4buPvktXb6xoKm+573SPsFYWT/p3j8+/jzWPpXuC79KTeM+JShpvvl+Cb+7fQy++BBVP/uWMD5igtQ++RoEv0uu6T5Bkla+hDqWvs6eET5jAnI/q3o6Pgr93z57mQG/h0gaP5BroL4GMfS+FdOxPi2yTj+1/18+HZ/PPku7Cr/M0Ac/6ciMviwobT2877Y+R6RuP0YGeD58udI+5G/IvpNBEj8WjF6+d+oRvyyyqj4lQEA/T1+DPsVCBD9oMNO+SnQCPz8ZS74ppu++oYWdPpYSVD/Iz1w+cW8BP+aKC79n8gI/hzKAvi6dfD6QWCU/fPQ4P4+2Yz7gXdI+z0i/vmqcBD9nlza+Zmo8vN/0ij65X3Y/12RfPootCD+2Cwy/hdgnP6aGs77uAvG++be1PkrITj8OgNo9vB+tPub8C7+q9xY/pEyqvqzi+r62jLs+GYBKPwZpNj4IjLs+TYsFv7ajLD8INba+bixHvgHhPj7uiHY/CwzuPfD9tj5fc86+rw4bPwZBhb6e8my+cVgGP8K1UT8t9JM+wSMAPzkWxb7N7iI/yCGLvhFo4r6/Saw+qNZUP5z6PT4zW/I+K5zQvsFmKj9H0pe+2lC6vqmg5z4hb1A/LpWuPWI12j6OGKq+VZImP27zfr6LqL++7MjtPvh3TT8552o+ZrwFP3H1BL8uuyc/ghKsvvoGTr4tX4c+F3VxP8Yv0D0igLU+W8HMvsu8MD8EV5q+Z/S9vpFcYD6HBGc/14bKPdKc3j6fV4y+zJkjP1RIa76ciqi927/kPusOZD/kYZ4+f5QWPxnuNL5Ply0/kklFvnRi577YP5k+tSBXPxS/Oz7ycR4/Lq5UvsV/LT8fmUq+WdBvvlAF3z1+UHc/G58fPRwCED8AAAAAAQAAAAIAAAADAAAABAAAAAEAAAAAAAAABQAAAAMAAAACAAAABgAAAAcAAAAIAAAACQAAAAoAAAALAAAABgAAAAwAAAANAAAAAAAAAAIAAAACAAAADAAAAAYAAAACAAAAAQAAAAwAAAABAAAAAAAAAAMAAAAHAAAAAAAAAA0AAAAOAAAADwAAAAwAAAALAAAAEAAAABEAAAAQAAAACwAAABIAAAALAAAADAAAAA8AAAATAAAACwAAABQAAAAVAAAAFgAAABcAAAATAAAAFwAAABYAAAALAAAAEwAAAAYAAAAGAAAAEwAAABgAAAAMAAAAAQAAAA4AAAABAAAABAAAAA4AAAAZAAAABAAAAAMAAAAaAAAAGwAAABwAAAAQAAAAGwAAABoAAAAaAAAAFAAAABAAAAAUAAAAHQAAABMAAAAaAAAAHQAAABQAAAAdAAAAFwAAABMAAAAXAAAAHQAAABoAAAARAAAAEAAAABQAAAARAAAAFAAAAAsAAAAOAAAABAAAAA8AAAAPAAAABAAAAB4AAAAfAAAACwAAAB4AAAAgAAAAHgAAAAQAAAAgAAAAHwAAAB4AAAAfAAAAIQAAAAsAAAAeAAAACwAAAA8AAAAiAAAAIwAAACQAAAAlAAAAIQAAACYAAAAmAAAAJwAAACUAAAAiAAAAJwAAACMAAAAnAAAAJgAAACMAAAASAAAAJQAAACcAAAAnAAAAEAAAABIAAAAmAAAAIQAAACMAAAASAAAAEAAAACUAAAAlAAAAEgAAACEAAAAcAAAAGwAAACcAAAAnAAAAGwAAABAAAAAlAAAAEAAAABIAAAASAAAACwAAACEAAAAoAAAAKQAAACoAAAArAAAALAAAACoAAAAqAAAALAAAACgAAAAqAAAALQAAACsAAAATAAAALQAAABgAAAAYAAAALQAAACoAAAAYAAAALgAAAAYAAAApAAAAGAAAACoAAAAGAAAALwAAAAcAAAAuAAAALwAAAAYAAAAYAAAAKQAAADAAAAAwAAAALwAAABgAAAAYAAAALwAAAC4AAAAtAAAAFgAAADEAAAAWAAAALQAAABMAAAAWAAAAFQAAADEAAAAyAAAAMwAAADQAAAA1AAAANgAAADcAAAA3AAAAOAAAADUAAAA1AAAAOQAAADoAAAA0AAAAKQAAADcAAAA7AAAAOgAAADYAAAAyAAAANAAAADYAAAA0AAAAMAAAACkAAAA2AAAAOgAAADkAAAA8AAAAOQAAADUAAAA9AAAANAAAAD4AAAA5AAAAPwAAAEAAAAA/AAAAQQAAAEIAAABDAAAAQgAAAEEAAABEAAAAPAAAAEUAAABGAAAARwAAAEIAAABIAAAARQAAAEkAAABFAAAAPAAAAEkAAAA5AAAAPAAAAEQAAAA7AAAAMwAAADIAAAA7AAAANgAAAEoAAABLAAAAPAAAADUAAAA0AAAAPQAAADAAAABEAAAARQAAAD8AAABMAAAARgAAAEIAAABCAAAAQwAAAEwAAABMAAAATQAAAEYAAABNAAAATgAAAEYAAAA7AAAAMgAAADYAAABDAAAATwAAAEwAAABPAAAAQwAAAFAAAABMAAAATwAAAE0AAABFAAAAUAAAAEMAAABFAAAASAAAAFAAAABPAAAAUAAAAFEAAABAAAAAPwAAAEIAAAA5AAAAQAAAAEoAAABDAAAAQQAAAEUAAABSAAAASgAAAEAAAABFAAAAQQAAAD8AAABQAAAASAAAAFEAAABKAAAANgAAADkAAAA2AAAAOgAAADsAAABRAAAATQAAAE8AAAA8AAAASwAAAEkAAAA0AAAAMwAAAD4AAABKAAAABwAAAD4AAAA+AAAAMwAAAEoAAAAHAAAALwAAADAAAAA3AAAANgAAADQAAAAHAAAAMAAAAD4AAAAwAAAAPQAAAD4AAABTAAAAVAAAAFUAAABUAAAAVgAAAFcAAABUAAAAVwAAAFUAAABWAAAAWAAAAFcAAABZAAAAUwAAAFUAAABEAAAAPwAAADkAAABaAAAASgAAAFsAAABZAAAAXAAAAFMAAABcAAAAWQAAAF0AAABbAAAAXQAAAFkAAABbAAAAWQAAAFcAAABbAAAAVwAAAFoAAABXAAAAWQAAAFUAAABKAAAAMwAAADsAAABTAAAAXAAAAF4AAABSAAAAWwAAAEoAAABSAAAAXQAAAFsAAABeAAAAVAAAAFMAAABfAAAARgAAAGAAAABGAAAAYQAAAGIAAABSAAAAQAAAAEIAAABCAAAAXQAAAFIAAABHAAAARgAAAF8AAABcAAAAQgAAAEcAAABCAAAAXAAAAF0AAABgAAAARwAAAF8AAABhAAAAYwAAAGQAAABjAAAAYQAAAGUAAABcAAAARwAAAF4AAABiAAAAZgAAAGcAAABHAAAAYAAAAF4AAABoAAAAaQAAAGoAAABiAAAAYAAAAEYAAABiAAAAYQAAAGQAAABnAAAAawAAAGwAAABnAAAAbAAAAG0AAABgAAAAYgAAAGcAAABeAAAAYAAAAG0AAABmAAAAbgAAAGcAAABvAAAAXgAAAG0AAABtAAAAYAAAAGcAAABaAAAAcAAAAEoAAABWAAAAcQAAAFgAAABXAAAAcAAAAFoAAAByAAAAcwAAAHEAAABXAAAAcQAAAHMAAABzAAAAcAAAAFcAAABzAAAAAAAAAHQAAAByAAAABQAAAHMAAABxAAAAVgAAAHUAAAAAAAAABwAAAHQAAAAFAAAAcgAAAHEAAABwAAAABwAAAEoAAABwAAAAdAAAAAcAAABwAAAAcwAAAHQAAAANAAAAAgAAAAcAAABpAAAAdgAAAHcAAABoAAAAeAAAAHkAAAB4AAAAaAAAAGoAAAB2AAAAaQAAAHkAAABpAAAAaAAAAHkAAAB4AAAAegAAAHkAAAB5AAAAegAAAHYAAAB2AAAAegAAAHsAAAB8AAAAfQAAAHoAAAB8AAAAfgAAAH0AAAB/AAAAgAAAAHgAAAB8AAAAeAAAAH4AAACAAAAAfgAAAHgAAAB8AAAAegAAAHgAAAB/AAAAeAAAAGoAAACBAAAAggAAAIMAAACCAAAAgQAAAH8AAACEAAAAggAAAH8AAAB/AAAAhQAAAIQAAABqAAAAhgAAAH8AAACHAAAAhQAAAIYAAACAAAAAfwAAAIEAAACDAAAAgAAAAIEAAAB/AAAAhgAAAIUAAACHAAAAhgAAAIgAAABqAAAAiAAAAIYAAACIAAAAiQAAAIoAAACIAAAAigAAAIcAAACLAAAAjAAAAHcAAACNAAAAjgAAAI8AAACQAAAAkQAAAJIAAACPAAAAiwAAAI0AAAB7AAAAjQAAAHYAAACNAAAAdwAAAHYAAACTAAAAiwAAAI8AAACUAAAAlQAAAJMAAACUAAAAkwAAAI8AAAB7AAAAjgAAAI0AAACLAAAAdwAAAI0AAACOAAAAewAAAHoAAACPAAAAlgAAAJQAAACMAAAAlwAAAHcAAAB6AAAAmAAAAJkAAACaAAAAjgAAAJkAAAB6AAAAmQAAAI4AAACYAAAAegAAAH0AAACPAAAAjgAAAJsAAAB+AAAAnAAAAJ0AAACdAAAAngAAAH4AAACdAAAAnwAAAJ4AAAB+AAAAngAAAKAAAACfAAAAoQAAAJ4AAACcAAAAggAAAKIAAACiAAAAnwAAAJwAAACEAAAAogAAAIIAAACjAAAAnwAAAKIAAACjAAAAogAAAIQAAACfAAAAnQAAAJwAAAB+AAAAoAAAAKQAAAClAAAApgAAAKcAAACoAAAAqQAAAKYAAACnAAAApgAAAKkAAACmAAAApQAAAKQAAACaAAAAqQAAAKoAAACaAAAAmQAAAKkAAACZAAAAmAAAAKcAAACpAAAAmQAAAKcAAACYAAAAfQAAAKcAAAClAAAApwAAAH0AAAB9AAAAfgAAAKQAAACkAAAApQAAAH0AAACDAAAAggAAAJwAAACDAAAAnAAAAH4AAACDAAAAfgAAAIAAAACrAAAAhQAAAKwAAACtAAAArgAAAK8AAACuAAAAnwAAAK8AAACHAAAArAAAALAAAACEAAAArwAAAKMAAACrAAAAhAAAAIUAAACsAAAAsQAAAKsAAACyAAAArQAAAKsAAACEAAAAswAAAK0AAACyAAAArgAAAK0AAACxAAAAsgAAAKsAAACKAAAAtAAAAIcAAACtAAAArwAAAIQAAACHAAAAtAAAALUAAACwAAAAsQAAAKwAAACFAAAAhwAAALAAAACwAAAArAAAAIUAAACHAAAAtQAAAKwAAACwAAAArAAAALUAAACrAAAArQAAALMAAACrAAAAswAAAIQAAACwAAAAtQAAALEAAACuAAAAtgAAALcAAACyAAAAuAAAAK4AAAC3AAAAnwAAAK4AAACuAAAAuAAAALYAAAC4AAAAuQAAALYAAACvAAAAnwAAAKMAAAC6AAAAnwAAALcAAAC7AAAAvAAAAL0AAAC2AAAAuQAAALwAAACfAAAAugAAAKEAAAC3AAAAtgAAALsAAAC7AAAAugAAALcAAAC2AAAAvAAAALsAAAC+AAAAvQAAAL8AAADAAAAAsQAAALUAAABvAAAAwQAAAMIAAADBAAAAwwAAAMQAAADDAAAAwQAAAG8AAABvAAAAwgAAAF4AAADFAAAACQAAAAgAAABxAAAAVwAAAFgAAADFAAAAxgAAAMcAAADGAAAAxQAAAMgAAADIAAAAwQAAAMYAAADJAAAAwQAAAMQAAADKAAAAVgAAAMgAAADIAAAAxQAAAMoAAADKAAAAxQAAAFYAAABUAAAAXgAAAMgAAADCAAAAwQAAAMgAAADFAAAAywAAAMwAAADNAAAAywAAAM4AAABWAAAAVAAAAMgAAABWAAAAywAAAHUAAABWAAAAzAAAAMsAAAB1AAAAywAAAM0AAADFAAAAzAAAAFYAAABeAAAAwgAAAMgAAABvAAAAbQAAAM8AAACWAAAA0AAAANEAAACVAAAA0QAAAGsAAADSAAAAlQAAAGsAAADQAAAA0wAAANQAAADTAAAA0AAAANEAAABrAAAA0QAAANQAAADVAAAA1AAAANEAAADVAAAAawAAANQAAADDAAAAyQAAAMQAAADEAAAAbwAAANEAAADJAAAAbwAAAMQAAADPAAAAyQAAAMMAAABvAAAAyQAAAM8AAABvAAAAzwAAAMMAAACVAAAAlgAAANEAAADQAAAA1AAAANEAAABtAAAAbAAAANUAAABvAAAAzwAAANUAAADVAAAA0QAAAG8AAADWAAAAawAAAGcAAADVAAAAbAAAAGsAAABrAAAA1gAAANIAAACWAAAA1wAAANAAAACVAAAAlAAAAJYAAABnAAAAbgAAANYAAACVAAAA0gAAAG4AAACWAAAAlAAAANcAAADRAAAA1AAAANMAAADVAAAAzwAAAG0AAABuAAAA0gAAANYAAADYAAAA2QAAANoAAADbAAAA3AAAAN0AAADZAAAA3gAAAN0AAADeAAAA3wAAAN0AAADgAAAA4QAAAOIAAADZAAAA4QAAAOAAAADZAAAA3AAAAOMAAADkAAAA2QAAAOAAAADZAAAA5AAAAN4AAADlAAAA5AAAAOAAAADmAAAA4QAAANgAAADYAAAA4QAAANkAAADcAAAA2QAAAN0AAADnAAAA3QAAAN8AAADoAAAA6QAAAOoAAAAIAAAA6wAAAOwAAADqAAAA6QAAAO0AAADcAAAA2wAAAOcAAADsAAAA7QAAAOkAAADoAAAA5wAAAO4AAADsAAAA7wAAAO0AAADsAAAA7gAAAAgAAADnAAAA6AAAANwAAADuAAAA6QAAAOgAAADuAAAA5wAAAM4AAADoAAAA6gAAANwAAADwAAAAdQAAAM0AAADdAAAA5wAAANsAAAAKAAAACAAAAO4AAADtAAAA8QAAAOkAAADvAAAA8QAAAO0AAADuAAAA7AAAAOkAAADsAAAA6wAAAO8AAADUAAAA8gAAANAAAADzAAAA9AAAAPUAAADzAAAA9QAAAPIAAADQAAAA1wAAAJsAAADyAAAAxAAAANEAAADyAAAA0QAAANAAAADEAAAA8gAAAPUAAACbAAAA1AAAANAAAACbAAAAlgAAAI8AAADXAAAAlgAAAJsAAADEAAAA9QAAAMkAAADJAAAA9QAAAMQAAACbAAAA8gAAANQAAAD1AAAAyQAAAMQAAADyAAAAmwAAAJoAAACWAAAA1wAAAJQAAAD2AAAA7wAAAPcAAAD4AAAA+QAAAPcAAADxAAAA7wAAAPYAAAD5AAAA+gAAAPcAAAD7AAAA/AAAAPMAAAD0AAAA/AAAAPkAAADzAAAA/AAAAPQAAADrAAAA/QAAAPgAAAD0AAAA+AAAAP0AAAD0AAAA+QAAAPgAAAD3AAAA7wAAAPgAAAD4AAAA7wAAAOsAAAD7AAAA/gAAAPwAAADzAAAA8gAAAPsAAADyAAAA/wAAAPsAAAAAAQAA8gAAAJoAAADyAAAAAAEAAP8AAAD/AAAAAAEAAPsAAAAJAAAAzgAAAMsAAAAJAAAAxQAAAMcAAAAIAAAACgAAAP0AAADJAAAA9AAAAAEBAAD0AAAAyQAAAPUAAAABAQAA9AAAAP0AAADBAAAAAQEAAMYAAADGAAAAAQEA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AKoAAACqAAAAOwEAADoBAAA/AQAAQAEAAD0BAAA/AQAApgAAAEABAABBAQAAGwEAABcBAABCAQAAQwEAADYBAABEAQAARQEAAEYBAABFAQAARwEAAEQBAABEAQAARwEAAEMBAABHAQAAMQEAAEMBAAAzAQAAMQEAAEUBAAAzAQAANAEAADEBAABCAQAAQwEAAEgBAAAbAQAANgEAAB8BAAAWAQAAGwEAAB8BAAA2AQAASAEAAEMBAAA2AQAAQwEAAEIBAABIAQAANgEAABsBAABDAQAAMQEAADYBAAAbAQAAQQEAAEgBAABBAQAAQgEAAEgBAABFAQAAMQEAAEcBAABCAQAARAEAAEMBAABFAQAARAEAAEYBAABFAQAASQEAADMBAAAsAQAAOQEAAEoBAABKAQAAKAEAACwBAAAoAQAAJgEAACwBAAAoAQAASwEAACcBAAA4AQAALwEAADMBAAAvAQAAOAEAACsBAAA4AQAAMwEAAEwBAABEAQAASQEAAEUBAABMAQAAOQEAADgBAAAzAQAASQEAAEwBAABNAQAATgEAAE8BAACJAAAAUAEAAIoAAABRAQAAUgEAAFMBAABUAQAAVQEAAFYBAABXAQAAUAEAAFgBAABUAQAAWQEAAFABAABRAQAAUwEAAFoBAABZAQAAVAEAAFYBAABbAQAAWAEAAFwBAABbAQAAVwEAAFgBAABaAQAAWwEAAFwBAABcAQAAUQEAAFoBAABaAQAAXAEAAFEBAABWAQAAwAAAALUAAABWAQAAtQAAAFkBAAC1AAAAtAAAAFkBAABNAQAAVwEAAFsBAABNAQAAWgEAAE4BAABUAQAAVwEAAE0BAABUAQAATwEAAFUBAABNAQAATwEAAFQBAABQAQAAtAAAAIoAAABTAQAATgEAAFoBAAC0AAAAUAEAAFkBAABcAQAAWgEAAFEBAABYAQAAUAEAAIkAAABYAQAAiQAAAF0BAABYAQAAXQEAAFEBAABcAQAAWAEAAFEBAABaAQAATQEAAFsBAABUAQAAUAEAAFcBAABeAQAAXwEAAGABAABSAQAAUQEAAF8BAABhAQAAXwEAAF4BAABiAQAAXwEAAFEBAABiAQAAYwEAAF8BAABgAQAAXwEAAGMBAABeAQAAYAEAAGQBAABlAQAAZAEAAGABAABgAQAAYwEAAGIBAABlAQAAXgEAAGQBAABmAQAAZwEAAGEBAABnAQAAXwEAAGEBAABoAQAAYAEAAGkBAABqAQAAaQEAAGABAABrAQAAbAEAAJcAAACIAAAAagAAAG0BAABiAQAAawEAAGoBAABqAQAAYAEAAGIBAABgAQAAaAEAAGUBAABiAQAAbAEAAGsBAACJAAAAbAEAAGIBAABiAQAAUQEAAIkAAACIAAAAagAAAIkAAABdAQAAiQAAAFEBAABlAQAAaAEAAGkBAABuAQAAbwEAAHABAABvAQAAcQEAAHABAABmAQAAXgEAAHEBAAByAQAAbgEAAHABAABvAQAAZgEAAHEBAABuAQAAcgEAAG8BAABzAQAAZgEAAG8BAABeAQAAZgEAAGEBAAByAQAAcwEAAG8BAABlAQAAdAEAAHUBAAB2AQAAZgAAAGMAAAB3AQAAdAEAAGkBAABqAQAAawEAAJcAAAB2AQAAZQAAAHEBAACLAAAAagEAAIwAAABqAQAAiwAAAGkBAAB3AQAAaQEAAIsAAAB2AQAAeAEAAG4AAAB0AQAAZQEAAGkBAAB1AQAAdAEAAHYBAAB0AQAAeAEAAHYBAABqAQAAlwAAAIwAAABxAQAAdQEAAHYBAAB2AQAAYwAAAGUAAAB1AQAAcQEAAGUBAAB4AQAAdAEAAHcBAAB2AQAAbgAAAGYAAABjAAAAZgAAAGIAAABjAAAAYgAAAGQAAABxAQAAXgEAAGUBAAB3AQAAbgAAAHgBAABwAQAAcQEAAHkBAABwAQAAeQEAAGUAAAB6AQAAewEAAHwBAABlAAAAYQAAAHwBAAB8AQAAYQAAAEYAAABOAAAAfAEAAEYAAABwAQAAZQAAAHwBAABxAQAAZQAAAHkBAAByAQAAcAEAAHwBAAB8AQAAfQEAAHoBAAB7AQAAegEAAHIBAAB7AQAAcgEAAHwBAABRAAAAfQEAAHwBAAB8AQAATgAAAE0AAAB+AQAAdwAAAJcAAABsAQAAfwEAAH4BAABpAAAAbQEAAGoAAABsAQAAfgEAAJcAAAB+AQAAfwEAAHcAAAB3AAAAfwEAAGkAAAB3AQAAkwAAAJUAAAB3AQAAlQAAAG4AAACTAAAAdwEAAIsAAACAAQAAgQEAAIIBAACAAQAAggEAAIMBAACBAQAAhAEAAIIBAACFAQAAhAEAAIYBAACGAQAAhwEAAIgBAACGAQAAhAEAAIEBAACFAQAAiQEAAIQBAACIAQAAigEAAIUBAACIAQAAhQEAAIYBAAC/AAAAiwEAAL4AAAC9AAAAiwEAALsAAAC9AAAAvgAAAIsBAACLAQAAvwAAAL4AAACMAQAAuwAAAIsBAAC+AAAAhwEAAIsBAAC/AAAAvQAAAIcBAAC6AAAAjQEAAI4BAACMAQAAjQEAALoAAAC7AAAAjAEAALoAAAC+AAAAvwAAAIcBAAC6AAAAjgEAAI8BAAC6AAAAngAAAKEAAACQAQAAjQEAAIwBAACGAQAAkAEAAIsBAACOAQAAjQEAAJEBAACNAQAAkAEAAJEBAACRAQAAjwEAAI4BAACPAQAAgAEAAJIBAACGAQAAgQEAAJABAACSAQAAgAEAAIMBAACQAQAAgAEAAJEBAACQAQAAgQEAAIABAACAAQAAjwEAAJEBAACGAQAAiwEAAIcBAACLAQAAkAEAAIwBAACTAQAAggEAAJQBAACTAQAAlAEAAIIBAACDAQAAggEAAJIBAACCAQAAlQEAAJMBAACVAQAAlgEAAJcBAACTAQAAkgEAAIIBAACVAQAAggEAAJQBAACVAQAAmAEAAJkBAACWAQAAlQEAAJkBAACEAQAAmgEAAIIBAACVAQAAmwEAAJwBAACXAQAAmwEAAJUBAACcAQAAkgEAAJUBAACSAQAAkwEAAJUBAACdAQAAngEAAJ8BAACeAQAAoAEAAJ8BAACXAQAAlgEAAJ8BAACWAQAAoQEAAJ8BAAChAQAAnQEAAJ8BAAChAQAAogEAAJ0BAAChAQAAmQEAAKIBAAChAQAAlgEAAJkBAACXAQAAnwEAAJsBAACgAAAAmwEAAKQAAACgAAAAngAAAJwBAACPAQAAnAEAAJ4AAAC6AAAAjwEAAJ4AAACPAQAAkgEAAJwBAACcAQAAmwEAAKAAAACjAQAAoAEAAEABAACjAQAApAAAAKABAACgAQAAmwEAAJ8BAACkAQAAQAEAAKABAACbAQAAoAEAAKQAAAClAQAApgEAAKcBAACoAQAAiQEAAIoBAACFAQAAigEAAIkBAACpAQAAqAEAAIoBAACmAQAApQEAAKkBAACpAQAApQEAAKgBAACqAQAAqwEAAJgBAACYAQAAqwEAAKwBAACtAQAArAEAAKsBAACUAQAArgEAAJUBAACUAQAAggEAAK4BAACCAQAAmgEAAK4BAACaAQAArQEAAK4BAACvAQAAsAEAAK0BAACtAQAAsAEAALEBAACnAQAAsgEAAK8BAACsAQAAsQEAALMBAACVAQAAqgEAAJgBAACtAQAAsQEAAKwBAACtAQAAmgEAAIQBAACvAQAApQEAAKcBAACqAQAArgEAAKsBAACwAQAAsgEAALEBAACwAQAArwEAALIBAACuAQAArQEAAKsBAACJAQAAqAEAAKUBAACvAQAArQEAAKUBAACVAQAArgEAAKoBAACJAQAArQEAAIQBAAClAQAArQEAAIkBAAC0AQAAtQEAALYBAAC2AQAAtwEAALQBAAC4AQAAuQEAALcBAAC4AQAAtwEAALYBAACYAQAAugEAALsBAAC6AQAAuAEAALYBAAC6AQAAuwEAALgBAACzAQAAugEAAJgBAACsAQAAswEAAJgBAAC4AQAAuwEAALwBAAC6AQAAswEAALwBAACzAQAAuQEAALwBAACiAQAAmQEAAJgBAAC6AQAAogEAAJgBAAC6AQAAtQEAAJ0BAACdAQAAogEAALoBAAC7AQAAugEAALwBAAC4AQAAvAEAALkBAAC2AQAAtQEAALoBAACYAQAAuwEAALoBAAC0AQAAnQEAALUBAACkAAAAowEAAKYAAACjAQAAQAEAAKYAAAC9AQAAvgEAAL8BAADAAQAAwQEAAL8BAAC9AQAAwgEAAL4BAAC+AQAAwwEAAL8BAADEAQAAvgEAAMIBAADDAQAAvgEAAMQBAADFAQAAwAEAAMYBAADHAQAAwAEAAL8BAADDAQAAyAEAAL8BAADJAQAAygEAAMsBAAC/AQAAwQEAAMoBAADLAQAAygEAAMEBAADMAQAAyQEAAC0BAAAtAQAAKQEAAMwBAADJAQAAywEAAC0BAADNAQAAzAEAACcBAADKAQAAyQEAAMwBAADMAQAAzgEAAM0BAADMAQAAzQEAAMoBAADOAQAAzAEAAM0BAADKAQAAvQEAAL8BAAApAQAAJwEAAMwBAAC9AQAAxAEAAMIBAADPAQAA0AEAAMQBAAC9AQAAzwEAAMQBAADRAQAA0gEAAM8BAADPAQAAvQEAANMBAADSAQAA1AEAANABAADQAQAAzwEAANIBAADCAQAA1QEAAMQBAADOAQAA0gEAAM0BAADNAQAA0gEAANMBAADOAQAASwEAANIBAADSAQAA1gEAANEBAABLAQAA1gEAANIBAADSAQAA0QEAANMBAAC9AQAAzQEAANMBAADPAQAA0wEAANEBAADRAQAA1gEAANIBAADOAQAAzQEAAEsBAAAnAQAASwEAAM0BAABKAQAASwEAACgBAABKAQAA1gEAAEsBAAC9AQAAygEAAM0BAADXAQAAyAEAANgBAADZAQAA2gEAANsBAADcAQAA1QEAAN0BAADeAQAA2gEAAN8BAADYAQAA2gEAANkBAADDAQAAxAEAAMgBAADVAQAA3AEAAN8BAADdAQAA4AEAANwBAADEAQAA1QEAAMgBAADXAQAA2AEAANkBAADaAQAA2AEAAOEBAADfAQAA4QEAANUBAADIAQAA1QEAAOEBAADaAQAA4QEAAN8BAADYAQAAyAEAAOEBAADiAQAA4wEAAOQBAADCAQAAxAEAANUBAADAAQAAxwEAAMYBAADHAQAAyAEAANcBAADIAQAAxwEAAL8BAADQAQAA3QEAAMQBAADQAQAA4AEAAN0BAADdAQAA1QEAAMQBAADlAQAA5gEAANsBAADbAQAAkQAAAOUBAADnAQAA6AEAAOkBAADqAQAA6AEAAOcBAADlAQAAkQAAAJAAAADmAQAA1wEAANkBAACSAAAA6wEAAJAAAADmAQAA2QEAANsBAADsAQAA7QEAAO4BAADvAQAA8AEAAPEBAADFAQAA8gEAAPMBAADwAQAA7AEAAPQBAADuAQAA9AEAAOwBAADxAQAAxQEAAO8BAAD0AQAA9QEAAPEBAAD0AQAA8QEAAPABAAD1AQAAxQEAAPEBAADFAQAA8wEAAO8BAADyAQAAxQEAAPUBAADAAQAAxQEAAPIBAADyAQAA9QEAAMEBAADyAQAAwQEAAMABAADGAQAAxwEAAPYBAAD3AQAA8wEAAPIBAADpAQAA8wEAAPcBAADvAQAA8wEAAOkBAAD4AQAA9gEAAMcBAAD5AQAA+gEAAPsBAADyAQAAxQEAAPcBAAD8AQAA6QEAAPcBAAD3AQAAxQEAAP0BAAD+AQAAxgEAAPYBAAD/AQAAAAIAAAECAAD1AQAA9AEAAMsBAADLAQAAwQEAAPUBAADmAAAALQEAAMsBAADmAAAAywEAAO0BAADtAQAAywEAAO4BAAD0AQAA7gEAAMsBAAAkAAAAAgIAAAMCAADvAQAABAIAAPABAADsAQAA8AEAAAMCAAAkAAAAAwIAAAUCAAADAgAA8AEAAAUCAADsAQAAAwIAAO4BAADwAQAABgIAAAUCAADuAQAAAwIAAAICAAAFAgAABgIAACQAAAAHAgAACAIAAAACAAAEAgAACAIAAAcCAAD6AQAAAQIAAOgBAAD+AQAA9gEAAPsBAAAJAgAACgIAAAsCAAAMAgAACgIAAAkCAADpAQAACAIAAO8BAAAEAgAA7wEAAAgCAAAMAgAABwIAAAACAAAMAgAACQIAAAcCAAAHAgAACQIAAAQCAAANAgAACgIAAAwCAAAKAgAADQIAAAsCAAAkAAAAIwAAAAICAAAJAgAABgIAAAQCAAAGAgAA8AEAAAQCAAAGAgAAIgAAACQAAAAiAAAABgIAAAkCAADrAQAA+QEAAPsBAAAAAgAACAIAAA4CAAAPAgAA+QEAAOsBAAABAgAAEAIAAP8BAAAOAgAACAIAAOkBAAARAgAA+gEAAPkBAAB/AQAAbQEAAGkAAAASAgAAEAIAABMCAAAUAgAA/wEAABACAACJAAAAagAAAIgAAADrAQAA+wEAABUCAAAAAgAA6AEAAAECAAAUAgAAEgIAABYCAAASAgAAFAIAABACAADFAQAA/gEAAP0BAACQAAAAFQIAAOUBAADpAQAA6AEAAA4CAAAXAgAA/QEAAOcBAADmAQAA+AEAAMcBAADrAQAAFQIAAJAAAAD8AQAA5wEAAOkBAAARAgAAEAIAAPoBAAAXAgAA/AEAAPcBAADmAQAAxwEAANcBAAAYAgAA+gEAAOgBAAAYAgAA6gEAAOcBAAD8AQAAFwIAAOcBAAAQAgAAAQIAAPoBAAATAgAAEQIAABkCAAATAgAAEAIAABECAAD9AQAAFwIAAPcBAAAPAgAAGgIAAPkBAAAaAgAADwIAABsCAAAZAgAAEQIAAPkBAAD4AQAA5gEAAPYBAAAOAgAA6AEAAAACAACSAAAAGwIAAOsBAAAYAgAA+wEAAPoBAADnAQAA/QEAABgCAAAaAgAAGwIAABkCAAD5AQAAGgIAABkCAAD+AQAAxQEAAMYBAAD9AQAA/gEAAPsBAADqAQAAGAIAAOgBAAAbAgAADwIAAOsBAAD2AQAAFQIAAPsBAADmAQAA5QEAAPYBAAAYAgAA/QEAAPsBAAAVAgAA9gEAAOUBAAAcAgAAHQIAAB4CAAAcAgAAHwIAAB0CAAAgAgAAHQIAACECAAAgAgAAFwAAACICAAAjAgAAIQIAAB0CAAAjAgAAJAIAACECAAAgAgAAJAIAABcAAAAXAAAAJAIAACMCAAAkAgAAIAIAACECAABNAAAAUQAAAHwBAAAVAAAAFwAAACMCAAAlAgAAFQAAACMCAAAmAgAA2wEAANoBAAAjAgAAHAIAACUCAAAdAgAAHwIAACMCAAAfAgAAHAIAACMCAAAnAgAAKAIAACkCAAApAgAAHgIAACcCAAAnAgAAHgIAAB0CAAAdAgAAKAIAACcCAAAqAgAAKwIAACICAAAsAgAAKwIAAC0CAAAoAgAAHQIAAC4CAAArAgAALAIAACICAAAsAgAALgIAACICAAAoAgAALgIAACwCAAAvAgAALAIAAC0CAAAwAgAALAIAAC8CAAAwAgAALwIAADECAAAuAgAAIAIAACICAAAgAgAALgIAAB0CAAAxAgAAKQIAACgCAAAoAgAAMAIAADECAAAoAgAALAIAADACAAALAgAAJwAAACIAAAAiAAAACQIAAAsCAAANAgAAJwAAAAsCAAANAgAAHAAAACcAAAAcAAAADQIAADICAAAyAgAAKgIAACICAAAaAAAAMgIAACICAAAcAAAAMgIAABoAAAAaAAAAIgIAABcAAAAzAgAANAIAADUCAAA0AgAAMwIAADYCAAA0AgAAKgIAADUCAAAyAgAADQIAACoCAAAqAgAADQIAADUCAAA0AgAANgIAACsCAAAqAgAANAIAACsCAAA1AgAADAIAADYCAAAzAgAANQIAADYCAAAMAgAANQIAAA0CAAArAgAANgIAAC0CAAAvAgAALQIAADcCAAA4AgAALwIAADkCAAA3AgAAOQIAAC8CAAAvAgAAOgIAADECAAApAgAALwIAADgCAAA6AgAALwIAACkCAAA4AgAAOwIAACkCAAA6AgAAKQIAADECAAAtAgAANgIAADcCAAA8AgAAOQIAADcCAAA8AgAAFAIAABYCAAA8AgAA/wEAABQCAAA2AgAA/wEAADwCAAA3AgAANgIAADwCAAAWAgAAOQIAADwCAAA2AgAAAAIAAP8BAAAAAgAANgIAAAwCAADfAQAA3AEAAD0CAAA+AgAAPwIAAEACAAA/AgAAQQIAANYBAADWAQAAQQIAANQBAABCAgAAQwIAAEQCAABDAgAAQgIAAOABAABBAgAARAIAAEMCAABAAgAAPwIAAEoBAABEAgAAQQIAAD8CAABDAgAA1AEAAEECAABFAgAARAIAAEYCAABHAgAA2gEAAN4BAABFAgAAQgIAAEQCAABFAgAARgIAAEgCAABFAgAASAIAANwBAABGAgAARAIAAEkCAABIAgAARgIAAEoCAABLAgAARwIAAEwCAABMAgAASgIAAEsCAABNAgAASgIAAEwCAABNAgAASAIAAEoCAADeAQAATAIAAEcCAABIAgAATQIAAE4CAABHAgAAJgIAANoBAABIAgAATgIAANwBAABMAgAA3gEAAE0CAADeAQAAPQIAAE0CAAA9AgAATgIAAE0CAAA9AgAA3AEAAE4CAABAAgAATwIAAFACAABCAgAARQIAAOABAABFAgAA3AEAAOABAAA9AgAA3gEAAN8BAABRAgAAPgIAAFICAABRAgAAPwIAAD4CAABSAgAAPgIAAFMCAAA+AgAAUAIAAFMCAADUAQAAQwIAANABAABDAgAA4AEAANABAAA/AgAAUQIAAFQCAABEAgAAVAIAAEkCAAA/AgAAVAIAAEQCAADWAQAA1AEAANIBAAA/AgAA1gEAAEoBAABPAgAAQAIAAEoBAADsAQAAVQIAAO4BAADtAQAA7AEAAO4BAADsAQAAVgIAAO0BAABVAgAA7QEAAFYCAADuAQAAVQIAAOIAAADtAQAAVQIAAOwBAADgAAAAVQIAAFcCAADgAAAA4gAAAFUCAABXAgAA5QAAAOAAAAAjAAAAWAIAAAICAABYAgAAVgIAAAICAABWAgAA7AEAAAICAABWAgAAVwIAAFUCAAACAgAA7AEAAO4BAABZAgAAVwIAAFYCAABWAgAAWgIAAFkCAAAfAAAAWgIAACEAAAAhAAAAWgIAAFgCAAAhAAAAWAIAACMAAABXAgAAWQIAAAQBAABWAgAAWAIAAFoCAAAfAAAAIAAAAAQBAAAEAQAA5QAAAFcCAAAEAQAAWQIAAFoCAAAfAAAABAEAAFoCAADiAAAA5gAAAO4BAADhAAAA5gAAAOIAAADtAQAA7gEAAOYAAABbAgAAXAIAAF0CAABbAgAAXgIAAFwCAABfAgAAUAIAAE8CAABBAQAAFwEAAGACAABhAgAAXgIAAGICAABjAgAAXQIAAGQCAABJAQAATwIAADkBAABCAQAAYwIAAEYBAABjAgAAZAIAAEYBAABlAgAAWwIAAF0CAACIAAAAbAEAAIkAAAB/AQAAiAAAAG0BAABPAgAASgEAADkBAABmAgAAZwIAAGgCAABhAgAAaQIAAF4CAABmAgAAaAIAAF8CAABqAgAARgEAAGYCAABmAgAARgEAAGQCAABCAQAARgEAAEQBAABkAgAAaQIAAGECAABdAgAAawIAAGUCAABJAQAAOQEAAEwBAABkAgAAYQIAAGcCAABmAgAAZAIAAGcCAABmAgAAXwIAAGoCAABCAQAAQQEAAGMCAABcAgAAaQIAAGQCAABpAgAAXAIAAF4CAABqAgAAXwIAAE8CAABJAQAAagIAAE8CAABqAgAARAEAAEYBAABJAQAARAEAAGoCAABBAQAAYAIAAGMCAABcAgAAZAIAAF0CAABlAgAAbAIAAG0CAAA8AQAAGgEAABMBAABtAgAAYAIAAA4BAAAaAQAAbQIAAGwCAABgAgAAFwEAAA4BAABsAgAADgEAABoBAABuAgAAbQIAAG8CAABvAgAAGgEAADwBAAAOAQAAbAIAAG0CAABlAgAAawIAAG0CAABtAgAAawIAAGMCAABgAgAAbQIAAGMCAABtAgAAcAIAAGUCAABtAgAAbAIAAGUCAABxAgAAbgIAAG8CAABvAgAAbQIAABoBAAByAgAAPAEAAD0BAAByAgAAbwIAADwBAAByAgAAcwIAAG8CAABbAgAAdAIAAF4CAAB1AgAAdgIAAFsCAABxAgAAcAIAAG4CAAB1AgAAcQIAAHcCAABwAgAAWwIAAGUCAACIAAAAfwEAAGwBAABxAgAAWwIAAHACAAB4AgAAeQIAAHoCAABxAgAAdQIAAFsCAABuAgAAcAIAAG0CAABzAgAAcQIAAG8CAABjAgAAawIAAF0CAAB7AgAAfAIAAH0CAABoAgAAfAIAAHsCAABoAgAAZwIAAHwCAABhAgAAfAIAAGcCAABhAgAAfgIAAHwCAAB9AgAAfAIAAH4CAAB/AgAAgAIAAIECAACCAgAAgwIAAOQBAADkAQAA4wEAAHgCAABiAgAAdAIAAIQCAACFAgAAhgIAAIcCAACCAgAAeAIAAIgCAACJAgAAigIAAIsCAACDAgAAjAIAAI0CAACOAgAAiAIAAI8CAAB1AgAAdwIAAHYCAADjAQAAfwIAAHkCAACQAgAAiQIAAOIBAAB/AgAA4wEAAIoCAACNAgAA4gEAAIMCAACOAgAAjwIAAJECAACMAgAAkgIAAJMCAACCAgAA5AEAAHgCAACGAgAAhQIAAJQCAACVAgAAlgIAAIICAACPAgAAegIAAHkCAAB2AgAAdAIAAFsCAADjAQAAiQIAAIsCAACAAgAAfwIAAIoCAAB3AgAAjgIAAJECAAB3AgAAlgIAAI4CAAC0AQAAlwIAAJgCAACZAgAAlAIAAJICAAC5AQAAkgIAAJQCAACLAgAAigIAAOMBAACEAgAAdwIAAJECAADkAQAAgwIAAOIBAACHAgAAggIAAJcCAACHAgAAlwIAAIUCAAB/AgAAgQIAAGECAABiAgAAXgIAAHQCAACJAgAA4wEAAOIBAACCAgAAhwIAAIwCAACNAgAAkAIAAOIBAADjAQAAeQIAAHgCAACaAgAAtwEAAIUCAACBAgAAfQIAAH4CAAB5AgAAfwIAAGICAABxAgAAcwIAAHcCAACOAgAAggIAAIgCAACVAgAAjgIAAJYCAACaAgAAlwIAALQBAACYAgAAlwIAAJYCAACMAgAAkwIAAI0CAACIAgAAeAIAAHoCAACEAgAAdAIAAHYCAACFAgAAtwEAAJQCAACUAgAAtwEAALkBAACaAgAAtAEAALcBAACXAgAAmgIAAIUCAACPAgAAYgIAAIQCAAB2AgAAdwIAAIQCAACHAgAAkgIAAIwCAACZAgAAkgIAAIcCAACHAgAAhgIAAJkCAABiAgAAfwIAAGECAACMAgAAgwIAAIICAACGAgAAlAIAAJkCAACWAgAAlwIAAIICAABhAgAAgQIAAH4CAACWAgAAcgIAAJgCAAB5AgAAYgIAAI8CAACeAQAAmwIAAHICAACYAgAAcgIAAJsCAACYAgAAmwIAAJ4BAACCAgAAjgIAAJUCAACWAgAAdwIAAHICAAB6AgAAjwIAAIgCAACRAgAAjwIAAIQCAACYAgAAnQEAALQBAABzAgAAcgIAAHcCAACYAgAAngEAAJ0BAACgAQAAngEAAKQBAAA9AQAAnAIAAJ4BAACdAgAApAEAAJ4BAACdAgAAngEAAJwCAAByAgAAPQEAAJ4BAABAAQAAnAIAAD0BAACkAQAAnQIAAJwCAACkAQAAnAIAAEABAAA2AAAANQAAADoAAABQAgAAPgIAAEACAAAFAAAAAgAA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AF4AAABpAAAAVwAAAF4AAABdAAAAZwAAAGoAAABrAAAAbAAAAGoAAABtAAAAawAAAGkAAABeAAAAbgAAAF4AAABnAAAAbgAAAFUAAABvAAAAcAAAAHEAAAByAAAAcwAAAHQAAABrAAAAdQAAAHEAAABqAAAAUwAAAGcAAAB2AAAAbgAAAHYAAAB3AAAAbgAAAG4AAAB4AAAAaQAAAHkAAAB6AAAAewAAAGMAAAB8AAAAXAAAAHwAAABmAAAAXAAAAHwAAAB5AAAAewAAAGcAAAB7AAAAdgAAAGYAAAB7AAAAZwAAAHwAAAB7AAAAZgAAAHYAAAB7AAAAegAAADcAAAA8AAAANgAAAEEAAABHAAAARQAAAH0AAAB+AAAAfwAAAIAAAAB9AAAAfwAAADYAAABIAAAAgQAAAEMAAABKAAAASQAAAA4AAACCAAAAgwAAAIIAAACEAAAAhQAAAIYAAACFAAAAhwAAAIgAAACJAAAADgAAAIkAAACCAAAADgAAAIQAAACCAAAAigAAAIYAAACHAAAAiwAAAIUAAACMAAAAggAAAIUAAACNAAAAjAAAAIMAAACCAAAAjAAAAIEAAABDAAAASQAAAIcAAACEAAAAjgAAAIcAAACFAAAAhAAAAIIAAACJAAAAjwAAAH4AAAA9AAAAfwAAAI8AAACKAAAAggAAAJAAAACRAAAAkgAAADMAAAA9AAAANAAAAJMAAACUAAAAlQAAAJYAAACRAAAAlwAAAJcAAACRAAAAkAAAAJgAAAB3AAAAjwAAAHcAAACYAAAAmQAAAJgAAACPAAAAiQAAAIoAAACaAAAAmwAAAJwAAAB6AAAAnQAAAHoAAACcAAAAmwAAAHoAAACbAAAAmgAAAJwAAACKAAAAmwAAAJoAAACKAAAAegAAAIoAAACcAAAAjgAAAIoAAACOAAAAhAAAAI8AAAB6AAAAigAAAHoAAACPAAAAdgAAADkAAAAwAAAAPAAAADYAAAAwAAAAMgAAADAAAACeAAAAMQAAAHcAAAB2AAAAjwAAAJ4AAAA5AAAAnwAAAG4AAAB3AAAAoAAAAKEAAACiAAAAowAAAGgAAAChAAAAUQAAAFEAAACjAAAASwAAAKEAAABoAAAApAAAAHgAAACkAAAAaAAAAGgAAABpAAAAeAAAAKMAAACiAAAATAAAAEwAAABLAAAAowAAAKUAAACmAAAApwAAAKEAAACjAAAAUQAAAGgAAABRAAAAWAAAAFgAAABRAAAAUgAAAJMAAAClAAAApwAAAKgAAACpAAAAkwAAAJQAAACTAAAAqQAAAKIAAACkAAAAqgAAAHgAAACqAAAApAAAAKQAAACiAAAAoQAAAKAAAACrAAAAbgAAAKwAAACnAAAApgAAAHgAAACrAAAAqgAAAG4AAACrAAAAeAAAAKIAAACqAAAArQAAAJgAAACuAAAAmQAAAJkAAACuAAAArwAAALAAAAB/AAAAPQAAALEAAAB9AAAAgAAAAKAAAAB3AAAAmQAAALIAAAB9AAAAsQAAAKoAAACrAAAAoAAAAH8AAACwAAAAgAAAAKoAAACgAAAArwAAAD8AAABBAAAARAAAAKAAAACZAAAArwAAALMAAACsAAAAtAAAAEMAAAC1AAAASgAAADIAAAC2AAAASAAAADYAAACBAAAASQAAAK0AAACqAAAArwAAAEMAAABCAAAAtQAAALUAAABCAAAASgAAALcAAAC4AAAARQAAAK8AAACuAAAAuQAAALoAAACvAAAAuQAAALsAAABCAAAAPwAAAK8AAAC6AAAArQAAADAAAAA2AAAAPAAAADUAAAA2AAAASQAAAEcAAAC3AAAARQAAAEAAAABDAAAASAAAAEIAAAAzAAAASgAAALwAAACIAAAADgAAAL0AAAC+AAAAcAAAAFUAAABwAAAAcQAAALEAAAC/AAAAwAAAAL8AAACxAAAAwQAAAMIAAADDAAAAxAAAALsAAABEAAAAxQAAADUAAABKAAAAMwAAADMAAAC7AAAAxgAAAEYAAADFAAAARAAAALsAAADHAAAAxgAAADUAAAAzAAAAxgAAALAAAADIAAAAgAAAAA4AAADJAAAAvAAAAA4AAACDAAAABwAAAMUAAADHAAAAuwAAADMAAABCAAAAuwAAAMoAAADLAAAAwgAAAMwAAADNAAAAzgAAALQAAADNAAAAzAAAAMIAAADLAAAAzwAAAD8AAABEAAAAuwAAANAAAAAEAAAAAwAAAMYAAAA9AAAAMwAAAEEAAABFAAAARAAAAMIAAADEAAAAygAAANEAAADAAAAA0gAAAHkAAAB8AAAA0wAAANQAAADDAAAA1QAAAMAAAADWAAAA0gAAANMAAADUAAAA1QAAANcAAAAJAAAADQAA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AEABAABcAQAAZwEAAGgBAABgAQAAXwEAAGUAAADZAAAA2gAAABkAAAAYAAAAZgEAAE4BAABpAQAAGAAAAGkBAABOAQAATQEAAE0BAAA7AQAAUgEAAFMBAABZAQAAWwEAAFYBAABUAQAAUwEAAFMBAABbAQAAnQAAAEgAAABDAAAAgQAAAE0BAABSAQAAaQEAAGQBAABqAQAAXwEAAGoBAABkAQAAawEAAGwBAABtAQAANgEAAB0AAAAZAAAAZQEAAGkBAABSAQAAbgEAABgAAABpAQAAbgEAACMBAAAdAAAAZQEAAGwBAABLAQAAbQEAAEsBAABsAQAAbwEAAGUBAABmAQAAcAEAAGUBAABwAQAAIwEAABQAAABxAQAAEgAAAHIBAAAjAQAAcAEAAHMBAABmAQAAGAAAAGYBAAAfAAAAcAEAAHIBAABwAQAAHwAAAHMBAAB0AQAAZgEAAG0BAABEAQAANgEAAHUBAAB2AQAANAEAAHcBAAA+AQAAHAEAAHcBAAAcAQAAeAEAAHkBAABSAQAAQQEAABwBAAB6AQAAeAEAAGcBAAB5AQAAQQEAAEEBAABAAQAAZwEAAHYBAAB1AQAAewEAAGcBAAB8AQAAfQEAAEABAABjAQAAXQEAADgBAAA6AQAAQQEAAGMBAABAAQAAYQEAADQBAAA2AQAARAEAAH4BAAB/AQAAgAEAAGMBAABgAQAAYgEAADQBAABEAQAAdQEAAEcBAAB8AQAAXAEAAAcAAAAGAAAABQAAAGEBAABgAQAAYwEAAFwBAAB8AQAAZwEAAFsBAACBAQAAnQAAAJ0AAADTAAAAUwEAAGIBAABgAQAAaAEAAAwAAAD6AAAAAwEAAH4BAAAjAAAAJAAAAIIBAAAUAQAAEwEAAIMBAACEAQAAIAEAAPoAAAAMAAAAhQEAACQBAACCAQAAEwEAAAsAAAAGAAAAhQEAAAwAAAADAQAADQAAAEUBAABHAQAAXAEAAIYBAACHAQAASgEAAIABAABKAQAAfgEAAEMBAAAjAAAAfgEAAEoBAABDAQAAfgEAAIcBAACIAQAAZAEAAIcBAAA1AQAAiAEAAIcBAABkAQAASgEAADUBAACHAQAASgEAAFUBAABZAQAAUwEAAGQBAABXAQAASgEAADUBAABKAQAAhwEAAEQBAAA3AQAAdQEAAHcBAAB1AQAAPQEAAHcBAAA9AQAAPgEAAD0BAAB1AQAANwEAAHsBAAB1AQAAdwEAAIkBAAAgAQAASQEAAEsBAABvAQAASQEAAG8BAACJAQAASQEAAG0BAABLAQAARAEAAEQBAAAvAQAANwEAAIYBAAA1AQAAhwEAAEoBAACAAQAAhgEAAIUBAAAMAAAACwAAACABAACEAQAAJAEAAAYAAAD6AAAAhQEAAH4BAAAkAAAAfwEAABcBAACKAQAAHwEAABkBAACLAQAAGAEAABYBAAAYAQAAjAEAABcBAAAWAQAAigEAABYBAACMAQAAigEAAI0BAACAAQAAjgEAAAcBAACPAQAABgEAAI8BAAAHAQAAkAEAAJABAACRAQAAkgEAAI8BAACTAQAAfwEAAJABAAAHAQAAkQEAAAoBAACRAQAABwEAAJQBAACNAQAAkgEAAI0BAACOAQAAkgEAAJABAACTAQAAjwEAAJMBAACSAQAAjgEAAJABAACSAQAAkwEAAI4BAACAAQAAkwEAAH8BAACTAQAAgAEAAJUBAAB/AQAAJAAAAJYBAACXAQAAlAEAAJIBAACWAQAAlAEAAJEBAACWAQAAkgEAAGwBAAA1AQAAlwEAADUBAACGAQAAlwEAAGwBAACWAQAAmAEAAJEBAAAKAQAA/gAAAJQBAACGAQAAjQEAAAoBAAACAQAA/gAAAJYBAABsAQAAlwEAAJYBAACRAQAA/gAAAP4AAACYAQAAlgEAAP4AAAAEAQAAmAEAAJcBAACGAQAAlAEAAIABAACNAQAAhgEAAHcBAAB4AQAAmQEAAJkBAAB7AQAAdwEAAJkBAAB4AQAAmgEAAIgBAAA1AQAANAEAAJsBAAB2AQAAnAEAAGwBAAA2AQAANQEAAJoBAACdAQAAnAEAAGQBAACeAQAAawEAAJ0BAACbAQAAnAEAAJkBAACcAQAAdgEAAHsBAACZAQAAdgEAAHYBAACbAQAANAEAADQBAACbAQAAiAEAAJ8BAACgAQAAKgAAAJ4BAABkAQAAmwEAAJkBAACaAQAAnAEAAIgBAACbAQAAZAEAAIMBAAAgAQAACAEAAAgBAAChAQAAgwEAAAkBAAChAQAACAEAAKEBAAAJAQAAogEAAJ8BAACjAQAAoAEAAGwBAACYAQAApAEAACoAAAArAAAAnwEAAKIBAAAJAQAA3QAAAJ8BAAClAQAAowEAAN8AAACiAQAA3QAAAJgBAAAEAQAApAEAAJUBAAAkAAAApgEAAKYBAAAkAAAAHgAAAKQBAAAIAQAApwEAAKcBAABsAQAApAEAAKcBAAAgAQAAiQEAACYAAAClAQAAnwEAAIkBAABvAQAAbAEAAAgBAACkAQAABAEAAIkBAABsAQAApwEAAAgBAAAgAQAApwEAAN0AAADxAAAA4gAAAN0AAAAJAQAA8QAAAKgBAACpAQAAqgEAAKsBAACqAQAArAEAAKoBAACrAQAArQEAAKwBAACqAQAAqQEAAK0BAACrAQAArgEAAKsBAACsAQAArwEAAK4BAACrAQAArwEAAM4AAACwAQAArAEAALEBAACyAQAAswEAALQBAACzAQAAtQEAALUBAACzAQAAsgEAALYBAAC1AQAAsgEAALUBAAC2AQAAtwEAALgBAAC5AQAAtwEAAAkAAADXAAAACgAAALkBAAC6AQAAtwEAALUBAAC6AQAAuwEAALsBAAC0AQAAtQEAALcBAAC6AQAAtQEAAK8BAACsAQAAsAEAALQBAACwAQAAswEAALsBAACvAQAAtAEAABEAAAATAAAADwAAALQBAACvAQAAsAEAABAAAAC8AQAAEQAAAIMAAAAOAQAA/QAAAL0BAAC+AQAAvwEAAMABAAARAAAAvAEAAMEBAADCAQAAvwEAAL8BAAC+AQAAwQEAALkBAAC4AQAAwwEAAMQBAAC5AQAAwwEAAMUBAAC+AQAAxgEAAL4BAAC9AQAAxgEAALsBAAC6AQAAuQEAAK8BAAC7AQAAuQEAAMIBAADHAQAAvwEAAMEBAADIAQAAwgEAAMkBAADKAQAAtwAAAEcAAADJAQAAtwAAAMoBAADJAQAAywEAAMIBAADJAQAAPgAAAD4AAAC2AAAAwgEAAMgBAADJAQAAwgEAAEcAAAA+AAAAyQEAAMUBAADGAQAAzAEAAM0BAADOAQAAzwEAANABAADLAQAAzgEAANABAADRAQAA0gEAANEBAADQAQAAzgEAAMkBAADIAQAAywEAAMsBAADTAQAAzgEAANMBAADLAQAAyAEAAM8BAADTAQAAyAEAAMUBAADPAQAAvgEAAL4BAADPAQAAwQEAANQBAABqAQAAzAEAANUBAADMAQAAagEAAJ4BAADVAQAAagEAAGoBAABrAQAAngEAANMBAADPAQAAzgEAAMEBAADPAQAAyAEAAM8BAADFAQAAzAEAANYBAACaAQAA0gEAAHgBAADXAQAAmgEAANIBAACaAQAA1wEAAMIBAACoAQAArQEAANgBAADZAQAAaAEAANoBAADbAQAA3AEAANoBAADdAQAA2wEAANsBAADdAQAA3gEAAN4BAADYAQAAaAEAAN4BAADdAQAA2AEAAN8BAACoAQAAwgEAANgBAADdAQAA2QEAAGgBAADZAQAA4AEAAK4BAADdAQAA2gEAANkBAADdAQAA4QEAAOEBAADdAQAArgEAANwBAACuAQAA2gEAAK4BAADcAQAArQEAAL8BAADcAQAA2wEAAK0BAADcAQAAxwEAAL8BAADHAQAA3AEAAK8BAADiAQAArgEAANsBAAC9AQAAvwEAANsBAADeAQAAvQEAAK4BAADiAQAA4QEAAF8BAADeAQAAaAEAAOABAADhAQAA4wEAANQBAADeAQAAXwEAABAAAADkAQAAvAEAAN4BAADUAQAAxgEAAOUBAADDAQAA5gEAAOcBAADoAQAA5gEAAOMBAADlAQAA6AEAAOUBAADmAQAA6AEAAGoBAADUAQAAXwEAAEgBAADoAQAA5wEAAOMBAADDAQAA5QEAANQBAADMAQAAxgEAAOABAADZAQAA4QEAAGIBAABoAQAA4AEAAMMBAADjAQAAxAEAALkBAADEAQAA4wEAAEYBAABFAQAAYgEAAGIBAADgAQAA4wEAALkBAADpAQAA4gEAAOMBAADpAQAAuQEAAOIBAACvAQAAuQEAAOgBAABGAQAA4wEAAOgBAABIAQAARgEAAEYBAABiAQAA4wEAAOkBAADhAQAA4gEAAN4BAADGAQAAvQEAAOkBAADjAQAA4QEAAKgBAACqAQAArQEAAKgBAADfAQAA6gEAAK0BAADHAQAAwgEAANYBAADSAQAA0QEAACYAAADrAQAA7AEAAO0BAADWAQAA0QEAAOwBAAClAQAAJgAAAO4BAADWAQAA7QEAAO8BAADwAQAA1QEAAPABAADvAQAAzQEAAO8BAADOAQAAzQEAAMMBAAC4AQAA8QEAANUBAADwAQAAzAEAAPABAADPAQAAzAEAAPABAADNAQAAzwEAAJ0BAADWAQAA7gEAAO4BAADtAQAA8gEAANUBAADzAQAA7wEAAJ0BAADzAQAAngEAANEBAADvAQAA7QEAAO8BAADRAQAAzgEAAJ0BAACaAQAA1gEAAPIBAADtAQAA7wEAANUBAACeAQAA8wEAAO4BAADyAQAAnQEAAJ0BAADyAQAA8wEAAPIBAADvAQAA8wEAAJsBAACdAQAAngEAAKwBAADMAAAAzgAAALEBAAD0AQAA9QEAAPQBAACxAQAA9gEAAPQBAAD2AQAA9wEAALEBAAD4AQAAsgEAAPYBAACwAQAAzgAAAPkBAAD3AQAA+gEAAPYBAACxAQAAswEAAPYBAAD6AQAA9wEAAPYBAACzAQAAsAEAAPoBAAD2AQAAzQAAAPYBAADOAAAAzQAAAPcBAAD5AQAA9AEAAPsBAAD8AQAA/QEAAPsBAAD+AQAA/wEAAPsBAAD9AQAA/AEAAAACAAD7AQAA/AEAAAECAAD8AQAA+wEAAAECAAAAAgAA/AEAACoAAAApAAAAKwAAAAICAAADAgAABAIAAAMCAAACAgAABAIAAAUCAAADAgAABAIAALYBAAAGAgAABwIAAAcCAAAIAgAAtgEAAAcCAAAGAgAACQIAAAkCAAAGAgAACgIAAAYCAAALAgAACgIAAAQCAAAMAgAABQIAAA0CAAAKAgAACwIAALgBAAC3AQAA8QEAAAoCAAAEAgAAAwIAAA0CAAAEAgAACgIAAA4CAADxAQAAtwEAAPsBAAD9AQAA/gEAAA8CAAAMAgAAAQIAABACAAAAAgAADAIAABACAAARAgAAAAIAAA8CAAABAgAA+wEAAOYBAAAPAgAA5wEAAPsBAAD/AQAA5wEAAA8CAADmAQAAwwEAAA8CAAD7AQAA5wEAABECAAAoAAAAEgIAABICAAAoAAAAKgAAABECAAASAgAA+wEAAC4AAAATAgAALwAAAAACAAARAgAA+wEAAPsBAAASAgAA/QEAABECAAAQAgAAFAIAAC8AAAATAgAAFQIAAAwCAAAAAgAAAQIAABQCAAAoAAAAEQIAAAwCAAAWAgAAFwIAALcBAAAIAgAADgIAALIBAAALAgAABgIAALIBAAAGAgAAtgEAALYBAAAIAgAAtwEAAAwCAAAEAgAAFgIAAAQCAAANAgAAGAIAAAcCAAAOAgAACAIAAAwCAAAZAgAABQIAABkCAAADAgAABQIAAAwCAAAPAgAAGQIAABkCAAAHAgAACQIAAAkCAAAKAgAAAwIAAMMBAADxAQAADwIAAPEBAAAOAgAAGQIAAAMCAAAZAgAACQIAABkCAAAOAgAABwIAAPEBAAAZAgAADwIAABoCAAAbAgAAHAIAALEBAAD1AQAAHQIAAB4CAAAuAAAAHwIAAC4AAAAgAgAAHwIAAPQBAAAfAgAAGgIAABwCAAD0AQAAGgIAAB8CAAAgAgAAGgIAABoCAAAgAgAAGwIAABwCAAAdAgAA9AEAAC0AAAAgAgAALgAAABsCAAAgAgAALQAAAPgBAAAhAgAACwIAABsCAAAdAgAAHAIAAB0CAAAbAgAAIgIAAB0CAAAiAgAAIQIAALIBAAD4AQAACwIAACMCAAAiAgAAGwIAAB8CAAD5AQAAHgIAAB8CAAD0AQAA+QEAAA0CAAAiAgAAJAIAALEBAAAdAgAAIQIAALEBAAAhAgAA+AEAAPUBAAD0AQAAHQIAAAsCAAAhAgAADQIAAA0CAAAhAgAAIgIAACUCAAAYAgAAJgIAABcCAAAnAgAAFAIAACgCAAApAgAAFwIAACkCAAAnAgAAFwIAACgCAAAqAgAAKwIAABQCAAAsAgAALAAAACYCAAAtAgAALgIAACwCAAAnAgAAKQIAACwCAAApAgAALwIAACwCAAAUAgAAJwIAAC4CAAAwAgAAJgIAAC0CAAAxAgAALgIAADACAAAlAgAAJgIAADICAAAlAgAAMAIAADMCAAArAgAAMgIAACoCAAAyAgAAKwIAAC4CAAA0AgAAMwIAACsCAAAvAgAAKAIAADMCAAAyAgAAMAIAAC4CAAAzAgAAMAIAACgCAAAvAgAAKQIAADMCAAAvAgAAKwIAAC8CAAAzAgAANAIAADUCAAAYAgAAJQIAACoCAAAlAgAAMgIAACwAAAApAAAAFAIAADUCAAAEAgAAGAIAACkAAAAoAAAAFAIAAAQCAAACAgAAFgIAAAICAAAqAgAAFgIAADUCAAACAgAABAIAAAwCAAAXAgAAFAIAACoCAAA1AgAAJQIAAAwCAAAUAgAAEAIAABcCAAAqAgAAKAIAABcCAAAWAgAAKgIAADUCAAAqAgAAAgIAAC0CAAAmAgAAGAIAADYCAAA3AgAAOAIAADYCAAA5AgAANwIAADoCAAA2AgAAOAIAADkCAAA2AgAAOwIAABUCAAA5AgAAOwIAABUCAAA7AgAAOgIAABUCAAA6AgAALwAAADsCAAA2AgAAOgIAABMCAAA5AgAAFQIAADwCAAA4AgAAPQIAADoCAAA4AgAAPAIAABsCAAAvAAAAIwIAAD4CAAA6AgAAPAIAACMCAAAvAAAAOgIAADoCAAA+AgAAIwIAABsCAAAtAAAALwAAADwCAAA9AgAAPwIAAD8CAABAAgAAPAIAAEACAAA+AgAAPAIAAD0CAABBAgAAPwIAACICAAAjAgAAJAIAABgCAABBAgAALgIAACMCAAA+AgAAJAIAAEECAAA0AgAALgIAADECAABBAgAAGAIAAEECAAAxAgAAPwIAADECAABAAgAAPwIAAD0CAAA0AgAAQQIAABgCAAAxAgAALQIAAA0CAAAkAgAAGAIAAD4CAABAAgAAQgIAAC4CAAAxAgAAGAIAAEICAAAxAgAAGAIAABgCAAAkAgAAQgIAAEACAAAxAgAAQgIAACQCAAA+AgAAQgIAAEMCAABEAgAARQIAAEYCAABHAgAASAIAAEUCAADAAQAAvAEAAEcCAABFAgAASAIAAEUCAABEAgAASAIAAEMCAABFAgAAvAEAAEkCAABIAgAARAIAAEkCAABEAgAASgIAAEsCAABIAgAASQIAAEwCAABKAgAAQwIAAEsCAABJAgAASgIAAE0CAACYAAAATAIAAEwCAACYAAAATgIAAE4CAABKAgAATAIAAJgAAABNAgAArgAAAEoCAABOAgAASwIAAIkAAABLAgAATgIAAEoCAABEAgAAQwIAAJgAAACJAAAATgIAAOsBAAAmAAAAJQAAAE8CAABQAgAAJwAAAFECAAAlAAAAJwAAAFICAABTAgAArgAAACUAAABRAgAA5AEAACcAAABQAgAAVAIAAFQCAABRAgAAJwAAALwBAADkAQAAUQIAAFQCAABQAgAAVQIAALwBAABRAgAAVQIAALwBAABVAgAAQwIAAFUCAABRAgAAVAIAAFICAACuAAAATQIAACUAAADkAQAA6wEAAFYCAABDAgAAVQIAAFcCAABTAgAAUgIAAFcCAABYAgAAUwIAAFkCAABPAgAAJwAAAFACAABPAgAAWgIAAFoCAABXAgAAVgIAAFACAABaAgAAVgIAAFYCAABXAgAAUgIAAFcCAABZAgAAWAIAAE0CAABDAgAAUgIAAFoCAABPAgAAWQIAAFcCAABaAgAAWQIAAFYCAABSAgAAQwIAAEMCAABNAgAATAIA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AIsAAACNAgAAjgIAAI0CAACLAAAAjwIAAOwAAACLAAAAjgIAAIcAAACPAgAAiwAAAIcAAACOAAAAjwIAAJwAAACBAQAAjgAAAIEBAACcAAAAnQAAAI8CAACOAAAAgQEAAI0CAACPAgAAgQEAAIoCAACQAgAAWQEAAIoCAACCAgAAkAIAAJACAACCAgAAkQIAAIwCAACRAgAAggIAAFoBAABZAQAAkAIAAJECAACSAgAAXgEAAJACAACRAgAAWgEAAIsCAACSAgAAkQIAAIwCAACLAgAAkQIAAFoBAACRAgAAXgEAAIEBAACSAgAAjQIAAJICAACBAQAAXgEAAIEBAABbAQAAXgEAAI0CAACLAgAA9QAAAI4CAACNAgAA9QAAAI0CAACSAgAAiwIAAI4CAAD1AAAA7AAAAJMCAACUAgAAlQIAAJQCAACTAgAAlgIAAJcCAACYAgAAmQIAAJkCAACYAgAAmgIAAJsCAADnAAAAnAIAAOYAAACcAgAA5wAAAJ0CAACeAgAAnwIAAKACAAChAgAAogIAAKACAACiAgAAowIAAKACAACjAgAApAIAAKUCAACmAgAApAIAAKcCAACkAgAApgIAAKcCAACmAgAApAIAAKUCAACoAgAApgIAAKkCAACqAgAAqAIAAKgCAACrAgAApgIAAKwCAACtAgAApgIAAPYAAACGAgAA9AAAAK4CAACVAgAAkwIAAK0CAACuAgAAoAIAAKsCAACoAgAAqgIAAKwCAACWAgAArQIAAIoBAACMAQAAqgIAAKsCAACqAgAArwIAAKsCAACvAgAAnQIAAB8BAACKAQAAqgIAAKkCAACwAgAAqgIAAKoCAACwAgAAHwEAAK0CAACVAgAArgIAALECAACyAgAAswIAAJQCAACTAgAAlQIAAKYCAACtAgAApAIAAK0CAACgAgAApAIAAIgCAACbAgAAsgIAAJwCAAC0AgAAmwIAAJYCAACTAgAAlQIAAJYCAACVAgAArQIAALUCAAC2AgAAlAIAAKwCAAC3AgAAlgIAALgCAACWAgAAtwIAAJQCAAC2AgAAuQIAAJYCAAC4AgAAtQIAALYCAAC1AgAAugIAAJYCAAC1AgAAlAIAAIcCAAC7AgAAgwIAAKcCAAC3AgAApgIAAJsCAACGAgAA9gAAANAAAAC0AgAAnAIAALwCAAC7AgAAhwIAAJsCAAD2AAAA5wAAALoCAAC9AgAAtgIAAIgCAAC8AgAAhwIAALUCAAC4AgAAmQIAALUCAACZAgAAvgIAAL4CAACZAgAAmgIAAL8CAACeAgAArwIAAL4CAAC6AgAAtQIAAAMAAACyAgAAtAIAAJ0CAADAAgAAqwIAAK8CAADBAgAAvwIAALcCAACmAgAAwAIAAK8CAACMAQAAwQIAAMACAACmAgAAqwIAAJ4CAACdAgAArwIAAAMAAAAAAAAAAgAAAMICAACeAgAAwwIAAJ4CAAC/AgAAiwEAAL8CAACMAQAAGAEAAL8CAAAYAQAAiwEAAMQCAACYAgAAlwIAAMQCAACXAgAAxQIAAMQCAADFAgAAxgIAAIwBAAC/AgAAwQIAABQBAACLAQAAGQEAAJkCAAC4AgAAlwIAALMCAACyAgAAxwIAAKwCAACmAgAAtwIAALcCAADAAgAAxQIAALcCAACnAgAApgIAAMgCAACnAgAAtwIAAJ0CAACfAgAAxgIAAJsCAACIAgAAhgIAAJcCAAC4AgAAyAIAAOYAAABVAAAA9wAAALMCAADJAgAAygIAAJcCAADIAgAAxQIAAMUCAADIAgAAtwIAAMkCAADLAgAAygIAALMCAADKAgAAsQIAALwCAACIAgAAzAIAAJoCAAC8AgAAzAIAAK8CAACqAgAAjAEAAJ8CAADCAgAAxgIAAJ8CAACeAgAAwgIAALgCAACnAgAAyAIAAIsBAADDAgAAngIAAMUCAADAAgAAxgIAAM0CAADGAgAAwgIAAM0CAADEAgAAxgIAAJ0CAADGAgAAwAIAAJoCAACYAgAAxAIAALcCAACnAgAAuAIAALICAACxAgAAzAIAABQBAADOAgAAiwEAAAQAAAD3AAAAAAAAAMwCAACIAgAAsgIAAM8CAAACAAAAAQAAAJoCAADMAgAAsQIAAMcCAACyAgAAAwAAANAAAAADAAAAtAIAAAQAAADmAAAA9wAAAMoCAACaAgAAsQIAAIQBAADQAgAAwwIAAOYAAADQAAAAnAIAAAMAAAACAAAAxwIAALICAACbAgAAtAIAANMAAACJAgAAVgEAABQBAACCAQAAzgIAACQBAADOAgAAggEAAMMCAACLAQAAzgIAAIQBAADDAgAAzgIAAJoCAADEAgAAvAIAANECAADQAgAA0gIAANECAADCAgAA0AIAANMCAAC7AgAA1AIAAMQCAAC7AgAAvAIAAM0CAADSAgAA1AIAANECAADSAgAAzQIAANACAADCAgAAwwIAAMoCAADLAgAAvgIAANECAADNAgAAwgIAAAIAAACzAgAAxwIAAAIAAADPAgAAswIAAMQCAADUAgAAuwIAAM0CAADUAgAAxAIAAL4CAACaAgAAygIAAMsCAAC6AgAAvgIAACQBAACEAQAAzgIAALkCAADVAgAAlAIAAJMCAACUAgAA1QIAAJMCAACgAgAArgIAAKECAACgAgAAkwIAAKECAADWAgAAogIAANcCAADWAgAAoQIAANgCAADTAgAA1AIAANICAADYAgAA1AIAANMCAACDAgAAuwIAANMCAADYAgAAgwIAAIQCAADZAgAA2gIAAIQCAACDAgAA2AIAAKIBAADaAgAAoQEAANkCAADYAgAA0AIAAIQBAACDAQAA2QIAANkCAACEAgAA2AIAANkCAACDAQAAoQEAANoCAADZAgAAoQEAANICAADQAgAA2AIAAIQCAADaAgAAggIAANsCAACMAgAA3AIAAFUBAACDAgAAhAIAANoCAADbAgAA3AIAANoCAACiAQAA2wIAANoCAADcAgAAggIAAN8AAADbAgAAogEAAIwCAACCAgAA3AIAANsCAADfAAAAjAIAAIQBAADZAgAA0AIAAEYAAADdAgAA3gIAAEYAAAC4AAAA3QIAANcBAADeAgAA3QIAAN0CAAC4AAAAygEAAEYAAADeAgAAxQAAADUAAADGAAAAxwAAAEYAAABFAAAAuAAAAN4CAADXAQAA3wIAAMoBAADXAQAA3QIAAMoBAAC4AAAAtwAAAL8AAADBAAAAyAAAANcBAADKAQAA0gEAANIBAADKAQAA0AEAAK4AAABTAgAAuQAAANABAADKAQAAywEAAHoBAADXAQAAeAEAAHoBAADfAgAA1wEAAOACAADhAgAA4gIAAOMCAADkAgAAkQAAAOACAACRAAAA4QIAADIAAAAxAAAAtgAAADsAAADlAgAANwAAAD0AAAB+AAAAOwAAALYAAAA+AAAAQAAAAEgAAAC2AAAAQAAAAOYCAAA6AAAAOAAAADEAAACeAAAAtgAAALEAAADAAAAAsgAAALIAAADAAAAA2wAAAOcCAADbAAAA0QAAAOcCAADoAgAA6QIAAJAAAADoAgAA0QAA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AFcAAABYAAAAUQAAAFYAAABLAAAAWQAAAFoAAABbAAAAVwAAAFsAAABaAAAAXAAAAFEAAABLAAAAXQAAAF4AAABZAAAAXQAAAFMAAABfAAAATgAAAFwAAABLAAAATgAAAEsAAABgAAAAWAAAAFcAAABaAAAAYQAAAGIAAABeAAAAYgAAAGEAAABeAAAAWQAAAGEAAABaAAAAYgAAAF8AAABjAAAAZAAAAGMAAABfAAAAYQAAAGUAAABYAAAAYQAAAGYAAABlAAAAQAAAAGcAAABoAAAAZwAAAGkAAABqAAAAawAAAGwAAABqAAAAZwAAAG0AAABpAAAABwAAAG4AAABvAAAAcAAAAFQAAABxAAAAUAAAAE0AAABMAAAATQAAAHIAAABKAAAAcwAAAG8AAAByAAAASgAAAHIAAABgAAAAcgAAAG8AAABxAAAAcgAAAHEAAABgAAAAdAAAAHUAAAB2AAAAagAAAHUAAABrAAAAdwAAAHYAAAB4AAAAeQAAAHUAAABqAAAAdwAAAHgAAAB6AAAAVAAAAHsAAABkAAAAfAAAAHsAAAB9AAAAfgAAAHQAAAB/AAAAcAAAAHsAAABUAAAAawAAAHQAAABwAAAAewAAAHAAAAB0AAAAfwAAAIAAAAB+AAAAgAAAAIEAAACCAAAAgAAAAIMAAACEAAAAdgAAAIEAAACAAAAAhQAAAIMAAACCAAAAgwAAAIUAAACGAAAAhQAAAIcAAACIAAAAiAAAAIYAAACFAAAAhgAAAIgAAACJAAAAWAAAAGUAAABPAAAAigAAAGQAAACLAAAAigAAAIwAAABkAAAAigAAAIQAAACGAAAAhgAAAI0AAACOAAAAZgAAAGMAAACMAAAAZgAAAIwAAACPAAAAjQAAAI8AAACMAAAAZQAAAJAAAABPAAAAMQAAAJEAAAAvAAAALwAAAJEAAAAwAAAAMAAAAJEAAACSAAAAkgAAAJEAAACTAAAAPAAAADsAAAAlAAAAKQAAAJQAAACVAAAAJQAAAJYAAAA8AAAAKAAAAJQAAACWAAAAPAAAAJYAAACXAAAAmAAAAJkAAACWAAAALgAAADAAAACUAAAAmgAAADAAAACSAAAAlAAAAJoAAACbAAAAmwAAAJYAAACUAAAAkgAAAJwAAACdAAAAngAAAJsAAACdAAAAkwAAAJ8AAACcAAAAoAAAAEUAAAA2AAAAPAAAAJcAAAA2AAAANgAAAJcAAACgAAAAmAAAAJcAAACZAAAAlwAAAKEAAACiAAAAoAAAAKIAAACjAAAAowAAAKQAAACgAAAApQAAAEYAAACgAAAAngAAAKYAAACYAAAAngAAAJ0AAACmAAAApwAAAKMAAAChAAAAowAAAKgAAACpAAAAqQAAAKgAAACqAAAApwAAAKYAAACrAAAArAAAAKsAAACmAAAArAAAAKsAAAAJAAAAqwAAAKwAAAAJAAAACQAAAKwAAAAKAAAApQAAAK0AAACuAAAApQAAAK8AAACtAAAArwAAAKUAAACwAAAApAAAAKkAAACwAAAAsQAAAK8AAACwAAAAiwAAAGQAAAB8AAAAqgAAALEAAACpAAAArwAAALEAAACqAAAAqAAAALIAAACqAAAACwAAALIAAACnAAAACwAAAKcAAACrAAAADgAAALIAAAALAAAAqgAAAA4AAACzAAAADgAAAA0AAACzAAAADAAAALQAAACzAAAAQwAAALUAAABtAAAAbQAAALUAAAC2AAAArgAAALcAAAC1AAAAtwAAALgAAAC5AAAAugAAAHUAAAC7AAAAuwAAALkAAAB6AAAAegAAALkAAAC8AAAAuwAAALcAAAC5AAAAvQAAAL4AAAC5AAAAvQAAAL8AAAC+AAAAdwAAALwAAADAAAAAvAAAAMEAAADAAAAAwgAAAMMAAACHAAAAwgAAAMMAAACHAAAAvAAAAL4AAADBAAAAwgAAAL4AAADDAAAAvAAAALkAAAC+AAAAxAAAAI0AAACJAAAAwwAAAMQAAACJAAAAxAAAAMMAAADFAAAAxgAAAMMAAAC+AAAAjQAAAMcAAACPAAAAjwAAAMgAAADJAAAATwAAAEkAAABYAAAAjQAAAMoAAADHAAAAjwAAAMsAAADIAAAAyAAAAMsAAADMAAAAjwAAAMcAAADLAAAAxwAAAMoAAADLAAAAygAAAMQAAADLAAAAywAAAMQAAADNAAAABgAAAEgAAAAhAAAAGgAAACEAAAAeAAAAGgAAABkAAAAGAAAAuAAAAK0AAADOAAAArwAAAM8AAACtAAAArQAAAM8AAADOAAAAzwAAANAAAADOAAAAGwAAABoAAAAeAAAAuAAAAL0AAAC5AAAAuAAAAM4AAAC9AAAAzgAAANEAAAC9AAAAvQAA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ACMAAAAjAAAAIQAAACQAAAAjAAAAJAAAACUAAAAfAAAAIAAAACYAAAAnAAAAKAAAACkAAAApAAAAKgAAACsAAAApAAAAKwAAACwAAAApAAAALAAAAC0AAAAtAAAALAAAAC4AAAAtAAAALgAAAC8AAAAvAAAALgAAADAAAAAvAAAAMAAAADEAAAAnAAAAKQAAAC0AAAAnAAAALQAAADIAAAAnAAAAMgAAADMAAAAsAAAAKwAAADQAAAArAAAAKgAAADUAAAA2AAAANwAAADgAAAA3AAAAOQAAADoAAAA3AAAAOgAAADgAAAA7AAAAPAAAAD0AAAA9AAAAPAAAAD4AAAA+AAAAPAAAAD8AAAA+AAAAPwAAAEAAAABBAAAAQgAAAEMAAABBAAAAQwAAAEQAAABFAAAARgAAAEcAAABIAAAASQAAAEoAAABIAAAASgAAAEsAAABJAAAATAAAAEoAAABNAAAATgAAAE8AAABPAAAATgAAAFAAAABPAAAAUAAAAFEAAABRAAAAUAAAAFIAAABTAAAAVAAAAFUAAABTAAAAVQAAAFYAAABTAAAAVgAAAFcAAABXAAAAVgAAAFgAAABZAAAAWgAAAFsAAABZAAAAWwAAAFwAAABcAAAAWwAAAF0AAABeAAAAXwAAAGAAAABeAAAAYAAAAGEAAABeAAAAYQAAAGIAAABiAAAAYQAAAGMAAABkAAAAZQAAAGYAAABmAAAAZQAAAGcAAABnAAAAZQAAAGgAAABnAAAAaAAAAGkAAABqAAAAawAAAGwAAABqAAAAbAAAAG0AAABqAAAAbQAAAG4AAABuAAAAbQAAAG8AAABwAAAAcQAAAHIAAAByAAAAcQAAAHMAAABwAAAAdAAAAHUAAAB2AAAAcQAAAHAAAAB2AAAAcAAAAHUAAAByAAAAdwAAAHAAAAB3AAAAeAAAAHAAAAB3AAAAeQAAAHgAAAB1AAAAegAAAHsAAAB1AAAAewAAAHYAAAB8AAAAfQAAAH4AAAB0AAAAfwAAAHUAAABxAAAAgAAAAHMAAACAAAAAgQAAAHMAAACAAAAAggAAAIMAAACAAAAAgwAAAIEAAACCAAAAhAAAAIMAAAB8AAAAfgAAAHsAAAB8AAAAewAAAHoAAACFAAAAhgAAAIcAAACFAAAAiAAAAIkAAACFAAAAiQAAAIYAAACJAAAAigAAAIYAAACLAAAAjAAAAIkAAACLAAAAiQAAAIgAAACLAAAAjQAAAIwAAACNAAAAjgAAAIwAAACLAAAAjwAAAI0AAACPAAAAkAAAAI0AAACQAAAAkQAAAI0AAACQAAAAkgAAAJEAAACSAAAAkwAAAJEAAACTAAAAlAAAAJEAAACTAAAAlQAAAJQAAACPAAAAlgAAAJAAAACWAAAAlwAAAJAAAACWAAAAmAAAAJcAAACYAAAAmQAAAJcAAACLAAAAmgAAAI8AAACIAAAAmwAAAJwAAACIAAAAnAAAAIsAAACbAAAAnQAAAJwAAACbAAAAngAAAJ0AAACeAAAAnwAAAJ0AAACgAAAAoQAAAKIAAACjAAAApAAAAKUAAACmAAAApwAAAKgAAACmAAAAqAAAAKkAAACpAAAAqAAAAKoAAACnAAAApgAAAKsAAACnAAAAqwAAAKwAAACsAAAAqwAAAK0AAACsAAAArQAAAK4AAACuAAAArQAAAK8AAACwAAAAsQAAALIAAACyAAAAsQAAALMAAACxAAAAsAAAALQAAACxAAAAtAAAALUAAAC1AAAAtAAAALYAAAC2AAAAtAAAALcAAAC2AAAAtwAAALgAAACyAAAAswAAALkAAAC6AAAAuwAAALwAAAC7AAAAugAAAL0AAAC+AAAAvwAAAMAAAAC+AAAAwAAAAMEAAADBAAAAwAAAAMIAAAC/AAAAvgAAAMMAAADDAAAAvgAAAMQAAADFAAAAxgAAAMcAAADGAAAAxQAAAMgAAADGAAAAyAAAAMkAAADKAAAAywAAAMwAAADKAAAAzAAAAM0AAADNAAAAzAAAAM4AAADNAAAAzgAAAM8AAADPAAAAzgAAANAAAADLAAAAygAAANEAAADRAAAAygAAANIAAADTAAAA1AAAANUAAADTAAAA1QAAANYAAADWAAAA1QAAANcAAADUAAAA0wAAANgAAADUAAAA2AAAANkAAADZAAAA2AAAANoAAADZAAAA2gAAANsAAADbAAAA2gAAANwAAADdAAAA3gAAAN8AAADdAAAA3wAAAOAAAADgAAAA3wAAAOEAAADeAAAA3QAAAOIAAADeAAAA4gAAAOMAAADjAAAA4gAAAOQAAADjAAAA5AAAAOUAAADlAAAA5AAAAOYAAAAIAAAAAQAAAOEAAAABAgAAIAAAAHdpbGRfZ3Jhc3Nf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AGEAAABiAAAAYwAAAGMAAABiAAAAZAAAAGMAAABkAAAAZQAAAGEAAABgAAAAYgAAAGUAAABkAAAAZgAAAGUAAABmAAAAZwAAAGcAAABmAAAAaAAAAGkAAABqAAAAawAAAGkAAABsAAAAagAAAGwAAABtAAAAagAAAGwAAABuAAAAbQAAAG8AAABwAAAAcQAAAG8AAAByAAAAcwAAAHMAAAByAAAAdAAAAHMAAAB0AAAAdQAAAHYAAAB0AAAAdwAAAHYAAAB3AAAAeAAAAHkAAAB6AAAAewAAAHsAAAB6AAAAfAAAAHkAAAB3AAAAfQAAAHgAAAB3AAAAeQAAAG8AAABxAAAAcgAAAHUAAAB0AAAAdgAAAH4AAAB/AAAAgAAAAH4AAACAAAAAgQAAAIIAAACBAAAAgwAAAIIAAACDAAAAhAAAAIAAAAB/AAAAhQAAAIYAAAB/AAAAfgAAAH4AAACBAAAAggAAAIcAAACIAAAAiQAAAIcAAACJAAAAigAAAIoAAACJAAAAiwAAAIoAAACLAAAAjAAAAIwAAACLAAAAjQAAAI4AAACIAAAAhwAAAI4AAACPAAAAiAAAAHgAAAB5AAAAewAAAJAAAACRAAAAkgAAAJEAAACTAAAAkgAAAJMAAACUAAAAlQAAAJMAAACVAAAAkgAAAJQAAACWAAAAlQAAAJcAAACQAAAAkgAAAJgAAACZAAAAmgAAAJsAAACcAAAAnQAAAJsAAACdAAAAngAAAJ8AAACbAAAAngAAAJgAAACaAAAAoAAAAJwAAACYAAAAoAAAAJwAAACgAAAAnQAAAKEAAACiAAAAowAAAKIAAACkAAAAowAAAKQAAAClAAAApgAAAKQAAACmAAAAowAAAKcAAACoAAAAqQAAAKoAAACrAAAArAAAAKgAAACqAAAArAAAAKgAAACsAAAAqQAAAK0AAACuAAAArwAAALAAAACxAAAArQAAALAAAACyAAAAsQAAAK0AAACxAAAArgAAALMAAAC0AAAAtQAAALYAAAC3AAAAuAAAALYAAAC1AAAAtwAAALgAAAC3AAAAuQAAALgAAAC5AAAAugAAALMAAAC1AAAAtgAAALsAAAC8AAAAvQAAALsAAAC9AAAAvgAAAL8AAAC8AAAAwAAAAMAAAAC8AAAAuwAAAMEAAADCAAAAwwAAAMEAAADDAAAAxAAAAMQAAADDAAAAxQAAAMUAAADDAAAAxgAAAMUAAADGAAAAxwAAAMgAAADHAAAAyQAAAMcAAADGAAAAyQAAAMoAAADCAAAAwQAAAMsAAADMAAAAzQAAAMsAAADNAAAAzgAAAM8AAADLAAAAzgAAAM8AAADOAAAA0AAAANEAAADQAAAA0gAAANEAAADSAAAA0wAAAM4AAADNAAAA1AAAANMAAADSAAAA1QAAAM8AAADQAAAA0QAAANYAAADXAAAA2AAAANgAAADZAAAA2gAAANgAAADaAAAA2wAAANgAAADXAAAA2QAAANsAAADaAAAA3AAAANwAAADaAAAA3QAAANwAAADdAAAA3gAAANwAAADeAAAA3wAAAN8AAADeAAAA4AAAADEAAAA1AAAAMgAAAA=='),c=>c.charCodeAt(0)),v=new DataView(bytes.buffer),j=0;
 function num(){let r=v.getInt32(j,true);j+=4;return r}
 function name(){let n=num(),t=new TextDecoder().decode(bytes.subarray(j,j+n));j+=n;return t.replace('.jpg','')}
 function nums(n,C){let a=new C(bytes.buffer.slice(j,j+n*4));j+=n*4;return a}
 let total=num();
 for(let h=0;h<total;h++){
  let k=num(),style=num(),n=num(),l=num(),key=name(),aux=name(),f=nums(8*n,Float32Array),ix=nums(l,Uint32Array);
  // Complete boulder scan, retessellated for the touch tier.
  let g=new T.BufferGeometry(),b=new T.InterleavedBuffer(f,8);
  for(let [field,sz,o] of [['position',3,0],['normal',3,3],['uv',2,6]])g.setAttribute(field,new T.InterleavedBufferAttribute(b,sz,o))
  g.setIndex(new T.BufferAttribute(ix,1));
  let leaf=style===1,rock=style===2;
  let tex=images[key],mask=leaf?images[aux]:tex;
  if(!tex||!mask)throw Error('缺少植被材质 '+key);
  for(let t of [tex,mask]){t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true}
  let material=mat(`varying vec3 rgb,pt,n;varying vec2 tc;
  void main(){tc=uv;rgb=instanceColor;pt=(instanceMatrix*vec4(position,1.)).xyz;
  n=normalize(mat3(instanceMatrix)*normal);${leaf?'pt.x+=.043*sin(clock*2.6+pt.x+pt.z*.35)*position.y;':''}
  gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);}`,`
  uniform sampler2D bark,cutout;varying vec3 rgb,pt,n;varying vec2 tc;
  void main(){
  ${leaf?'if(texture2D(cutout,tc).r<.377)discard;':''}
  vec3 ray=pt-cameraPosition;float z=length(ray);ray/=z;
  vec3 a=texture2D(bark,tc).rgb*rgb;
  float diffuse=.28+abs(dot(normalize(n),day10>.18?sun:luna10))*.9;
  vec3 light=mix(vec3(.13,.25,.47),mix(vec3(1.41,1.2,1.16),vec3(1.49,.86,.48),dawn),day10);
  vec3 fog=mix(vec3(.006,.021,.059),mix(vec3(.155,.255,.352),vec3(.41,.27,.173),dawn),day10)+storm10*vec3(.27,.4,.73);
  if(pt.z< -7200.&&pt.z> -14500.){
   float daw=day10,towards=max(0.,dot(sun,ray));
   float v1=fb(pt.xz*.0077+clock*.005),v2=fb(pt.xz*.023+clock*.009);
   float sheen=pow(towards,12.)*daw;
   float low=1.-smoothstep(22.,185.,pt.y-87.*v1+57.*v2);
   float v=1.-exp(-max(0.,z-95.)*(.00068+.00032*(1.-daw)+.00057*low));
   float curl=exp(-abs(pt.y-147.*v2-29.+32.*v1)*.021)*smoothstep(44.,314.,z);
   vec3 air=mix(vec3(.018,.041,.082),vec3(.217,.329,.424),daw)+vec3(.66,.312,.109)*sheen;
   vec3 loom=vec3(.024,.053,.093)*(.67+.82*daw)+a*diffuse*vec3(.64,.83,.75)*(.22+.55*daw);
   loom=mix(loom,air,v)+vec3(.32,.329,.31)*(.018+.332*daw)*(curl+.19*low)*(.38+.62*v2);
   gl_FragColor=vec4(loom,1.);
  }else{
    float night22=(1.-day10)*(.56+.44*step(-7010.,pt.z));
    float rim22=pow(clamp(1.-abs(dot(normalize(n),ray)),.0,1.),3.);
    float up22=clamp(.46+.613*n.y,.06,1.);
    vec3 ground22=a*diffuse*(light+.75*storm10);
    float under22=clamp(.217+up22*.69+.093*rim22,.28,1.);
    ground22+=night22*(vec3(.012,.024,.031)*(.436+.93*up22)+vec3(.012,.017,.021)*rim22);
    ground22+=vec3(.048,.071,.081)*day10*under22*(.36+.64*rim22);
    float trans22=1.-exp(-z*.0051);
    float erase22=smoothstep(254.,532.,z);
    float mist22=1.-exp(-z*(.00214+.00137*wet10+.0012*sand10+.0033*cloud11v));
    float low22=exp(-abs(pt.y-57.-18.*sin(.011*pt.x+.021*pt.z))*.012);
    fog+=night22*(vec3(.006,.014,.021)*trans22+vec3(.012,.023,.032)*low22);
    vec3 body22=mix(ground22,fog,mist22);
    body22+=night22*vec3(.005,.013,.02)*trans22;
    body22=mix(body22,fog,erase22*.69);
    gl_FragColor=vec4(body22,1.);
  }}`,{uniforms:{...uni,bark:{value:tex},cutout:{value:mask}}});
  let groups=new Map();
  for(let i=0;i<sites12.length;i+=9){
   if(sites12[i]!==k)continue;
   let [,v,x,y,z,yaw,d,w,H]=sites12.slice(i,i+9),id=Math.floor(z/280);
   if(Math.abs(x)>(light12?178:350)||light12&&(i/9%3===1||k>=7&&i%4))continue;
   if(!groups.has(id))groups.set(id,[]);
   groups.get(id).push([x,y,z,yaw,d,w,H,v])
  }
  let item=new T.Object3D();
  for(let [id,group] of groups){
   let m=new T.InstancedMesh(g,material,group.length);
   group.forEach(([x,y,z,yaw,d,w,H,v],i)=>{
     item.position.set(x,y,-z);item.scale.set(w,H,d);item.rotation.y=-yaw*PI/180;item.updateMatrix();m.setMatrixAt(i,item.matrix)
     let col=leaf?[[.847,1.044,.89],[5.3,.52,.12],[4.9,1.55,.18],[1.16,1.48,1.61]][v]:rock?[[.82,.91,1.03],[1.15,.94,.78],[1.18,.75,.43],[.74,.87,.69]][v]:[.63,.56,.46];
     m.setColorAt(i,new T.Color(...col).multiplyScalar(.87+.27*sin(8.13*x)))
   });scene.add(m);grove12.push([m,(id+.5)*280,k>=7?337:light12?488:722])
  }
 }
}

// Thin, wind-sheared vapour inside the mountain pass.
const mistMaterial=mat(`varying vec2 v;varying float dist;void main(){v=uv;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);dist=-p.z;gl_Position=projectionMatrix*p;}`,
`varying vec2 v;varying float dist;void main(){float e=max(0.,1.-length(v-.5)*2.);float n=fb(v*vec2(14.,6.)+vec2(clock*.18,dist*.001));
float a=smoothstep(.18,.75,n)*e*e*smoothstep(.5,20.,dist)*(1.-smoothstep(180.,440.,dist));
gl_FragColor=vec4(mix(vec3(.2,.38,.58),vec3(.63,.45,.31),dawn)*(.14+.86*day10),a*(.119+.146*day10+.062*wet10+.626*cloud11v));}`,{transparent:true,depthWrite:false});
let mists=new T.InstancedMesh(new T.PlaneGeometry(1,1),mistMaterial,530),dummy=new T.Object3D();
for(let j=0;j<530;j++){let z=range(-520,5490);dummy.position.set(range(-165,165),height11(z)+range(-92,-25)+61*cloud11(z),-metres22(z));dummy.scale.set(range(97,285),range(21,57),1);dummy.rotation.set(0,range(-.8,.8),range(-.08,.08));dummy.updateMatrix();mists.setMatrixAt(j,dummy.matrix)}
scene.add(mists);mists.renderOrder=-2;

const rain10=new T.InstancedMesh(new T.PlaneGeometry(1,1),flat(0xabccee,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}),1630);
scene.add(rain10);rain10.frustumCulled=false;
const skybolt10=group(scene),hot10=flat(new T.Color(5,8,16),{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
let n10=97015,crack10=()=>((n10=Math.imul(n10,1664525)+1013904223>>>0)/4294967296);
let line10=[[0,0,0]];
for(let j=1;j<46;j++){
 let [x,y,z]=line10.at(-1),v=[x+crack10()*8-4,y-2.7,z+crack10()];line10.push(v);
 if(j%5===2){
 let q=[v];for(let k=0;k<10;k++)q.push([q.at(-1)[0]+(j%2?1:-1)*(crack10()*4-.5),v[1]-k*2,v[2]-2]);
 tube(skybolt10,hot10,q,.052,16,4)
 }}
tube(skybolt10,hot10,line10,.119,75,5);
let heard10=-1;

const flock10=group(scene),birds10=[],quill10=albedo(0x142135,{roughness:.86}),down10=albedo(0xb5b7aa,{roughness:.79});
for(let j=0;j<17;j++){
 let o=group(flock10);
 ellipse(o,down10,0,0,0,.326,.091,.075);ellipse(o,quill10,.27,.037,0,.134,.086,.086);
 ellipse(o,quill10,.39,.016,0,.126,.037,.034);
 let joints=[];
 for(let side of [-1,1]){
 let arm=group(o,.057,0,0);joints.push(arm);
 mesh(arm,grid(6,12,(u,v)=>[.054-.31*u+.117*v-.067*v*v,.034*sin(PI*u),v*side*.743]),quill10);
 mesh(arm,grid(28,4,(u,v)=>[.12-.32*u-.21*v,.029*sin(u*PI)-.051*v*v,(.683+.45*v+.032*cos(u*14*PI)*v)*side]),quill10);
 mesh(o,grid(5,5,(u,v)=>[-.16-.29*v,.047*v,(.04*u+.106*v)*side]),quill10)
 }
 birds10.push({o,joints})
}
function fly10(t){
 for(let i=0;i<lanterns10.length;i++){
 let k=i>>1;lanterns10[i].position.set(1.87*sin(t*.48+k),2.61*sin(t*.49+k)+.64*sin(t*.89),-1.41*sin(t*.71+k))
 }
 let marks=[2.63,10.34,15.01,22.95,34.74],n=marks.findIndex(z=>abs(z-t)<3.2);
 flock10.visible=n>=0;if(n<0)return;
 let at=marks[n],s=n%2?-1:1;
 for(let i=0;i<birds10.length;i++){
 let {o,joints}=birds10[i],v=t-at-.069*i,beat=t*(7.3+.49*sin(i*19))+i*35.423;
 let x=s*(17.8*v-7.9*cos(i*77.1)),y=height11(120*at)+6.7+6.25*sin(i*15.1)+1.63*v,z=120*at+i*3.01+2.4*v;
 o.position.set(x,y+9*(1-smooth(15.4,23,abs(x)))*(1-smooth(22,36,abs(metres22(z)-dist))),-metres22(z));o.rotation.y=s<0?PI:0;
 o.rotation.z=.07*cos(beat);
 for(let j=0;j<2;j++)joints[j].rotation.x=(1-j*2)*(.26+.58*sin(beat));
 }
}

function environment(){
 for(let plume of splash20){plume.visible=abs(-plume.position.z-dist)<735;if(plume.visible)plume.lookAt(cam.position)}
 for(let [m,z,cut] of grove12)m.visible=abs(dist-z)<cut;
 let region=d=>d<6910?0:d<14900?1:d<26700?2:d<40300?3:4;
 for(let [m,a,b,moving] of blocksLand15)m.visible=region(.5*(a+b))===region(dist)&&a<dist+3160&&b>dist-3160&&!(z.freeSky&&moving);
 fly10(elapsed);
 let t=elapsed,alt=z.dusk(),day=smooth(-.175,.25,alt),night=1-day,dusk=exp(-((alt/.311)**2));
 let bank=z.cloud(),dust=z.casts===2&&z.launch()>=0?smooth(1,5,z.age())*(.36+.61*z.warning()):0,wet=z.casts===0?(1-smooth(67,73,t))*.29:0;
 let power=0,mark=0;
 for(let when of [12.7,42.41,57.44]){
 let dt=t-when,s=exp(-((dt/.068)**2))+.57*exp(-(((dt-.151)/.039)**2));if(s>power){power=s;mark=when}
 if(dt>.18&&dt<.52&&heard10!==when&&state==='running'){heard10=when;boom(66,.52)}
 }
 power+=.42*z.flash()+.17*z.stepSignal()+.11*z.charge15();
 uni.sun.value.set(z.sunY(),z.sunHeight(),-z.sunX()).normalize();
 uni.luna10.value.set(z.lunarY(),z.lunarH(),-z.lunarX()).normalize();
 key.position.copy(uni.sun.value).multiplyScalar(22);rim.position.copy(uni.luna10.value).multiplyScalar(14);
 uni.ambient15.value.set(z.warning(),z.pulse(),z.cover());
 uni.cloud11v.value=dist>14800?.14+.21*z.warning()+.5*z.cloud():cloud11(z.flight());uni.day10.value=day;uni.dawn.value=dusk;uni.storm10.value=power;uni.wet10.value=wet;uni.sand10.value=dust;
 sky.position.copy(cam.position);ocean.position.z=cam.position.z;
 mists.position.x=16*sin(t*.27);mists.position.y=5.8*bank+1.8*cos(t*.34);
 uni.clock.value=t;uni.flash.value=impact;uni.wind.value=wind;
 key.color.setRGB(.94+.42*dusk,.99-.39*dusk,1.05-.71*dusk);
 key.intensity=.41+day*1.89+power*2.3;ambient.intensity=.69+.73*day+power;
 ambient.color.setRGB(.46+.25*day,.61+.17*day,.91);
 rim.intensity=1.13+.52*day+impact*2.43;
 skybolt10.visible=mark>0&&power>.09;skybolt10.position.set(51*sin(mark*1.7),cam.position.y+102,-dist-118);skybolt10.scale.x=mark>33?1:-1;hot10.opacity=power;
 rain10.visible=wet+dust>.005;
 if(rain10.visible){
  rain10.material.opacity=.27*wet+.57*dust;rain10.material.color.setHex(wet>0?0xbddfff:0xffb24c);
  for(let j=0;j<rain10.count;j++){
   dummy.position.set(cam.position.x+23.9*sin(38.23*j+t*.27),cam.position.y+16.5-((17.11*j+t*(wet>0?17.6:1.5))%33),(977.31*j+dist+5090)%50.9-33.8-dist);
   dummy.rotation.set(1.08*wet,-.055,-.29-1.19*dust,'ZXY');dummy.scale.set(.011,.71*wet+.21*dust,1);dummy.updateMatrix();rain10.setMatrixAt(j,dummy.matrix)
  }rain10.instanceMatrix.needsUpdate=true
 }
}
const ocean=mesh(scene,new T.PlaneGeometry(5900,5900),mat(`
 varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}
`,banks+`varying vec3 w;void main(){
 vec3 d=normalize(w-cameraPosition);
 vec3 col=hazeLayer(d,length(w-cameraPosition),mix(vec3(.014,.052,.087),horizon(d)*.51,exp(d.y*5.)));
 gl_FragColor=vec4(col,1.);
}`));ocean.rotation.x=-PI/2;ocean.position.y=-120;



const atan2=Math.atan2,floor15=Math.floor,mx=max,mn=min,Ease=smooth,Follow=damp;function rules(){let o={};
 o.t=0,o.gap=21,o.charge=4,o.mana=77,o.milk=1,o.hp=100,o.pill=2;
 o.boost=-80,o.seal=-80,o.step=-80,o.drink=-80,o.feed=-80;
 o.x=0,o.y=0,o.enemy=0,o.reach=110,o.link=0,o.echo=-80,o.route=0,o.radial=0;
 o.bonus=0,o.cut=0,o.grace=0,o.buffer=-80,o.dead=0,o.hold=0;
 o.dashAt=-80,o.hurt=-80,o.dodge=-80,o.drift=0,o.tuck=0,o.escapeDir=1;
 o.priorFlight=0,o.priorHeight=0,o.priorGap=0,o.skyTime=0,o.turn=0,o.airLoss=0,o.steerY=0,o.steerX=0;
 o.casts=0,o.land=0,o.dodges=0,o.misses=0,o.gate=0;
 o.cue=false,o.freeSky=false,o.done=false;
 o.age=function(){return o.t-o.seal;}
 o.since=function(){return o.t-o.echo;}
 o.due=function(){return o.casts==0?87.6:o.seal+60;}
 o.interval=function(){return o.casts?o.age():o.t;}
 o.launch=function(){return o.casts==0?-80:o.age()-(o.casts==1?2.70:o.casts==2?.78:1.22);}
 o.local=function(){return mn(60,o.age());}
 o.intro=function(){return o.t<8.14?1:0;}
 o.winter=function(){return o.casts==3&&o.age()<44?1:0;}
 o.home=function(){return o.casts==3?Ease(43.2,58,o.age()):0;}
 o.ascent=function(){return o.casts?0:Ease(69.45,72.7,o.t)-Ease(75.4,79.5,o.t);}
 o.cloud=function(){
  if(!o.casts)return Ease(71,73.95,o.t)-Ease(77.05,80.35,o.t);
  if(o.casts==3)return Ease(39.7,42.95,o.age())-Ease(44.05,47.6,o.age());
  return 0;
 }
 o.dawn14=function(){
  if(o.casts==0)return -1.24+1.319*Ease(72.03,81.12,o.t);
  return .079+6.28318530718*sat(o.age()/60)+(o.casts==3?.173*Ease(60,66,o.age()):0);
 }
 o.dusk=function(){return .917*sin(o.dawn14());}
 o.sunAngle=function(){return o.dawn14();}
 o.flash=function(){return o.casts==0?mx(1-Ease(.017,o.t<1.11?.117:.251,abs(o.t-1.11)),.287*(1-Ease(.017,.263,abs(o.t-5.54)))):0;}
 o.black=function(){return Ease(7.13,7.78,o.t)-Ease(8.16,9.04,o.t);}
 o.slam=function(){return o.casts==0?Ease(64.45,65.17,o.t)-Ease(69.36,70.72,o.t):0;}
 o.split=function(){return o.casts!=1?0:Ease(.14,.72,o.age())-Ease(2.41,2.98,o.age());}
 o.heel=function(){return o.casts==0?Ease(58.44,59.36,o.t):1;}
 o.fold=function(){return o.casts==0?Ease(66.06,66.95,o.t):1;}
  // The authored cycle starts and ends on the same double-support pose.
 // Whole strides o.reach the exact four acoustic attacks in the night pass.
 o.stride22=function(who22){
  if(o.casts){
   let lead22=who22==0?0:who22==1?.36:.82;
   return 2+o.age()/(1.32+.021*who22)+lead22+.075*sin(.57*o.age()+.76*who22);
  }
  if(o.t<19.35)return mx(0,8+(o.t-19.35)/1.45);
  if(o.t<32.65)return 8+9*(o.t-19.35)/13.30;
  if(o.t<46.30)return 17+9*(o.t-32.65)/13.65;
  if(o.t<59.10)return 26+9*(o.t-46.30)/12.80;
  if(o.t<63.4)return 35+3*(o.t-59.10)/4.30;
  return 38+Ease(63.61,65.87,o.t)+Ease(66.27,68.48,o.t);
 }
 o.ringAge22=function(who22){
  let f22=o.stride22(who22);
  if(!o.casts&&o.t>63.39)return o.t<65.87?o.t-63.4:o.t<68.48?o.t-65.87:o.t-68.48;
  return (f22-floor15(f22))*(o.casts?1.32+.021*who22:1.46);
 }
 o.tread22=function(who22){
  let p22=o.stride22(who22);
  let q22=p22-floor15(p22);
  let n22=floor15(p22)-2*floor15(p22*.5);
  return 30+29*(n22+q22-.047*sin(q22*6.28318530718));
 }
 o.walk=function(){
  if(o.t<8.14)return 94+12*Ease(.44,1.39,o.t);
  if(o.casts>0||o.t<63.4)return o.tread22(0);
  return 30+2.*Ease(63.43,64.29,o.t)+5.3*Ease(64.15,64.79,o.t)+17.6*Ease(64.71,65.71,o.t)+4.1*Ease(65.67,65.89,o.t)
    +1.1*Ease(65.77,66.061,o.t)+3.84*Ease(66.055,66.303,o.t)+1.58*Ease(66.293,66.87,o.t)
    +4.86*Ease(66.65,67.66,o.t)+15.43*Ease(67.41,68.48,o.t)+2.16*Ease(68.42,68.69,o.t)+10.2*Ease(68.72,69.95,o.t)+12.9*Ease(69.93,71.63,o.t);
 }
 o.scriptFrame22=function(group22,who22){
  let f22=who22==0?o.walk():o.tread22(who22);
  if(group22!=5||o.t<8.14)return f22;
  if(o.casts){
   let closed22=f22<59?118-f22:f22;
   return closed22<=69?closed22+60:closed22;
  }
  return o.t<63.4&&f22>59?118-f22:f22;
 }
 o.rigFrame=function(group17){return o.scriptFrame22(group17,0);}

 o.blast=function(){return Ease(.0,.095,o.t-o.hurt)-Ease(.12,1.27,o.t-o.hurt);}
 o.relief=function(){return Ease(.0,.15,o.t-o.dodge)-Ease(.37,1.88,o.t-o.dodge);}
 o.wave=function(){return 1-Ease(.025,.75,o.t-o.step);}
 o.boom=function(){return mx(o.wave(),o.blast());}
 o.gold=function(){
  if(o.t<8.14)return .57*Ease(.39,.74,o.t);
  if(o.casts)return mx(o.pulse(),.26);
  return mx(mx(o.wave(),Ease(67.79,68.32,o.t)-Ease(68.57,69.39,o.t)),Ease(-2.37,-.44,o.interval()-o.threat())*(1-Ease(-.11,.72,o.interval()-o.threat())));
 }
 o.pulse=function(){return mx(1-Ease(.07,.76,o.t-o.echo),o.blast());}
 o.hush=function(){return o.casts==2?Ease(2.14,3.87,o.age())-Ease(8.15,10.22,o.age()):0;}
 o.release=function(){return o.casts==3?mx(Ease(2.7,3.92,o.age())-Ease(6.16,7.51,o.age()),Ease(41.1,43.51,o.age())-Ease(46.2,49.01,o.age())):0;}
 o.wrap=function(){return o.casts==0?0:Ease(-.35,-.02,o.launch())-Ease(.09,1.73,o.launch());}
 o.cover=function(){return o.casts==0?0:Ease(-.165,-.008,o.launch())-Ease(.08,.38,o.launch());}
 o.heat=function(){return o.casts==0?0:mx(.53*Ease(.0,.51,o.age())*(1-Ease(.07,.68,o.launch())),Ease(-.4,.0,o.launch())-Ease(.17,2.82,o.launch()));}
 o.signal=function(){return o.freeSky?0:o.casts==0?sat(.21+.79*(1-Ease(2,24,o.gap))) * (1-Ease(70.9,73.36,o.t)):o.link;}
 o.ready=function(){return o.casts<3?Ease(-2.7,0,o.t-o.due()):0;}
 o.air=function(){
  if(o.intro()>0)return .16;
  let low=1-.9*(Ease(66.44,67.86,o.t)-Ease(68.64,70.06,o.t));
  let held=o.casts==0?1-.88*Ease(81,85.11,o.t):1-.76*o.ready();
  return low*held*(o.casts?(o.casts==1?.13:.24)+Ease(0,.81,o.age())*(o.casts==1?.87:.76):1)*(1-.88*o.hush())*(1-.8*o.home())*(1-.66*o.warning())*(1-.55*o.blast());
 }
 o.threat=function(){
  if(o.casts==0)return o.t<23.9?19.35:o.t<37.2?32.65:o.t<50.9?46.30:o.t<63?59.10:1000;
  if(o.casts==1)return o.age()<31?22.65:o.age()<51?42.11:1000;
  if(o.casts==2)return o.age()<32?21.1:o.age()<49?39.7:1000;
  return o.age()<28?18.6:o.age()<39.8?35.3:1000;
 }
 o.need=function(){
  if(o.casts==0)return o.t<23.9?-1:o.t<37.2?1:o.t<50.9?1:-1;
  if(o.casts==1)return -2;
  if(o.casts==2)return o.age()<32?1:-1;
  return o.age()<28?2:3;
 }
 o.warning=function(){
  let q=o.interval()-o.threat();
  return Ease(-4.15,-2.34,q)-Ease(-.11,.24,q);
 }
 o.alert=function(){return o.warning()>.087;}
 o.hint=function(){
  if(o.done||o.t<8.73)return 0;
  if(o.cue)return o.casts+5;
  if(o.alert()){
   let k=o.need();
   if(!o.casts)return k<0?14:15;
   if(o.casts==1)return 16;
   if(o.casts==2)return k>0?17:18;
   return k==2?19:20;
  }
  if(o.t-o.dodge>0&&o.t-o.dodge<1.63)return o.casts==1?22:o.casts==2?23:o.casts==3?24:21;
  if(o.t-o.hurt>0&&o.t-o.hurt<1.69)return 25;
  if(!o.casts){
   if(o.t<12.03)return 1;
   if(o.t<15.24)return 2;
   if(o.t>24.1&&o.t<27.23)return 3;
   if(o.t>36.91&&o.t<39.84)return 4;
   if(o.t>50.66&&o.t<54.49)return 8;
   if(o.t>80.85&&o.t<83.79)return 26;
  }
  if(o.casts==1&&o.age()>7.91&&o.age()<11.91)return 9;
  if(o.casts==1&&o.age()>13.73&&o.age()<17.06)return 28;
  if(o.casts==2&&o.age()>9.61&&o.age()<12.22)return 10;
  if(o.casts==3&&o.age()>56.41&&o.age()<60.43)return 11;
  if(o.casts>0&&o.casts<3&&o.age()>54.9&&o.age()<58.65)return 27;
  return 0;
 }
 o.atShelf=function(){return (o.casts==0&&o.t>75)||(o.casts==1&&o.launch()<0);}
 o.bodies=function(){return !o.freeSky&&(o.casts!=0||o.t<70.69||o.t>79.46);}
 o.wings=function(){return o.casts==0?1-Ease(80,86,o.t):Ease(-.5,.4,o.launch())*(1-.6*o.home());}
 // The story follows authored stations. Only the o.steady stretches get new metres.
 // Quadratic onset after the dash keeps its o.launch speed and exit tangent intact.
 o.span22=function(v){
  if(v<=0)return 0;
  return v<270?v*v/540:v-135;
 }
 o.metres22=function(d){
  if(d<7180)return d-4380+.695*o.span22(d-891);
  if(d<14800)return d;
  if(d<23300)return d+.94*mx(0,d-17500);
  if(d<31500)return d+3950+.82*o.span22(d-963-25400);
  return d+9210+.693*o.span22(d-951-33100);
 }
 o.passage=function(){
  if(o.casts>1&&o.launch()<0)return o.priorFlight;
  if(!o.casts)return 17500+mx(0,mn(63.25,o.t-8.15))*53+o.route;
  let a=mx(0,o.launch());
  let slip=621*Ease(0,2.99,a);
  if(o.casts==1)return -88+mn(58,a)*77+slip+o.route;
  if(o.casts==2)return 25400+mn(59.4,a)*76+slip+o.route;
  if(o.age()<43.76)return 33100+mn(43,a)*79+slip+o.route;
  return 10200+mn(22.7,o.age()-43.76)*54.1;
 }
 o.flight=function(){return o.atShelf()?11202:o.passage();}
 o.finish=function(){return o.casts==3?Ease(49.5,58.98,o.age()):0;}
 o.heightOld=function(q){
  return 119+42*sin(q*.0068-.95)+19*sin(q*.0141+.28)+12*cos(q*.00324)+72*exp(-((q-1340)/260)*((q-1340)/260))+115*exp(-((q-3045)/324)*((q-3045)/324))+78*exp(-((q-3770)/269)*((q-3770)/269));
 }
 o.steady=function(){
  if(o.t<8.14||o.atShelf())return 0;
  if(o.casts==0)return Ease(8.14,9.25,o.t)*(1-Ease(64,68,o.t));
  return Ease(0,3.21,o.launch())*(1-.7*o.ready());
 }
 o.skyCurtain=function(){return mx(o.cloud(),o.cover());}
 o.escape=function(){return o.casts==3?Ease(34,41.8,o.age())*(1-Ease(45.2,53,o.age())):0;}
 o.curve=function(d){
  if(d>32000){let q=d-33100;return 44*sin(q*.0038+.73)-23*sin(q*.00677);}
  if(d>24000){let q=d-25400;return 54*sin(.0041*q+.54)+23*cos(.0075*q);}
  if(d>15000){let q=d-17500;return 27*sin(.0061*q)+12*sin(.0112*q+.71)+8*cos(.0164*q-.32);}
  return 0;
 }
 o.originY=function(){
  let d=o.flight();
  if(o.atShelf())return -2.4+3.17*(1-Ease(76.13,82.65,o.t));
  return o.curve(d)+.5*sin(o.t*.93)+o.drift*28+o.escapeDir*14*o.home();
 }
 o.heading=function(){
  let d=o.flight();
  if(o.atShelf())return 2+98*Ease(76.69,80.51,o.t)+7*Ease(82.16,85.67,o.t);
  return 57.29578*atan2(o.curve(d+73)-o.curve(d),o.metres22(d+73)-o.metres22(d))+o.drift*19.8;
 }
 o.height=function(){
  if(o.casts>1&&o.launch()<0)return o.priorHeight;
  let d=o.flight(),h=0;
  if(o.atShelf()){
    let landF=Ease(76.1,83.44,o.t);
    let drop=1-Ease(82.58,83.65,o.t);
    h=347.6+586*(1-landF)+7*drop-.48*(1-Ease(.08,.76,abs(o.t-83.52)));
  }else if(d>=32000){
    let q=d-33100;
    h=73+38*sin(.00365*q+.61)+27*cos(.00751*q-.5)+76+18*sin(q*.0051)+123*Ease(30.2,42.2,o.age())+38*(Ease(15.6,18.94,o.age())-Ease(19.12,23.71,o.age()));
  }else if(d>=24000){
    let q=d-25400;
    h=27+10*sin(.0042*q)+9*cos(.0091*q+.31)+48+12*sin(q*.0041+1.73)+37*Ease(24.3,33,o.age());
  }else if(d>=15000){
    let q=d-17500;
    h=16.45+3.25*cos(q*.0067)+2.36*sin(q*.0116)+4*Ease(30,49,o.t)+683*Ease(69.6,74.32,o.t);
  }else if(d>7000){
    let q=d-10200;
    h=269+17*cos(q*.0081)-16*sin(q*.0054)+94*Ease(210,951,q)+28.7*o.home();
  }else{
    h=o.heightOld(d);
    if(o.casts==1){
    let under=mx(Ease(18.27,21.75,o.age())-Ease(23.13,24.95,o.age()),Ease(37.77,41.02,o.age())-Ease(42.53,44.73,o.age()));
    h-=16.5*under+2.37*under*o.relief();
   }
  }
  if(o.casts>0&&o.launch()>=0)h+=121*Ease(0,1.26,o.launch())*(1-Ease(1.27,4.4,o.launch()));
  return h+(.52-.35*o.home())*sin(2.31*o.t)*o.steady()-2.9*o.blast();
 }
 o.direct=function(){
  if(o.casts==0)return Ease(64.42,65.35,o.t)-Ease(80.37,82.24,o.t);
  return o.casts==1?Ease(.04,.66,o.age())-Ease(2.85,3.31,o.age()):0;
 }
 o.turnBack=function(){
  return o.casts==0?Ease(64.62,65.36,o.t)-Ease(70.47,72.18,o.t):o.split();
 }
 o.angle=function(look){
  if(o.casts==0){
   let r=Ease(69.01,71.73,o.t)-Ease(74.92,77.25,o.t);
   let rollDown=Ease(74.97,77.91,o.t)-Ease(78,81.46,o.t);
   let aim=Ease(81.48,83.16,o.t)-Ease(83.44,84.53,o.t);
   return -5.7+look*(2-5.97*(1-Ease(1.2,5,o.gap)))+look*1.57*(Ease(68.37,68.85,o.t)-Ease(69.15,69.77,o.t))+r*88-55*rollDown-22*aim+3.94*(Ease(79.8,81.43,o.t)-Ease(82.23,83.21,o.t))+4.6*Ease(83.83,85.16,o.t);
  }
  let bankAim=o.casts==1?-4.9*o.warning()+3.8*o.relief():o.casts==3&&o.age()<23?6.27*o.warning()-2.11*o.relief():0;
  return -7.3+(1-look)*bankAim+look*3.6-3.5*o.home()+18*Ease(-.19,.59,o.launch())*(1-Ease(.64,2.11,o.launch()))+o.escape()*13.8;
 }
 o.bank=function(){
  if(o.casts==0)return 8*o.ascent()+26*sin((o.t-74.48)*1.67)*(Ease(73.5,75,o.t)-Ease(79,81.8,o.t))-3.1*sin(o.t*9)*Ease(82.82,83.31,o.t)*(1-Ease(83.36,84.37,o.t));
  return 7*sin(o.launch()*3.81)*o.wrap() + 11*o.drift;
 }
 o.lens=function(r){
  let nearK=o.casts==0?r*(1-Ease(1.18,6,o.gap)):0;
  let rearF=o.casts?19*(1-o.home()):14+4.3*Ease(5,12,o.gap);
  return 105-r*rearF-16.4*nearK-5.67*nearK*(Ease(68.36,68.91,o.t)-Ease(69.15,69.80,o.t))+10*o.heat()+6.25*(1-Ease(.09,.91,o.t-o.boost))-6*o.home()-5*o.ready()+9*o.cloud()+3*o.blast();
 }
 o.sunHeight=function(){return .917*sin(o.dawn14());}
 o.sunX=function(){return -.71934*cos(o.dawn14())-.2767*sin(o.dawn14());}
 o.sunY=function(){return .69466*cos(o.dawn14())-.28653*sin(o.dawn14());}
 o.lunarX=function(){return o.t<=75?.9079:-o.sunX();}
 o.lunarY=function(){return o.t<=75?.199:-o.sunY();}
 o.lunarH=function(){return o.t<=75?.369:-o.sunHeight();}
 o.stepSignal=function(){return 1-Ease(.18,1.52,o.t-o.step);}
 o.judge=function(){
  if(o.casts==3)return Ease(27.46,29.25,o.age())-Ease(35.52,38.42,o.age());
  return 0;
 }
 o.fixedLight=function(){return o.casts==0&&o.t<71?1:0;}
 o.trail=function(){return o.casts==0?0:Ease(.26,1.73,o.age())*(1-Ease(39.7,43.87,o.casts==3?o.age():0));}
 o.smoothWing=function(){return 1-Ease(54,57,o.casts==3?o.age():0);}
 o.nearFoe=function(){return o.casts==0?1-Ease(1.23,5.9,o.gap):0;}
 o.bough=function(){return Ease(.63,.96,o.t)-Ease(1.14,1.54,o.t);}
 o.thump=function(){return (1-Ease(.01,.38,abs(o.t-1.27)))+.62*(1-Ease(.015,.28,abs(o.t-5.58)));}
 o.openingD=function(){
  if(o.t<.64)return 86.4-29.12*o.t;
  if(o.t<1.067)return 2.126-.423*(o.t-.64);
  if(o.t<3.087)return 53.71+13.9*Ease(1.12,3.14,o.t);
  return 89.49+4.12*Ease(3.35,7.02,o.t)-7.91*Ease(5.29,7.42,o.t);
 }
 o.openingS=function(){
  if(o.t<.64)return -57.7+13.84*o.t;
  if(o.t<1.067)return -1.214+.85*(o.t-.64);
  if(o.t<3.087)return -43.64-13.7*Ease(1.12,3.14,o.t);
  return -54.53+7.13*Ease(3.29,7.4,o.t);
 }
 o.openingH=function(){
  if(o.t<.64)return 31.8-7.53*o.t;
  if(o.t<1.067)return 18.751-.213*(o.t-.64);
  if(o.t<3.087)return 74.+17.53*Ease(1.12,3.14,o.t);
  return -71.4+4.68*Ease(3.67,7.35,o.t);
 }
 o.openingYaw=function(){
  let aimD22=o.t<3.087?0:9.+23.36*Ease(3.05,7.22,o.t);
  let aimS22=o.t<3.087?0:-6.-8.*Ease(3.05,7.22,o.t);
  return 57.2957795*atan2(aimS22-o.openingS(),aimD22-o.openingD());
 }
 o.openingPitch=function(){
  if(o.t<.64)return -13.72-1.94*o.t;
  if(o.t<1.067)return -7.87+1.37*Ease(.64,1.066,o.t);
  if(o.t<3.087)return -49.61+1.61*Ease(1.16,3.087,o.t)+.76*o.thump()*cos(o.t*53);
  return 30.784+6.22*Ease(3.09,5.59,o.t)-1.71*Ease(5.66,7.22,o.t)+.872*o.thump()*cos(o.t*47);
 }
 o.openingLens=function(){return o.t<.64?62.:o.t<1.067?42.7: o.t<3.087?53.+11.*o.thump()+12.*Ease(1.22,3.12,o.t):67.43-7.21*Ease(3.09,7.24,o.t)+5.8*o.thump();}
 o.showHero=function(){return o.t<.64||o.t>=8.14?1:0;}
 o.charge15=function(){return (1-Ease(.04,1.17,o.t-o.boost))+.82*Ease(68.5,70.62,o.t)*(1-Ease(71.11,74,o.t));}
 o.markSide=function(){return o.casts==1&&o.age()<2.94?1:0;}
 o.twinSide=function(){
  if(o.casts==1&&o.age()<4.93)return (4.5+.53*o.gap)*Ease(.4,1.86,o.age())+.76*Ease(.37,.95,o.age())+8.6*Ease(1.87,2.89,o.age())*(1-Ease(3.4,4.89,o.age()));
  return 2.68+.435*o.gap;
 }
 o.twinRear=function(){
  if(o.casts==1&&o.age()<4.25)return -10.48*Ease(1.49,2.77,o.age())+(.231*o.gap+10.48)*Ease(2.76,4.23,o.age());
  return .217*o.gap+1.18;
 }
 o.ghost=function(){return o.judge()*.84*(1-o.skyCurtain());}
 o.corona=function(){return .52+.3*o.gold()+.09*sin(o.t*4.6);}
 o.cameraShock=function(){return o.blast()*.79+o.wave()*.35+o.wrap()*.44+o.thump()*.66;}
 o.wrist15=function(){return mx(o.charge15(),mx(o.ready(),o.warning()*.38));}
 o.launchGaze=function(){return o.casts>0?Ease(-.64,-.18,o.launch())*(1-Ease(.4,1.98,o.launch())):0;}
 o.controls17=function(){
  if((!o.casts&&o.t<70.4)||(o.casts==1&&o.age()<2.41))return 1;
  return (1.-o.direct())*(1.-o.launchGaze());
 }
 o.adjust=function(look){return look*(1.-o.turnBack())*o.controls17()+o.turnBack();}
 o.spin=function(look){return o.adjust(look)*180;}
 o.positionH=function(){return o.intro()?327+o.openingH()+(o.t>=.64&&o.t<1.067?9.:0.):o.height();}
 o.positionS=function(){return o.intro()?8327.+o.openingS()+(o.t>=.64&&o.t<1.067?23.:0.):o.originY();}
 o.positionD=function(){return o.intro()?16935+o.openingD()+(o.t>=.64&&o.t<1.067?31.:0.):o.metres22(o.flight());}
 o.force=function(){return mx(o.direct(),o.launchGaze());}
 o.windEye17=function(){
  if(o.casts==2&&o.age()>12.5&&o.age()<45.87)return o.age()<30?27596.3:29005.9;
  if(o.casts==3&&o.age()>11.5&&o.age()<22.7)return 35106;
  return -1;
 }
 o.windSide17=function(){
  return o.curve(o.windEye17())+(o.casts==2?(o.age()<30?-36:34):1.7);
 }
 o.ground17=function(){
  let v=o.windEye17()-(o.casts==2?25400:33100);
  return o.casts==2?22+10*sin(.0042*v)+9*cos(.0091*v+.31):78+38*sin(.00365*v+.61)+27*cos(.00751*v-.5);
 }
 o.lift=function(){return Ease(.01,.48,o.t-o.feed)-Ease(.55,1.15,o.t-o.feed)+Ease(.01,.48,o.t-o.drink)-Ease(.55,1.15,o.t-o.drink);}
 // Asymmetrical o.reach & recovery. The sampled fist closes in staggered stages.
 o.breathe16=function(s){
  return (.41+.47*o.steady())*(1-.54*o.home())*(sin(o.t*2.27+s*1.03)+.37*cos(o.t*4.63-.61*s)+.21*sin(o.t*7.11+.64*s));
 }
 o.work16=function(s){
  let w=o.casts?(o.casts==1?-.38:o.casts==2?-.74:.81):.46;
  return o.steady()*(1.-o.ready())*(s*(.33*o.steerX+.26*o.drift)-.28*o.steerY+w*.49*o.warning()*s)+.39*o.breathe16(s)+.91*o.blast();
 }
 o.curl16=function(s){
  let q=.128+.069*o.breathe16(s)+.29*mx(0,s*o.steerX)*o.steady()+.28*abs(o.steerY)*o.steady()+.19*o.warning()*(1+s*.43);
  q+=.65*o.wave()+.66*o.charge15()+.83*o.blast()+.32*o.relief()+.81*o.lift()*(s>0?1:.21);
  if(o.casts==3)q+=.24*(1.-o.home())*o.judge();
  return sat(mx(o.ready(),q));
 }
 o.hold16=function(s){
  if(o.dead>0)return 26+21*Ease(.5,.93,o.dead);
  let grip=o.curl16(s),h=o.heat(),l=o.launch();
  let delay=s>0?.064:-.026;
  let f=24+24.87*grip+21*(1-h)*Ease(.01,.35,l-delay)*(1-Ease(.53,1.51,l-delay));
  let power=sat(h+.33*o.ascent()+.38*o.charge15());
  return (f+(s*.74+.29*cos(o.t*2.61))*(1.-grip))*(1.-power)+(49.24+.41*s)*power;
 }
 o.relax17=function(s){
   if(o.casts==3&&o.freeSky)return .45*Ease(48,54,o.age())+.54*Ease(58.25+.62*s,63.31+.46*s,o.age());
   if(!o.casts)return .39*(Ease(14.12,16.2,o.t)-Ease(16.8,18.15,o.t))+.43*(Ease(34.48,37.5,o.t)-Ease(41.,43.7,o.t));
   return .38*(1.-o.warning())*(1.-o.ready())*(1.-o.heat())*(Ease(4.,8.,o.age())-Ease(14.5,17.,o.age())+.91*(Ease(23,25.5,o.age())-Ease(27,29.,o.age())));
 }
 o.hintAlpha17=function(){
   let u=o.hint();
   if(u>=5&&u<=7)return Ease(-.037,.181,o.t-o.due());
   if(u>=14&&u<=20)return Ease(.073,.49,o.warning());
   if(u>=21&&u<=24)return Ease(0,.144,o.t-o.dodge)*(1.-Ease(1.27,1.63,o.t-o.dodge));
   if(u==25)return Ease(0,.151,o.t-o.hurt)*(1.-Ease(1.34,1.69,o.t-o.hurt));
   if(u==11)return Ease(56.41,56.93,o.age())*(1.-Ease(59.78,60.43,o.age()));
   return 1;
 }
 o.sleeve16=function(s){return .86*o.work16(s)+.56*o.breathe16(s);}
 o.move=function(dt,press,side,up){
  if(o.done)return;
  let prev=o.t,prv=o.interval(),hitAt=o.threat();
  let wish=o.need();
  o.t+=dt;o.steerY=up;o.steerX=side;
  if(o.t<8.14)return;
  let first=o.casts==0;
  let travel=o.interval();
  let held=first?1-Ease(68.2,70.3,o.t):Ease(1.8,3.3,o.launch())*(1-o.home());
  if(press&&held>.51&&(!first||o.charge>0)&&o.t+1.<o.due()&&o.t-o.boost>3.95){
   o.boost=o.t;o.dashAt=o.t;o.mana=mx(6,o.mana-7);
   if(first)o.charge=mx(0,o.charge-1);
  }
  if(first&&o.milk>0&&o.t>=47.29){o.milk=0;o.drink=o.t;o.mana=89;o.charge=mx(o.charge,2);}
  if(!first&&o.casts<3&&o.pill==3-o.casts&&o.age()>29.13){o.pill--;o.hp+=10;o.feed=o.t;}
  if(travel>=hitAt-3.75&&travel<hitAt+.04){
   if((wish==-1&&side<-.155)||(wish==1&&side>.155)||(wish==-2&&up<-.155)||(wish==2&&up>.155)||(wish==3&&abs(side)>.155))o.buffer=o.t;
   if(wish==3&&abs(side)>.16)o.escapeDir=side<0?-1:1;
  }
  if(prv<hitAt&&travel>=hitAt){
   let clear=o.t-o.buffer<3.86||o.t-o.boost<4.47;
   if(clear){o.dodge=o.t;o.dodges++;o.bonus=1;}else{o.hurt=o.t;o.misses++;o.bonus=0;}
   o.gate++;o.buffer=-80;o.echo=o.t;
   if(first){o.step=o.t;o.land++;}
  }
  o.airLoss=Follow(o.airLoss,o.blast(),7.4,dt);
  let surge=Ease(.01,.52,o.t-o.boost)-Ease(.01,.52,prev-o.boost);
  if(held>.14)o.route+=32*surge-11.2*dt*o.airLoss+7.5*dt*o.relief();
  if(!first)o.route=Follow(o.route,0,held>.15?.45:1.8,dt);
  if(first){
   if(prev<65.87&&o.t>=65.87)o.step=65.87;
   if(prev<68.48&&o.t>=68.48){o.step=68.48;o.land++;}
   let boostRoom=6.41*(Ease(.05,.54,o.t-o.boost)-Ease(.77,5.03,o.t-o.boost));
   let approach=23.4-.112*mx(0,o.t-8.14)-3.72*Ease(18.88,19.36,o.t)-3.35*Ease(32.17,32.67,o.t)-2.73*Ease(45.83,46.32,o.t)-2.16*Ease(58.62,59.12,o.t);
   o.gap=mx(3.17,approach+boostRoom+3.53*o.relief()-2.38*o.blast());
   let closeIn=.21*Ease(64.87,65.88,o.t)+.29*Ease(66.14,66.98,o.t)+.09*Ease(67.13,67.98,o.t)+.41*Ease(67.98,68.48,o.t);
   o.gap=o.gap*(1-closeIn)+1.078*closeIn+19*Ease(69.72,72.38,o.t);
   if(o.t>75)o.gap=16.8-7.91*Ease(79.46,87.41,o.t);
   if(o.t>64.3)o.mana=mx(4,o.mana-dt*3.1);
  }else{
   let a=o.age(),l=o.launch();
   if(o.casts==3&&a>33.3&&a<35.31&&abs(side)>.33)o.escapeDir=side<0?-1:1;
   let track=0;
   if(o.casts==2)track=(a<32?1:-1)*.38*o.warning()*(.62+.38*mx(0,(a<32?1:-1)*side));
   if(o.casts==3)track=o.escapeDir*Ease(35.21,43.23,a)*(1-Ease(46,55,a));
   o.drift=Follow(o.drift,track,5.37,dt);
   let u=Ease(0,3.14,l);
   o.x=(o.casts-1+u)*100;
   o.y=o.casts==3?o.escapeDir*24*Ease(35.27,46.18,a):0;
   o.radial=sqrt((o.x-o.enemy)*(o.x-o.enemy)+o.y*o.y);
   if(o.casts==2)o.reach=110+110*Ease(6.87,10.38,a);
   if(o.casts==3)o.reach=220+69*Ease(7.92,36.12,a);
   if(o.casts==3&&a>=43.79&&o.radial>o.reach)o.freeSky=true;
   if(l>3.1&&o.radial<=o.reach&&o.echo<o.seal)o.echo=o.t;
   let active=o.echo>=o.seal&&(o.casts<3||a<42.1)&&!o.freeSky;
   let nearWave=o.warning()+.65*o.blast();
   o.link=Follow(o.link,active?(.75+.25*sin(a*.94))*(1-.86*o.relief()):.44*nearWave,2.89,dt);
   if(o.casts==3&&a>42.63)o.link=0;
   let farGap=34+5.6*cos(a*.25)+2.1*sin(a*.41)+14*Ease(42,55,a);
   let farBon=9*o.relief()+13*(Ease(0,.54,o.t-o.boost)-Ease(1.17,6.42,o.t-o.boost));
   let farNow=farGap+farBon-6*o.blast();
   o.gap=o.priorGap*(1-u)+farNow*u;
   if(o.casts==3)o.gap+=104*Ease(34.7,43.78,a);
   if(o.casts==3&&a>=66.28&&o.freeSky)o.done=true;
  }
  if(o.casts<3){
   let wait=o.t-o.due();
   if(press&&wait>=-.44)o.hold=o.t;
   o.cue=wait>=0;
   if(o.cue&&o.hold>=o.due()-.448&&o.hp>=38){
    o.priorHeight=o.height();o.priorGap=o.gap;o.priorFlight=o.flight();o.casts++;o.hp-=38;o.seal=o.t;o.cue=false;o.hold=0;o.buffer=-80;o.link=0;o.route=0;o.echo=-80;o.boost=-80;o.step=-80;o.airLoss=0;
    if(o.casts==1)o.gap=8.89;
   }
  }
 }
return o;}
let z=rules(),state='boot',dist=0,ax=0,ay=0,sx=0,sy=0,yaw=0,pitch=0,back=0,shot=false,storeNight=null;
const master=group(scene),han=group(scene),twins=[group(master),group(master)],clips=[];
let graspN;
const frontLight=add(master,new T.PointLight(0xffebe0,2.2,3,2),.73,2.35,-.68);
const cold=add(master,new T.PointLight(0x86d8ff,1.1,2.5,2),-.45,1.75,.66);
const fire=add(han,new T.PointLight(0xff5319,0,1.6,2),0,-.04,-.45);
const ringsN=Array.from({length:3},(_,i)=>mesh(master,new T.RingGeometry(.987,1,96),flat(0x8acbff,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}),0,-.017,0));
const streamsN=Array.from({length:light12?65:170},(_,i)=>[range(-7,7),range(-5,5),range(-16,16),range(.6,1.2)]);
const trailsN=new T.InstancedMesh(new T.BoxGeometry(1,1,1),flat(0xc1eaff,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}),streamsN.length);han.add(trailsN);trailsN.frustumCulled=false;

const wings=[group(han),group(han)],drops=[0,0],sparkles=[glow(master,0xeefcff,0,0,0,.0054,1.0),glow(master,0xeefcff,0,0,0,.0054,1.0)];
const baked14=['face','cape','crown','palm','bracer'];
let wide14=0,guide14=true,last14=-1,shake15=1;
const tiny22=Object.fromEntries(['SilkMid22','SilkTip22','LocksMid22','LocksTip22','Tense22','Gaze22'].map(n=>[n,{value:V()}]));
const bridge22=[new Float64Array(18),new Float64Array(18)];let lastBreeze22=-1;
function materialN(layer,k){
 let photo=layer<5?images['art14_'+baked14[layer]]:glowMap;
 let m=new T.ShaderMaterial({defines:{ISZHONG:k===0||k===5||k===6?1:0},side:T.DoubleSide,uniforms:{
   ...tiny22,wind17:{value:V()},gold20:{value:0},photo:{value:photo},tint:{value:V(1,1,1)},move:{value:V()},surface:{value:layer},sun14:uni.sun,noiseMap:uni.noiseMap,day14:uni.day10,wet14:uni.wet10,emission:{value:0}},
 vertexShader:`
 uniform float surface;
 attribute vec2 Guide22;
 uniform vec3 SilkMid22,SilkTip22,LocksMid22,LocksTip22,Tense22,Gaze22;
 attribute float vis18;attribute vec4 shades;uniform vec3 wind17;
 varying vec2 tex;varying vec3 P,N,Q;varying vec4 v;varying float ambient18;
 void main(){tex=uv;v=shades;ambient18=vis18;Q=position;vec3 local17=position;

 #if ISZHONG
vec3 rel17=vec3(0.);
float side17=position.x*100.,ht17=position.y*100.,time17=wind17.x;
int section22=int(surface+.5);
if(section22==0||section22==7||section22==8||section22==9){
 // Per-vertex landmarks follow the skull, including the lid margins and lashes.
 float y22=Guide22.x,z22=Guide22.y,a22=abs(y22),side22=sign(y22);
 float action22=Tense22.x,squeeze22=Tense22.y,set22=Tense22.z;
 float blink22=Gaze22.z;
 float s22=z22+.046-.045*(a22-3.17);
 if(section22==8||section22==9){
  float iris22=section22==9?1.:0.;
  rel17.y+=Gaze22.x*(.19+.81*iris22);
  rel17.z+=Gaze22.y*(.28+.72*iris22)-.017*squeeze22;
  rel17.z-=s22*blink22*(.867+.028*iris22);
  rel17.x-=.268*blink22+.015*abs(Gaze22.x);
 }else if(z22>-16.&&z22<6.2&&a22<7.31){
  float m22=smoothstep(.26,.91,a22);
  float orb22=exp(-pow(abs((a22-3.21)/1.926),2.)-pow(abs(s22/1.01),2.));
  float lid22=(1.-smoothstep(1.18,1.942,abs(a22-3.216)))*(1.-smoothstep(.455,1.403,abs(s22)));
  float brow22=exp(-pow(abs((a22-1.893)/1.662),2.)-pow(abs((z22-1.143)/.822),2.));
  float outer22=exp(-pow(abs((a22-4.246)/1.021),2.)-pow(abs((z22-1.58)/.72),2.));
  float cheek22=exp(-pow(abs((a22-3.93)/1.83),2.)-pow(abs((z22+2.12)/1.66),2.));
  float jaw22=exp(-pow(abs((a22-4.18)/1.74),2.)-pow(abs((z22+6.979)/2.03),2.));
  float lip22=exp(-pow(abs((z22+7.17)/.914),2.)-pow(a22/2.846,4.));
  float nostril22=exp(-pow(abs((z22+4.81)/.541),2.)-pow(abs((a22-1.347)/.69),2.));
  // Coupled inner brows, upper and lower lids, cheek, alar, lip and jaw regions.
  rel17.y+=side22*m22*(-.108*brow22*action22+.089*set22*jaw22+.052*set22*nostril22+.043*squeeze22*cheek22);
  rel17.z+=action22*(-.137*brow22+.043*outer22)*(1.-side22*.107)+.101*cheek22*squeeze22;
  rel17.x+=action22*.064*brow22+.054*squeeze22*orb22+.075*set22*jaw22+.043*squeeze22*cheek22;
  rel17.z-=s22*(.234*squeeze22*orb22+.996*blink22*lid22);
  rel17.x+=.103*blink22*lid22;
  rel17.z+=(-.168*(z22+7.16)+.026*side22)*set22*lip22;
  rel17.x+=.056*set22*lip22;
 }
}else{
 float w22=clamp(Guide22.y,0.,1.);int code22=int(Guide22.x+.49);
 if(w22>.0001){
  float wave22=sin(time17*4.3+.197*ht17+.133*side17)+.29*cos(time17*7.11+.293*ht17-.21*side17);
  float tiny22=.14*sin(time17*6.46+.621*ht17+.514*side17);
  if(section22==6||section22==15){
   // Short front hair is swept out over the shoulder collision envelope.
   vec3 drive22=mix(LocksMid22,LocksTip22,smoothstep(.21,1.,w22));
   float sway22=(.42+.19*wind17.z)*wave22+tiny22;
   if(code22==5){
    rel17+=w22*(drive22+vec3(.17*wave22,sway22,.23*wave22+.063*tiny22));
   }else if(code22==6){
    float across22=sign(side17);
    rel17+=w22*vec3(.243-.078*drive22.x+.14*wave22,across22*(.397+.15*abs(drive22.y))+.21*drive22.y+.47*sway22,.39*drive22.z+.244*wave22);
   }else if(code22==7)rel17.y+=.057*wave22*w22;
  }else if((section22==1||section22==5||section22==10||section22==13)&&(code22<5||code22==8)){
   vec3 bend22=mix(SilkMid22,SilkTip22,smoothstep(.14,1.,w22));
   if(code22==1){
    rel17+=w22*(bend22+vec3(.627*wave22,.49*wave22+tiny22,.46*wave22));
   }else if(code22==2){
    rel17+=w22*vec3(.38*bend22.x-.34*wave22,.58*bend22.y+.514*wave22,.67*bend22.z+.386*wave22);
   }else if(code22==3||code22==4){
    float sleeve22=(code22==3?.54:.79)*w22;
    rel17+=sleeve22*vec3(.39*bend22.x+.39*wave22,.32*sign(side17)+.37*bend22.y+.271*wave22,.52*bend22.z+.326*wave22);
   }else if(code22==8)rel17+=w22*vec3(.16,.43*bend22.y,.09*bend22.z);
  }
 }
}
local17+=vec3(rel17.y,rel17.z,-rel17.x)*.01;
 #endif
 vec4 vp=modelViewMatrix*vec4(local17,1.);P=transpose(mat3(viewMatrix))*vp.xyz;N=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*vp;}`,
 fragmentShader:`
 varying vec2 tex;varying vec3 P,N,Q;varying vec4 v;varying float ambient18;
 uniform vec3 tint,move,sun14;
 uniform float surface,day14,wet14,emission,gold20;
 uniform sampler2D noiseMap,photo;
 float noiseC(vec2 q){return texture2D(noiseMap,q).r-.5;}
 float smoothLight(vec3 n,vec3 l,float d){return max((dot(n,l)+d)/(1.+d),0.);}
 float lobe(vec3 n,vec3 v0,vec3 light,float rough){
   vec3 H=normalize(v0+light);float q=clamp(dot(H,n),0.,1.);
   float a=max(.003,rough*rough*rough*rough);
   float m=1.+(a-1.)*q*q;return clamp(.31*a/(m*m),0.,8.0)*max(.0,dot(n,light));
 }
 void main(){
   int type=int(surface+.1);bool skin=type==0||type==3||type==14;
   bool strand=type==6||type==15;bool metal=type==5;bool feather=type==11||type==12;
   bool eye=type==9||type==8;
   vec3 eyeDir=normalize(-P);
   vec3 n=normalize(N+vec3(.00001));if(dot(n,eyeDir)<0.)n=-n;
   float flea=noiseC(tex*2.82), detail=noiseC(tex*10.3), thread=noiseC(vec2(tex.x*4.6,tex.y*.148));
   float rough=clamp(v.a+flea*.068+.016*detail, .17,.92);
   vec3 c=clamp(v.rgb,vec3(0.),vec3(1.));
   if(type==3){
    c=vec3(.944)+vec3(.092*(c.r-.62),.165*(c.r-.62)-.235*(c.g-.62),.181*(c.r-.62)-.28*(c.g-.62))*move.r;
   }
   c=pow(max(vec3(0.),c),vec3(2.2));
   if(type<5)c*=texture2D(photo,tex).rgb;
   if(type==1||type==4)c+=vec3(.0018,.0033,.005);
   c*=tint;
   if(type==1)c*=1.0+flea*.085+detail*.063;
   if(strand)c*=.75+thread*.36;
   if(type==7)c*=.52;
   if(type==8){float open21=smoothstep(.27,1.,abs(dot(n,eyeDir)));float lid21=1.-.51*smoothstep(.062,.387,n.y);c=mix(vec3(.035,.029,.031),vec3(.112,.132,.157),open21)*lid21;}
   if(type==1)c*=.731;
   if(type==3)c*=.757;
   if(type==0)c*=.76;
   if(skin)c*=1.+flea*.028+detail*.019;
   if(feather)c*=1.+thread*.26;
   if(type==11){
    float along=clamp(tex.x,0.,1.),across=clamp(tex.y,0.,1.);
    float barb=(along-.098*across-.036*across*across+.0063*sin(along*31.+across*4.21))*365.;
    float lobe0=1.-smoothstep(.91,2.7,fwidth(barb));
    float thread0=(.27*sin(barb)+.088*cos(1.76*barb+sin(barb*2.6))+.089*sin(barb*3.7))*lobe0;
    float comb=.058*sin(104.*along-6.*across+2.2*sin(across*7.+along))+thread0;
    float vein=exp(-33.*across);
    float gold=smoothstep(-.014,.046,c.r-c.b);
    vec3 dark=mix(vec3(.407,.51,.482),vec3(.81,.846,.639),gold);
    float shade=mix(.64,1.,smoothstep(.08,.79,along))*(.75+.21*abs(dot(n,eyeDir)));
    c*=dark*shade*(.819+comb+.102*across);
    vec3 accent=mix(vec3(.021,.097,.102),vec3(.164,.113,.042),gold);
    c+=accent*(vein*.48+.015+(.59-.41*gold)*.14*smoothstep(.82,.991,along));
   }
   if(type==4){
    float cavity=1.-smoothstep(0.,.078,dot(vec3(.27,.52,.21),c));
    c+=cavity*vec3(.017,.027,.041);
   }
   if(type==1){
     c+=vec3(.008,.012,.019)*(1.-smoothstep(.016,.13,dot(c,vec3(.28,.5,.22))));
     c*=mix(1.,.83,smoothstep(.14,.6,dot(c,vec3(.28,.5,.22))));
   }
   vec3 n0=normalize(n+vec3(flea,detail,thread)*(eye?.0:skin?.016:metal?.041:.028));
   vec3 L=normalize(vec3(-.72,.68,-.87)),L2=normalize(vec3(.79,.4,-.44)),L3=normalize(vec3(.63,.82,1.));
   vec3 sky=mix(vec3(.45,.55,.78),vec3(1.03,.84,.7),day14);
   vec3 lit=vec3(.13,.17,.25)+vec3(.96,.79,.66)*smoothLight(n,L,.24)+vec3(.17,.25,.38)*smoothLight(n,L2,.25)+.27*sky*smoothLight(n,sun14,.13);
   if(type<5)lit=lit*.52+vec3(.391,.451,.522);
   if(skin)lit+=vec3(.11,.045,.027)*smoothLight(n0,L,.66);
   float viewD=clamp(dot(n,eyeDir),0.,1.),F=pow(1.-viewD,3.);
   vec3 spec=vec3(1.0,.89,.74)*lobe(n0,eyeDir,L,rough)+vec3(.51,.77,1.)*lobe(n0,eyeDir,L2,rough+.13)+vec3(.36,.78,1.)*lobe(n0,eyeDir,L3,rough);
   float s=type==7?.003:skin?.014:eye?.017:type==1?.009:.018;
   vec3 edge=(.06+.69*max(0.,dot(n,L3)))*vec3(.24,.61,.98)*F;
   if(strand){float streak=pow(max(0.,1.-abs(n0.y-.45)),9.0);spec+=vec3(.31,.52,.71)*streak*(1.+thread*.75);}
   if(metal){
    vec3 R=reflect(-eyeDir,n0);
    vec3 H=mix(vec3(.13,.23,.32),vec3(.57,.74,.92),R.y*.5+.5);
    H+=vec3(2.2,2.1,1.95)*smoothstep(.92,1.,dot(R,normalize(vec3(-.46,.55,-.43))));
    H+=vec3(.64,1.34,2.)*smoothstep(.88,1.,dot(R,normalize(vec3(.53,.42,.83))));
    lit=lit*.37+H*.613;
   }
   vec3 outC=c*(lit+emission)+spec*(metal?.17*c+vec3(.021):vec3(s))+edge*(eye?.05:skin?.17:metal?.45:.244);
   vec3 r16=reflect(-eyeDir,n0);
   float halfKey16=pow(max(0.,dot(r16,normalize(vec3(-.661,.893,.62)))),18.)+.59*pow(max(0.,dot(r16,normalize(vec3(.64,.74,.5)))),19.);
   float bottom16=smoothstep(-.14,.81,r16.y);
   if(type==11){
    float gold=smoothstep(-.014,.032,c.r-c.b);
    float curve=sin(tex.x*211.2-tex.y*28.7)+.37*sin(tex.x*339.-tex.y*45.9);
    float brushed=1.+.23*curve*(1.-smoothstep(1.,3.,fwidth(tex.x)*195.));
    vec3 foil=mix(vec3(.233,.75,.97),vec3(1.,.771,.502),gold);
    outC+=foil*brushed*((.007+.016*bottom16+.179*halfKey16)*(.79+.21*clamp(tex.y,0.,1.))+F*.041)*(.62+.33*smoothstep(.036,.61,tex.x));
   }else if(type==4||type==5){
    vec3 sheen=mix(vec3(.431,.741,.982),vec3(1.,.836,.562),type==5?smoothstep(-.06,.11,c.r-c.b):.31);
    outC+=sheen*(.004+.016*bottom16+.167*halfKey16+.033*F)*(type==4?.69:.79);
   }else if(type==3){
    outC+=vec3(.09,.036,.021)*(.129+.07*bottom16+.19*F);
   }
   if(type==9){
    vec2 delta=(tex-vec2(.37,.36)-eyeDir.xy*vec2(.046,.029))*vec2(1.,1.12);
    outC+=vec3(.77,.89,1.)*(1.-smoothstep(.017,.082,length(delta)));
   }
   if(type==3||type==4)outC+=vec3(.54,.024,.01)*move.y*max(.05,dot(n,normalize(vec3(.5,.82,-.3))))+vec3(.02,.19,.39)*move.z*F;
   float mist=smoothstep(2.,78.,length(P))*.55;
   if(ISZHONG==1){
     vec3 rim14=vec3(1.12,.539,.129)*F*(.26+.51*max(.0,dot(n,normalize(vec3(.76,.25,.45)))));
     float face=type==0?.172:type==7?.045:type==9?.09:strand?.247:.396;
     outC+=rim14*face+vec3(.096,.048,.011)*smoothstep(5.,24.,length(P));
     outC+=(metal?.145:strand?.19:.303)*c*mix(vec3(1.,.82,.69),vec3(1.,.97,.88),day14);
   }else{
     outC+=c*vec3(.12,.136,.164)*(1.-day14);
     outC+=F*vec3(.105,.135,.144)*(.33+move.z*.3);
     if(feather)outC+=c*vec3(.086,.139,.137)*(.31+.23*thread);
   }
   if(type==9){
    vec2 st=vec2(tex.x,1.-tex.y);float power21=clamp((emission-.67)/2.7,0.,1.);
// The material coordinates cover the visible iris. Track the upper eyelid,
// a travelling corneal reflection and a darker limbus independently.
 vec2 iris21=(st-vec2(.5,.5))*2.11;
 float radius21=length(iris21);
 float theta21=atan(iris21.y,iris21.x+.0001);
 float fibre21=sin(32.*theta21+radius21*2.102)+.68*sin(61.*theta21-6.1*radius21)+.48*cos(94.*theta21+1.5*radius21);
 float radial21=.13*fibre21*(1.-smoothstep(.31,1.7,fwidth(radius21)*5.));
 float lid21=.19+.81*smoothstep(-.473,.69,iris21.y+.11*abs(iris21.x));
 float limbus21=1.-smoothstep(.709,.961,radius21);
 float pupil21=.463-.103*power21;
 float disc21=smoothstep(pupil21-.063,pupil21+.042,radius21)*limbus21;
 float ring21=exp(-27.*abs(radius21-pupil21-.082-.013*fibre21));
 float outer21=exp(-16.*abs(radius21-.77));
 float strata21=disc21*(.664+radial21+.403*ring21+.091*outer21);
 vec3 pigment21=vec3(.0023,.0018,.0019)+vec3(.112,.058,.026)*strata21*lid21;
 vec2 eyeOffset21=vec2(.048*eyeDir.x,-.042*eyeDir.y);
// A small, off-axis reflected source remains readable in normal eyes and
// behind the golden emission. A second softer reflection picks up the river.
 vec2 glass21=st-eyeOffset21;
 vec2 window21=(glass21-vec2(.428,.421))*vec2(.872,1.52);
 vec2 water21=(glass21-vec2(.625,.696))*vec2(1.,1.4);
 float cornea21=exp(-228.*dot(window21,window21))+.069*exp(-176.*dot(water21,water21));
 float bow21=exp(-17.*abs(radius21-.866))*max(0.,iris21.y)*.055;
 float sky21=.022*exp(-28.*abs(iris21.y+.238))*(1.-smoothstep(.24,.89,abs(iris21.x)));
 vec3 streak21=vec3(.74,.887,1.03)*(1.42*cornea21+bow21+sky21);
 float focus21=smoothstep(.046,.95,power21);
 float spirit21=disc21*(.147+1.09*strata21+.711*ring21+.465*outer21)*(.5+.63*lid21);
 vec3 blaze21=vec3(1.11,.492,.042)*focus21*spirit21;
 vec3 glassLight21=pigment21+streak21+blaze21;
    outC=glassLight21;
   }
   if(ISZHONG==1 && (type==0||type==1||type==2||type==5||strand)){
    float hot20=pow(clamp(dot(n0,normalize(vec3(-.934,.317,.165))),0.,1.),3.36);
    float cool20=pow(clamp(dot(n0,normalize(vec3(.88,.444,.08))),0.,1.),3.6);
    float f20=(type==0?.026:strand?.157:type==5?.19:.107)*(.26+.74*smoothstep(.07,.95,1.-viewD));
    outC+=vec3(1.,.636,.288)*f20*hot20*(.21+gold20);
    outC+=vec3(.48,.796,1.)*f20*cool20*.783;
   }
   float cover18=(1.-ambient18)*(type==0?.52:type==3?.61:type==5?.649:type==1?.833:type==4?.76:type==11?.684:type==12?.595:.71);
   outC*=vec3(1.)-cover18*(skin?vec3(.801,.993,1.1):vec3(1.));
   if(type==5||type==4){
    float gold18=smoothstep(.009,.12,c.r-c.b);
    vec3 chroma18=mix(vec3(.432,.685,.913),vec3(1.,.696,.353),gold18);
    float strip18=pow(max(.0,dot(r16,normalize(vec3(.921,.387,-.135)))),20.)+pow(max(.0,dot(r16,normalize(vec3(-.831,.526,.18)))),17.);
    float falloff18=pow(clamp(.54+.46*r16.z,0.,1.),4.)*smoothstep(.04,.24,abs(r16.y-.154))*smoothstep(-.88,.19,r16.y);
    outC*=mix(vec3(.94,.97,1.),vec3(1.,.941,.851),gold18);
    outC+=chroma18*(.085*strip18+.064*falloff18)*(.26+.74*ambient18);
   }
   outC=clamp(outC,vec3(0.),vec3(7.777));
   gl_FragColor=vec4(mix(outC,vec3(.017,.047,.094),mist),1.);
 }`});
 return m
}
async function bodies(){
 let file=await loadHero23();
 let off=0;function get(Type,n){let a=new Type(file,off,n);off+=a.byteLength;return a}
 let [version,count]=get(Int32Array,2);if(version!==1401&&version!==1801)throw Error('请完整刷新本地资料');
 for(let i=0;i<count;i++){
  let [k,layer,n,l,f]=get(Int32Array,5),frames=get(Int32Array,f),ids=get(Uint32Array,l),rgba=get(Uint8Array,4*n),tex=get(Uint16Array,2*n),keys=get(Int16Array,3*n*f);
  off=(off+3)&~3;
  let ao18=version===1801?get(Uint8Array,n*f):new Uint8Array(n*f);
  off=(off+3)&~3;
  if(version!==1801)ao18.fill(32,0,n);
  for(let j=n;j<ao18.length;j++)ao18[j]+=ao18[j-n];
  for(let q=n*3;q<keys.length;q++)keys[q]+=keys[q-3*n];
  let p=new Float32Array(3*n),g=new T.BufferGeometry(),seams=[];
  if(layer<5||layer===14){
   let map=new Map();
   for(let j=0;j<n*3;j+=3){
    let h=keys[j]*4294967296+keys[j+1]*65536+keys[j+2];
    if(map.has(h)){let a=map.get(h);if(keys[a+3*n]===keys[j+3*n])seams.push(a,j)}
    else map.set(h,j)
   }
  }
  const vis18=new T.BufferAttribute(new Uint8Array(n),1,true).setUsage(T.DynamicDrawUsage);
  g.setAttribute('vis18',vis18);
  // TextureLoader uses bottom-left UVs.
  for(let j=1;j<tex.length;j+=2)tex[j]=65535-tex[j];
  g.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage));g.setAttribute('shades',new T.BufferAttribute(rgba,4,true));g.setAttribute('uv',new T.BufferAttribute(tex,2,true));g.setIndex(new T.BufferAttribute(ids,1));
  let boss=k===0||k>=5,matN=materialN(layer,k),o=mesh(boss?master:k<3?han:wings[k-3],g,matN);o.frustumCulled=false;
  if(k===1&&layer===3){graspN=mesh(cam,g,albedo(0xc7d7ff,{metalness:.53,roughness:.32,emissive:0x537194}));graspN.rotation.x=-123*PI/180;graspN.scale.setScalar(1.8);graspN.frustumCulled=false}
  let clones=[];
  if(boss)for(let par of twins){let other=mesh(par,g,matN);other.frustumCulled=false;clones.push(other)}
  clips.push({o,k,n,g,keys,frames,p,ao18,vis18,boss,last:-99,when:-99,layer,seams,clones})
 }
 // Companion rig weights share the same vertex index as the visible mesh.
 let [ver22,tabs22]=get(Int32Array,2);
 if(ver22!==2201||tabs22!==count)throw Error('角色资源与动作数据不匹配');
 for(const c of clips){
  const [key22,kind22,n22]=get(Int32Array,3);
  if(key22!==c.k||kind22!==c.layer||n22&&n22!==c.n)throw Error('角色分层读取失败');
  const attr22=new T.BufferAttribute(n22?get(Float32Array,n22*2):new Float32Array(c.n*2),2);
  c.g.setAttribute('Guide22',attr22);
  if(c.boss){
   c.echo22=c.clones.map(o=>{
    const geo22=new T.BufferGeometry(),p22=new Float32Array(c.p.length);
    for(const [key,attr]of Object.entries(c.g.attributes))geo22.setAttribute(key,attr);
    geo22.setIndex(c.g.index);
    geo22.setAttribute('position',new T.BufferAttribute(p22,3).setUsage(T.DynamicDrawUsage));
    o.geometry=geo22;
    return {p:p22,g:geo22,last:-100};
   });
  }
 }
 while(off<file.byteLength){
  let [id,kind,n,l]=get(Int32Array,4),d=get(Float32Array,n*8),order=get(Uint32Array,l);
  if(!(n>0&&n<500000&&kind>=0&&kind<=3))throw Error('崖体资料损坏');
  addFault22(id,kind,n,d,order)
 }
}
function animateEcho22(c){
 if(!c.echo22||!z.casts||!master.visible)return;
 const {n,keys,frames,layer,k}=c;
 for(let who=0;who<2;who++){
  if(!twins[who].visible)continue;
  let e=c.echo22[who],F=z.scriptFrame22(k,who+1)*10;
  if(Math.abs(e.last-F)<(light12?.87:.28))continue;
  let i=1;
  while(i+1<frames.length&&frames[i]<F)i++;
  let f=sat((F-frames[i-1])/(frames[i]-frames[i-1]));
  let a=(1-f)/12288,b=f/12288,M=n*3,p=e.p;
  for(let j=0,h=M*(i-1);j<M;j+=3,h+=3){
   p[j]=-keys[h]*a-keys[h+M]*b;
   p[j+1]=keys[h+2]*a+keys[h+2+M]*b;
   p[j+2]=keys[h+1]*a+keys[h+1+M]*b;
  }
  e.last=F;e.g.attributes.position.needsUpdate=true;
  // These distant bodies share smooth high-resolution normals. The silhouette,
  // fan, heels and every cloth vertex remain independently animated.
  e.g.setAttribute('normal',c.g.attributes.normal)
 }
}
function breeze22(){
 let t=z.t,heel=z.ringAge22(0),act=z.wave(),age=t-lastBreeze22;
 if(age<=.00001&&age>=0)return;
 if(age<0||age>.2){for(let a of bridge22) a.fill(0);age=.66}
 lastBreeze22=t;
 let steps=Math.max(1,Math.ceil(age*144)),dt=age/steps;
 for(let j=0;j<steps;j++){
  let phase=t-age+(j+1)*dt,h=heel+phase-t;
  let heelKick=h<0?0:sin(13.6*h)*exp(-6.88*h)*smooth(0,.061,h);
  let sway=sin(PI*(z.stride22(0)+(phase-t)/1.45)+.62);
  let air=sin(2.37*phase+.47*sin(phase*1.21))+.36*sin(5.11*phase-1.33)+.17*sin(phase*8.7);
  let gust=.94+.19*cos(1.88*phase)+.11*sin(5.49*phase+2.71)+.73*max(act,z.warning()*.55);
  const pressure=[[-3.91*gust-1.82*heelKick,2.1*air-.83*sway,1.38*gust+3.17*heelKick],[-3.37*gust-1.26*heelKick,3.13*air+1.07*sway,1.43*gust+3.52*heelKick-.45*sway]];
  for(let i=0;i<2;i++)for(let axis=0;axis<3;axis++){
   let lead=0,vLead=0,state=bridge22[i],K=i?131:169,drag=i?13.1:17.6;
   for(let z0=0;z0<3;z0++){
    let offset=z0*3+axis,w=1/(1+.148*z0),x=state[offset],v=state[offset+9];
    v+=dt*w*((pressure[i][axis]*(.187+.083*z0)-x+lead)*K-(v-vLead*.33)*drag);
    state[offset]=lead+max(-2.81,min(2.81,x+dt*v-lead));
    state[offset+9]=v;lead=state[offset];vLead=v
   }
  }
 }
 for(let i=0;i<2;i++){
  let b=bridge22[i],n=i?'Locks':'Silk';
  tiny22[n+'Mid22'].value.set(b[0],b[1],b[2]);tiny22[n+'Tip22'].value.set(b[6],b[7],b[8])
 }
 let threat=max(z.gold(),z.warning()),lead=z.casts?.31:smooth(64.09,65.82,t)*(1-smooth(69.44,70.45,t));
 let snap=z.casts?0:smooth(65.967,66.228,t)*(1-smooth(66.26,66.813,t)),stomp=1-smooth(.024,.51,heel);
 let phase=(t+1.49)%5.73,blink=(smooth(0,.067,phase)-smooth(.086,.225,phase))*(1-.98*threat)*(1-lead);
 if(!z.casts&&t>62.1&&t<70)blink=.64*(smooth(65.965,66.041,t)-smooth(66.064,66.192,t));
 tiny22.Tense22.value.set(sat(.19+.36*lead+.356*threat+.243*snap+.046*cos(t*3.41)),sat(.09+.21*lead+.42*threat+.21*snap+.088*stomp),sat(.159+.49*snap+.16*lead+.32*threat+.156*stomp+.05*sin(3.4*t)));
 let focus=.041*sin(1.49*t)+.017*sin(4.807*t)+(smooth(64.78,64.916,t)-smooth(65.38,65.457,t))*.083-(smooth(66.089,66.171,t)-smooth(66.691,66.781,t))*.092;
 tiny22.Gaze22.value.set(focus,.012*cos(3.07*t)+.019*lead-.044*snap+.042*threat,blink)
}
function poseN(c,F){
 const {n,p,keys,frames,g,boss,seams,layer,k}=c;
 let cloth=k===0&&(layer===1||layer===6||layer===15),t=z.t;
 if(c.last>-50&&abs(t-c.when)<.039&&!z.dead)return;
 if(abs(c.last-F)<(boss?.038:.36)&&!cloth)return;
 c.last=F;c.when=t;let b=1;F*=10;
 while(b+1<frames.length&&frames[b]<F)b++;
 let u=sat((F-frames[b-1])/(frames[b]-frames[b-1])),scale=k===3||k===4?8192:12288,a=(1-u)/scale,h=u/scale,len=3*n,s=boss?-1:1;
 let blast=smooth(.022,.14,t-z.step)-smooth(.14,.73,t-z.step);
 for(let i=0,j=(b-1)*len;i<len;i+=3,j+=3){
  let x=s*(keys[j]*a+keys[j+len]*h),y=keys[j+2]*a+keys[j+2+len]*h,d=-s*(keys[j+1]*a+keys[j+1+len]*h);
  p[i]=x;p[i+1]=y;p[i+2]=d
 }
 const av18=c.ao18,vr18=c.vis18.array;
 for(let j=0,q=(b-1)*n;j<n;j++,q++)vr18[j]=Math.min(255,Math.round(7.96875*(av18[q]+(av18[q+n]-av18[q])*u)));
 c.vis18.needsUpdate=true;
 g.attributes.position.needsUpdate=true;g.computeVertexNormals();
 let nm=g.attributes.normal.array;
 for(let j=0;j<seams.length;j+=2){
  let i=seams[j],q=seams[j+1];for(let k=0;k<3;k++)nm[i+k]+=nm[q+k]
 }
 for(let j=0;j<seams.length;j+=2){let i=seams[j],q=seams[j+1];for(let k=0;k<3;k++)nm[q+k]=nm[i+k]}
}

const clipCam14=new T.Matrix4();
function freeLook14(dt,gaze){
 const lift=smooth(.34,.64,gaze),rear=smooth(.689,.878,gaze);
 const VF=Math.tan(cam.fov*PI/360), HF=VF*cam.aspect;
 const axis=V(0,1,0).applyQuaternion(cam.quaternion).applyQuaternion(han.quaternion.clone().invert());
 for(let side=0;side<2;side++){
  const root=wings[side];root.updateWorldMatrix(true,false);
  let a=clipCam14.multiplyMatrices(cam.matrixWorldInverse,root.matrixWorld).elements,drop=0;
  for(let c of clips)if(c.k===3+side){
   let p=c.p;
   for(let i=0;i<p.length;i+=3){
    let x=p[i],y=p[i+1],d=p[i+2],depth=-(a[2]*x+a[6]*y+a[10]*d+a[14]);
    if(depth<.01)continue;
    let u=abs(a[0]*x+a[4]*y+a[8]*d+a[12])/(depth*HF);if(u>1.21)continue;
    let lim=(-.782+.522*lift*(1-rear)+1.48*smooth(.284+.172*rear,.775,u))*VF;
    drop=max(drop,(a[1]*x+a[5]*y+a[9]*d+a[13]-lim*depth))
   }
  }
  drops[side]=max(drop>0?(drop+.0175)*(1-smooth(.075,.92,peek16)):0,drops[side]*exp(-dt*13));root.position.addScaledVector(axis,-drops[side]*(1-smooth(.67,1,peek16)));
 }
}
function placeN(){
 const t=z.t,anim=z.adjust(smooth(0,1,back)),r=smooth(.25,.92,anim),heat=z.heat(),dash=z.charge15(),wave=z.wave(),sign=z.ready(),a=z.age(),home=z.home(),aim=z.heading();
 const title=state==='boot'||state==='menu',intro=z.intro()>0;let dt=t-last14;
 if(dt>.3||dt<0||last14<0){drops.fill(0);for(let c of clips)c.when=-60}
 last14=t;elapsed=t;dist=z.positionD();let strength=z.steady(),Y=z.positionH()+sy*strength,X=z.positionS()+sx*strength;
 let rad=PI/180,hAngle=rad*aim;
 cam.position.set(X,Y,-dist);han.position.copy(cam.position);
 han.rotation.set(0,-hAngle,ax*.042,'YXZ');han.visible=!title&&z.showHero()>0&&!(t>70.71&&t<78.64);
 const extra=(1-r)*(1-z.force());
 if(anim<.001)turnSign17=yaw>.0087||lean16<-.001?-1:1;
 let side16=smooth(0,1,abs(lean16)),free17=min(1-anim,z.controls17());
 let turn=-anim*PI*turnSign17+free17*(yaw*(1-side16)-(lean16<0?-1:1)*123.2*rad*side16);if(title)turn=-PI;
 side16*=free17;
 peek16=title||intro?0:side16*smooth(69,120,abs(turn/rad))*(1-smooth(128,149,abs(turn/rad)));
 view=intro?-rad*z.openingYaw():turn-hAngle;
 const gaze=min(1,abs(turn)/PI),rear=max(r,smooth(.7,.98,gaze)),near=rear*z.nearFoe(),shock=z.cameraShock();
 tilt=intro?rad*z.openingPitch():z.angle(r)*rad+pitch*extra;
 if(intro&&t<.64)han.rotation.y=view;
 let roll=intro?z.thump()*.016*sin(t*63):rad*(ax*2*strength-z.bank()*shake15)+shock*.011*sin(t*33);
 tilt=mix(tilt,(3.81+1.34*sin(t*3.63))*rad,peek16);roll*=1-.94*peek16;
 cam.rotation.set(tilt+shock*.011*sin(t*42)*shake15,view,roll,'YXZ');
 composite.uniforms.focus17.value=tier===0?(title||intro&&t>=.64&&t<1.067?1:max(near*(1.-smooth(69.14,70.,t)),peek16*.81)):0;
 let fov=title?69:intro?z.openingLens():mix(z.lens(rear),82.6,peek16)+wide14*7;
 cam.fov=360/PI*Math.atan(Math.tan(fov*PI/360)/min(1.95,max(1.45,cam.aspect)));
 cam.updateProjectionMatrix();cam.updateMatrixWorld();
 if(intro&&t<.64)han.position.add(V(0,-.4+t*.03,-6.17+.70*t).applyQuaternion(cam.quaternion));
 master.visible=title||(z.bodies()&&(!intro||t<1.067));let lateral=title?-.414:(.016+.051*sin(t*.49)*(1-near));
 let g=title?1.18:z.gap;
 if(intro){
    let cut=t>=.64&&t<1.067;
    master.position.set(8327+(cut?23:0),344+(cut?9:0),-16935-(cut?31:0));master.rotation.y=(18.31+4.93*z.bough())*PI/180;
 }else{
    master.position.set(X-g*sin(hAngle)+lateral*cos(hAngle),Y-1.654+.013*sin(t*1.66)+(z.casts&&z.launch()>0?.47*sin(t*.72):0),-dist+g*cos(hAngle)+lateral*sin(hAngle));master.rotation.y=-hAngle+sin(t*1.41)*.011;
 }
 master.scale.setScalar(!intro&&z.casts>0?1+.43*smooth(.12,3.37,z.launch()):1);
 twins.forEach((b,i)=>{
  b.visible=!title&&z.casts>0&&(z.casts!==1||a>(i?.478:.382));
  let air=z.casts===1?smooth(.43,2.81,a):1,arc=(i?-1:1)*.341*sin(t*1.758+i*2.39)*air,drift=(i?-1:1)*.36*cos(.97*t+i*1.86)*air;
  let separate=z.casts===1?smooth(.356,.984+i*.123,a):1,lean=(i?-1:1)*7.9*(1-smooth(1.86,4.4,a))*(z.casts===1?1:0);
  b.position.set((i?1:-1)*(z.twinSide()*separate+arc)/master.scale.x,.19*sin(i*3.9+t*1.12)+.0795*z.twinSide()+sin(t*1.42-i)*.149*air+(z.casts===1?.91*smooth(.63,1.58,a)*(1-smooth(2.51,3.13,a)):0),(z.twinRear()+drift)/master.scale.x);
  b.rotation.set(rad*(3.1+.68*sin(t+i)),(i?.19:-.19)*(1-z.markSide()*.65)-drift*.0873,rad*(lean+arc*3),'YXZ')
 });breeze22();
 for(let [i,o] of ringsN.entries()){let v=t-z.step-.094*i;o.visible=!title&&v>0&&v<1.1;o.rotation.x=PI*.5;o.scale.setScalar(.23+9.5*v);o.material.opacity=.38*(1-smooth(0,.93,v))}
 let fold=smooth(.21,.485,gaze)*(1-smooth(.58,.91,gaze)),flap=max(wave,dash,heat*.91),glance=smooth(.4,.93,gaze);
 let grip=sat(max(sign,.107+.059*sin(3.7*t)+.71*wave+.59*dash+.77*z.blast()+.2*z.warning())),lift=z.lift();
 for(let i=0;i<2;i++){
   let s=i?-1:1,w=wings[i],spread=smooth(.34,.64,gaze),rear15=smooth(.689,.878,gaze);
   w.scale.setScalar(intro&&t<.64?.71:1);
   if(intro&&t<.64){
    w.position.set(s*.033,.017,.032);w.rotation.set(rad*(-2+7.5*sin(t*8)),s*.34,-s*.066,'YXZ');
    continue;
   }
   w.position.set(s*(.19+.0282*glance+.06*fold+.0814*spread),-.221-.094*fold+.056*flap-.12*home+.009*spread-.0583*glance,.045-.02*fold);
   w.rotation.set(rad*(6+23*fold-4*flap-26*spread+15*rear15),s*(-11+4*fold-1.74*flap+10*spread-8*rear15)*rad,-s*(18+2.9*sin(t*2)+30*fold-5*flap-6*spread)*rad,'YXZ');
   if(peek16>0){
     w.position.lerp(V(lean16<0?.098:-.098,-.056,-.115),peek16);
     w.rotation.set(w.rotation.x*(1-peek16),w.rotation.y*(1-peek16),w.rotation.z*(1-peek16),'YXZ')
   }
 }
 const pin22=clips.find(c=>c.k===5&&c.layer===13),axis22=[V(.029,1.074,-.218),V(.029,1.074,-.218),V(.029,1.074,-.218)];
 if(pin22&&master.visible&&(intro||gaze>.29||z.judge()>.01)){
   poseN(pin22,z.rigFrame(5));animateEcho22(pin22);
   for(let j=0;j<3;j++){
    if(j&&!twins[j-1].visible)continue;
    let p=j?pin22.echo22[j-1].p:pin22.p;
    let start=Math.max(0,p.length-450),ctr=axis22[j].set(0,0,0);
    for(let i=start;i<p.length;i+=3){ctr.x+=p[i];ctr.y+=p[i+1];ctr.z+=p[i+2]}
    ctr.multiplyScalar(3/(p.length-start));
   }
 }
 const gold=z.gold(),airwave=smooth(.022,.14,t-z.step)-smooth(.14,.73,t-z.step);
 for(let c of clips){
  const {o,k,boss,layer,clones,p}=c,s=(k===1||k===3)?1:-1,m=o.material.uniforms;
  if(boss){
   m.gold20.value=gold;
   if(!master.visible||(!intro&&gaze<.31&&c.last>-50&&z.judge()<.01))continue;poseN(c,z.rigFrame(k));animateEcho22(c);
   if(k===0&&(layer===1||layer===6||layer===15))m.wind17.value.set(t,layer===1?1+.83*wave:0,layer===6||layer===15?.83+.31*wave:0);
   if(k===6){
    o.position.set(.00003*sin(t*11)*wave,-.00029+.00023*smooth(67.81,68.24,t),-.00002);
    m.tint.value.set(.45+3.25*gold,.43+1.68*gold,.41+.11*gold);m.emission.value=.67+2.7*gold;
    let half=Math.ceil(p.length/6)*3;
    sparkles.forEach((e,q)=>{
     let x=0,y=0,d=0,end=q?p.length:half,avg=3/(end-half*q);
     for(let i=half*q;i<end;i+=3){x+=p[i];y+=p[i+1];d+=p[i+2]}
     e.position.set(x*avg+.00167,y*avg+.00172,d*avg-.00118).add(o.position);
     e.scale.setScalar(.0054+.021*gold);e.material.color.setRGB(1+1.9*gold,.86+.34*gold,.8-.49*gold)
    });
   }
   if(k===5){
    let rock=1.62*sin(t*2.33)*(1-smooth(65.36,66.04,t))-2.77*(smooth(66.01,66.258,t)-smooth(66.288,66.507,t))+1.05*(smooth(66.34,66.55,t)-smooth(66.585,66.873,t))+z.bough()*18;
    o.rotation.x=rad*rock;
    o.position.copy(axis22[0]).sub(axis22[0].clone().applyEuler(o.rotation))
   }
   if(k>=5)clones.forEach((twin,i)=>{twin.rotation.copy(o.rotation);if(k===5)twin.position.copy(axis22[i+1]).sub(axis22[i+1].clone().applyEuler(o.rotation));else twin.position.copy(o.position)})
  }else if(k<=2){
   grip=z.curl16(s);poseN(c,z.hold16(s));
   let ex16=z.work16(s),hand16=z.sleeve16(s),front16=intro?0:1-smooth(.17,.53,gaze);
   let press=sign+1.12*heat+.11*z.warning();
   o.rotation.set(rad*(17.3+8.34*press+2.67*ex16+(.81*(tilt/rad+5.7))*(1-smooth(.18,.54,gaze))*(intro?0:1)+(airwave+flap*.13)*4*sin(t*45)+1.42*sin(t*3.7+s*.39)+(s>0?lift*14:0)),rad*(s*(4.9*press+.51*hand16)-2.43*ax-s*lift*5.97),-rad*(s*(3.1+press*5+3.71*ex16)+3.74*ax),'YXZ');
   o.position.set(s*front16*(.0165+.0129*hand16)-s*heat*.016,-.021-(.134+.0162*s)*z.relax17(s)*front16+.0127*hand16+.011*cos(t*4+s)-.035*home-(.355+.176*smooth(.17,.72,-tilt))*smooth(.217,.602,gaze)-.16*z.ascent()+.04*z.cloud()-.049*smooth(.1,.5,-tilt),-.02+front16*(.0811+.0221*press-.016*hand16));
   m.move.value.set(max(grip,heat),.69*heat+.18*sign,dash+.25*z.warning());if(layer===3)m.tint.value.set(1.12-.5*(1-z.hp*.01),.99-.44*sign,.99-.43*sign)
  }else{
   if(c.last< -50||gaze>.11||intro)poseN(c,intro&&t<.64?89+35*t:mix(90+15*smooth(.3,.84,gaze)+32*flap+5*sin(2.7*t+s*.24),129.7+5.47*sin(t*3.21),peek16));
   m.emission.value=(layer===5?.279:layer===13?.66:.388)+(layer===5?.49:1.19)*(1.52*dash+.42*wave+.46*z.release())
  }
 }
 if(!intro)freeLook14(min(.15,max(0,dt)),gaze);
 graspN.visible=z.dead>0;let close=smooth(0,.87,z.dead);graspN.position.set(-.32,1.11-.77*close-.12*smooth(.55,.8,z.dead),-1.70+.50*close);
 fire.color.setHex(sign+heat>.1?0xff2415:0x80d8ff);fire.intensity=.038+.24*sign+.31*heat+.15*dash;
 let fx=heat+dash+wave*.35;
 trailsN.visible=!title&&!intro&&!z.freeSky&&strength>.08;
 trailsN.material.color.setHex(heat>.01?0xff4321:0x8eeefe);trailsN.material.opacity=.034+fx*.16;
 streamsN.forEach(([x,y,d,m],i)=>{
  dummy.position.set(x,y,(d+16+t*(9+m*7))%32-16);dummy.scale.set(.004,.004+fx*.008,.29+fx*2);dummy.rotation.set(0,0,0);dummy.updateMatrix();trailsN.setMatrixAt(i,dummy.matrix)
 });trailsN.instanceMatrix.needsUpdate=true;
 impact=wave*.32+z.pulse()*.37+z.flash()*.81;surge=heat*.75+dash*.43+z.ascent()*.67;wind=.4+fx;
 front9.value.copy(master.position);wave9.value=.64*wave+z.flash()*.66;current9.value=115*(t-z.step);
 environment();
 for(let lantern of lanterns10)lantern.visible=!z.freeSky;
 ambient.intensity+=.26;ambient.groundColor.setRGB(.32,.39,.52);
 updateDragon15(intro,title);updateSky15(title);
 effect14(title||intro,grip,heat,dash,sign,wave,gold);
 overlay14(t,sign,heat)
}

const back16=group(han),plinth15=group(scene),crag15=group(scene),blocks15=[];
const cragSkin=mat(`varying vec3 N,P;varying vec2 v;attribute vec3 rock15;varying vec3 C;
void main(){vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;C=rock15;v=uv;N=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
`varying vec3 N,P,C;varying vec2 v;uniform sampler2D stone15,moss15;
void main(){
 vec3 n=normalize(N),q=cameraPosition-P,d=normalize(q);if(dot(d,n)<0.)n=-n;
 float edge=pow(1.-clamp(dot(d,n),0.,1.),3.),m=fb(v*81.);
 vec3 basalt=texture2D(stone15,v).rgb*(.63+fb(v*74.91));
 vec3 foliage=texture2D(moss15,v*.74).rgb*vec3(.44,1.19,.68);
 vec3 surf=mix(basalt,foliage,smoothstep(.57,1.23,n.y+m*.42))*C;
 vec3 l=day10>.19?sun:luna10;
 float diff=max(0.,dot(n,l)),g=pow(max(0.,dot(reflect(-d,n),l)),11.);
 vec3 a=mix(vec3(.11,.277,.464),vec3(1.31,.962,.644),day10);
 vec3 col=(surf*(.29+diff)+.083*g+.028*edge)*a+surf*storm10*4.8;
 if(P.z< -16000.){
  float u=clock-1.07,f=abs(fb(P.xz*.17+P.y*.14)-.51);
  float cracks=exp(-39.*f)*max(.0,1.-abs(P.y-86.+sin(P.x*.45)*2.6)*.053);
  float burst=smoothstep(.0,.17,u)*(1.-smoothstep(.45,4.1,u))+.74*exp(-pow(abs(clock-5.64)*2.13,2.));
  col+=vec3(.136,.332,.462)*(.68+.42*m)*(.023+.347*edge+.043*diff);
  col+=vec3(4.7,.92,.143)*cracks*burst*(.63+.37*sin(P.y*.81+u*4.));
  col=mix(col,vec3(.014,.05,.098)+storm10*.135,1.-exp(-.0037*length(q)));
 }else{
  vec3 loc=P-vec3(-2.4,346.,-11202.);
  vec3 w=pow(abs(n),vec3(4.));w/=dot(w,vec3(1.))+.001;
  vec3 wall=texture2D(stone15,loc.yz*.32).rgb*w.x+texture2D(stone15,loc.zx*.32).rgb*w.y+texture2D(stone15,loc.xy*.32).rgb*w.z;
  vec3 leaves=texture2D(moss15,loc.xz*.384+loc.y*.04).rgb*vec3(.616,1.334,.531);
  float veins=smoothstep(.31,.71,fb(loc.xz*1.8)+.297*(C.g-.458));
  vec3 fine=texture2D(stone15,(loc.xz+loc.y*vec2(.38,.53))*1.637).rgb;
  float stone=smoothstep(.0,.094,C.b+.149-C.g)*.763;
  float soft=smoothstep(.52,.917,n.y);
  vec3 rock=(wall*.78+fine*.23+.036);
  vec3 floor18=mix(rock,leaves,veins*soft*(1.-stone))*(.71+fine.x*1.31);
  col=floor18*(.52+.81*C)*(.325+diff*1.01)*a+.082*g+.008;
  col+=vec3(.013,.019,.023)*C;
  col=mix(col,horizon(-d)*.62,1.-exp(-.0014*length(q)));
 }
 gl_FragColor=vec4(col,1.);
}`,{uniforms:{...uni,stone15:{value:images.rock_face_04_Diffuse},moss15:{value:images.forest_leaves_02}}});
const stress18={value:V()};
const brush18=mat(`varying vec3 col18;uniform vec3 stress18;attribute vec3 rock15;
 void main(){
  float gust=sin(1.453*position.z+1.72*position.x+3.464*clock)+.467*sin(3.1*position.x+2.317*position.z-4.4*clock)+.235*sin(6.43*position.z+clock*6.84);
  vec2 to=position.xz/max(.5,length(position.xz));
  vec2 lean=vec2(-2.1+gust*1.61,-1.2-.67*gust)+to*(stress18.z*7.4+stress18.y*2.62);
  vec3 spot=position+uv.y*uv.y*.01*vec3(lean.x,-.082*dot(lean,lean),lean.y);
  float back18=smoothstep(.09,.91,dot(normalize(mat3(modelMatrix)*normal),sun));
  float m=.111+.572*uv.y+.159*back18;
  col18=rock15*m*(vec3(1.,.781,.362)+stress18.x*vec3(.57,.07,.022));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(spot,1.);
 }`,`varying vec3 col18;void main(){gl_FragColor=vec4(col18,1.);}`,{uniforms:{...uni,stress18}});

// Tri-planar projection remains in the unbroken stone's rest frame, including
// vertices on freshly exposed edges. Fragment transforms never swim across it.
const ash22=mat(`varying vec3 S,W,N;varying vec2 G;attribute vec3 seam22;attribute vec3 bed22;
void main(){G=seam22.xy;S=bed22;N=mat3(modelMatrix)*normal;vec4 P=modelMatrix*vec4(position,1.);W=P.xyz;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`
uniform sampler2D plate;
varying vec3 S,W,N;varying vec2 G;
void main(){
 vec3 q=cameraPosition-W,d=normalize(q),n=normalize(N);
 if(dot(n,d)<0.)n=-n;
 vec3 layer=pow(abs(n),vec3(4.));layer/=max(.001,dot(layer,vec3(1.)));
 vec3 a=texture2D(plate,S.yz*.171).rgb*layer.x+texture2D(plate,S.zx*.163).rgb*layer.y+texture2D(plate,S.xy*.189).rgb*layer.z;
 vec3 b=texture2D(plate,(S.xy+vec2(.49,.13)*S.z)*.821).rgb;
 float h=clamp(1.21*a.g+.78*b.r+.053,0.,1.);
 float v=max(.0,dot(n,normalize(vec3(.414,.71,.37))));
 float back=pow(clamp(1.-dot(n,d),0.,1.),3.);
 float grain=fb(S.xz*.119+S.y*.217);
 float burn=smoothstep(1.061,1.321,clock)*(1.-smoothstep(1.42,3.09,clock));
 burn+=.736*smoothstep(5.332,5.58,clock)*(1.-smoothstep(5.637,6.693,clock));
 float flash=exp(-pow(8.1*abs(clock-1.14),2.))+.42*exp(-pow(7.2*abs(clock-5.591),2.));
 float cut=clamp(G.x,0.,1.);
 float crack=exp(-28.*abs(.437-grain+.12*G.y))*(.146+.49*cut);
 vec3 rock=(a*.75+b*.297+.014)*(.333+.93*h)*(.86+.35*G.y)*(.64+grain*.62);
 vec3 col=rock*vec3(.216,.523,.738)*(.47+v*.83+.42*back);
 col+=vec3(.008,.031,.064)*back;
 col+=vec3(.65,1.57,2.49)*flash*(.11+h)*(.21+v);
 float inside=exp(-length(S-vec3(-1.,-7.,-2.))*.031);
 col+=vec3(.912,.151,.042)*burn*(.029+.47*cut+crack+.22*back*v)*inside*(.39+1.3*h);
 col=mix(col,vec3(.008,.027,.046)+vec3(.71,.216,.074)*.086*burn+vec3(.27,.43,.61)*flash,1.-exp(-.00175*length(q)));
 gl_FragColor=vec4(col,1.);
}`,{uniforms:{...uni,plate:{value:images.rock_face_04_Diffuse}},side:T.DoubleSide});
function addFault22(id,kind,n,d,order){
 let g=new T.BufferGeometry(),P=new Float32Array(n*3),N=new Float32Array(n*3),G=new Float32Array(n*3),U=new Float32Array(n*3),ctr=V();
 for(let i=0,k=0,j=0;i<n;i++,j+=3,k+=8){
  ctr.x+=P[j]=U[j]=d[k+1];ctr.y+=P[j+1]=U[j+1]=d[k+2];ctr.z+=P[j+2]=U[j+2]=-d[k];
  N[j]=d[k+4];N[j+1]=d[k+5];N[j+2]=-d[k+3];G[j]=d[k+6];G[j+1]=d[k+7];
 }
 ctr.multiplyScalar(1/n);
 for(let i=0;i<P.length;i+=3){P[i]-=ctr.x;P[i+1]-=ctr.y;P[i+2]-=ctr.z}
 for(let [key,val] of [['position',P],['normal',N],['bed22',U],['seam22',G]])g.setAttribute(key,new T.BufferAttribute(val,3));
 g.setIndex(new T.BufferAttribute(order,1));g.computeBoundingSphere();
 let b=mesh(crag15,g,ash22);b.position.copy(ctr);blocks15.push([id,kind,ctr,b]);
}
function fracture22(t){
 const pivot=V(0,-10.85,4.1),a=max(0,t-1.071),lift=1-exp(-a*2.947),fall=max(0,t-2.873),e=max(0,t-5.36);
 const turn=smooth(1.139,6.96,t),rush=smooth(3.26,7.29,t);
 const carry=V(-2.87*lift-.84*a-.889*fall*fall,7.32*lift+1.26*a-2.353*fall*fall-1.216*e*e,-4.91*lift-2.119*a-1.817*fall*fall);
 const spin=(p,y,r)=>new T.Quaternion().setFromEuler(new T.Euler(p*PI/180,-y*PI/180,-r*PI/180,'YXZ'));
 const arc=spin(4.71*lift+51.13*turn,-3.92*lift-19.31*rush,-15.84*turn+3.1*lift);
 for(let [id,kind,ctr,b]of blocks15){
   if(!kind||!id)continue;
   let f=f15(id*.637891),phase=id*2.399962,base=ctr.clone().sub(pivot),drift,rot;
   if(kind===2){
    let u=max(0,t-1.126-.417*f15(id*.11711)),skirt=f15(id*.347223);
    drift=base.clone().add(V(-1,2,-4)).normalize().multiplyScalar((11.61+31.34*skirt)*u);
    drift.add(V(-2.74*u,(9.1*f+1.6)*u-4.903*u*u,-(2.01+f)*u)).addScaledVector(carry,exp(-u*3.18)-1);
    rot=spin(31.41*sin(phase)*u,19.6*cos(phase)*u,28.3*sin(phase*2.11)*u)
   }else{
    let u=max(0,t-5.403-.201*f)*(kind===3?1:.098);
    drift=base.clone().normalize().multiplyScalar((.39*(1-exp(-a*4.13))+.197*a)*(.43+.31*f));
    drift.addScaledVector(V(4.13*sin(phase)-1.84,-5.634-6.463*f-4.899*u,-4.621-5.3*f),u);
    rot=spin((-13.61-32.314*f)*u,12.643*cos(phase)*u,15.437*sin(phase)*u)
   }
   b.position.copy(base).applyQuaternion(arc).add(pivot).add(carry).add(drift);
   b.quaternion.copy(rot).multiply(arc);
 }
 det15.position.copy(t<3.087?V(-7.23,3.11,-11.12):pivot.clone().add(carry).add(V(-7.83,-11.1-8.11*e,-6.6)));
}

rockPass15((part,p,uv,c,ix)=>{
 if(part<60)return;
 let g=geo(p,uv,ix);g.setAttribute('rock15',new T.Float32BufferAttribute(c,3));
 if(part===64){mesh(plinth15,g,brush18);return;}
 if(part===63){mesh(plinth15,g,cragSkin);return;}
 if(part===61||part===62){
   g.setAttribute('color',g.getAttribute('rock15'));
   mesh(back16,g,albedo(0xffffff,{vertexColors:true,metalness:part===62?.64:.135,roughness:part===62?.29:.61,side:T.DoubleSide}));return;
 }
 let b=mesh(part===60?plinth15:crag15,g,cragSkin);if(part!==60)blocks15.push([part,b])
},light12);
plinth15.position.set(-2.4,346,-11202);crag15.position.set(8327,327,-16935);
const debris15=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),albedo(0x1c2831,{roughness:1}),light12?115:346);
debris15.frustumCulled=false;crag15.add(debris15);
const embers15=Array.from({length:light12?18:42},(_,i)=>glow(crag15,0xff6021,0,0,0,2,1));
const det15=glow(crag15,0xbfefff,0,2,-3,80,.22);
function sole20(par){
 const under=mesh(par,new T.PlaneGeometry(1.113,1.537),flat(0xffb45e,{map:glowMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),0,-.0165,0);
 under.rotation.x=-PI*.5;return under
}
const god15=group(scene),windAura15=[master,...twins].map(par=>[glow(par,0xffba5d,0,1.19,.38,2.5,.28),sole20(par),glow(par,0xff932e,0,.012,.28,1,.31),glow(par,0xffdc91,0,.019,-.15,1,.31)]);
const halo15=glow(god15,0xffad4c,0,1.74,.29,1.32,.4);
const f15=a=>a-Math.floor(a);
function updateDragon15(intro,title){
 const t=z.t,charge=z.gold();
 stress18.value.set(z.heat(),z.ready(),exp(-(((t-83.57)*3.39)**2))+z.heat());
 back16.visible=intro&&t<.64;crag15.visible=intro;plinth15.visible=z.atShelf();
 if(intro){
  let boom=max(0,t-1.07);
  fracture22(t);
  debris15.visible=boom>0;
  for(let j=0;j<debris15.count;j++){
   let q=f15(j*.618),a=j*2.39996,e=max(0,boom-(j%3===0?4.31:0)-f15(j*.0361)*.24),R=10+(5+28*q)*e;
   dummy.position.set(R*sin(a),-10+q*12+(.3+.66*cos(j*31))*24*e-5.31*e*e,-R*cos(a));
   dummy.scale.setScalar((.08+pow(q,3)*1.3)*smooth(0,.11,e));dummy.scale.y*=.57;
   dummy.rotation.set(e*4.16+j,e*3.12*q,q+e*4.27);dummy.updateMatrix();debris15.setMatrixAt(j,dummy.matrix)
  }
  debris15.instanceMatrix.needsUpdate=true;
  det15.visible=t>.89;det15.scale.setScalar(32+166*z.flash());det15.material.opacity=.79*z.flash()+.096*(1-smooth(1.61,4,t));
  embers15.forEach((p,i)=>{
   let u=f15(t*.44-i*.3911),r=6+u*22,phi=i*2.399;
   p.position.set(r*cos(phi),-6-i%7*1.3+10*u,-r*sin(phi));
   p.scale.setScalar(8+u*19);p.material.opacity=(.36+.16*sin(t*9+i))*smooth(1.04,1.26,t)*(1-smooth(2.1,4.5,t)+.77*exp(-((t-5.68)**2)/.23))
  })
 }
 let glow15=(1-smooth(.09,.53,uni.day10.value))*.23+.21+.32*charge;
 windAura15.forEach(([a,b,toe,heel],j)=>{
  let age=z.ringAge22(j),pulse=1-smooth(.026,.706,age),gait=z.scriptFrame22(0,j);
  a.material.opacity=glow15*(title?.33:intro&&t>.63&&t<1.07?.29:.68+.14*pulse);
  let foot=smooth(53.3,59.1,gait)*(1-smooth(81.4,88,gait));
  let reach=smooth(3.7,27,z.gap),shine=.34+.66*pulse+.24*z.gold();
  a.material.opacity*=1+.31*reach;
  toe.material.opacity=intro||title?0:(.64+.21*reach)*shine;
  heel.material.opacity=intro||title?0:(.76+.37*reach)*shine;
  toe.scale.set(1.61+reach*3.17+1.42*pulse,.714+.82*reach+.52*pulse,1);
  heel.scale.set(.92+reach*.92+.89*pulse,.143+.14*reach+.14*pulse,1);
  heel.position.x=-.104+.207*foot;
  toe.material.color.setRGB(1.741,.679,.13);heel.material.color.setRGB(3.27,1.86,.67);
  b.position.set(-.103+.204*foot,-.0135,.038-.074*foot);
  b.scale.setScalar(.713+.536*pulse+.299*z.wave());
  b.material.opacity=intro?0:.46+1.06*pulse+.39*z.wave();a.scale.setScalar(2.48+1.12*charge+(intro?0:2.69*smooth(4,27,z.gap)))
 });
 god15.visible=z.ghost()>.005&&!title;
 if(god15.visible){
  let theta=z.heading()*PI/180,scale=41+11*smooth(27,37,z.age()),d=33.7;
  god15.position.copy(cam.position).add(V(d*sin(theta),-1.548*scale,-d*cos(theta)));god15.rotation.y=PI-theta+.08;
  god15.scale.setScalar(scale);
  for(let c of clips)if(c.boss&&c.k!==5){
   if(!c.faint){
    let m=c.o.material.clone();
    m.fragmentShader=m.fragmentShader.replace('gl_FragColor=vec4(mix(outC,vec3(.017,.047,.094),mist),1.);',
      `vec2 local17=(Q.xy-vec2(.0,1.62))*3.;
float night17=time17;
float tide17=sin(4.2*local17.x+.73*night17+sin(7.2*local17.y+3.21*local17.x-1.7*night17)*2.2);
float swirl17=sin(23.34*local17.y+local17.x*7.5+tide17*2.-night17*2.3)+.68*sin(local17.x*27.8-7.1*local17.y-3.34*night17);
float frost17=sin(local17.y*13.+tide17*2.45-night17*1.6);
float shift17=.018*tide17+.029*frost17+.013*swirl17;
float energy=.77+.11*swirl17+.08*tide17+.1*frost17;
float crest=smoothstep(1.217,1.64,Q.y+shift17);
float width=1.-smoothstep(.147,.34,abs(Q.x)+shift17);
float see17=type==9?1.21:type==7?.96:type>=5&&type<=6?.67:1.;
float opacity17=clamp(energy*crest*width*a15*see17,0.,.91);
       vec3 gold=vec3(1.38,.69,.203);
       float glow=.046+dot(outC,vec3(.41,.46,.29))*1.53+.31*F;
       gl_FragColor=vec4(gold*glow+(type==9?vec3(2.81,1.65,.37):vec3(0.)),opacity17);`)
      .replace('uniform vec3 tint','uniform float a15,time17;uniform vec3 tint');
    m.uniforms.a15={value:0};m.uniforms.time17={value:0};m.uniforms.photo.value=c.o.material.uniforms.photo.value;m.uniforms.noiseMap=uni.noiseMap;
    m.transparent=true;m.depthWrite=false;m.side=T.FrontSide;
    c.faint=mesh(god15,c.g,m);c.faint.renderOrder=c.layer===9?8:c.layer===8?7:c.layer===7?6:c.layer===0?4:c.layer===5?3:2;c.faint.frustumCulled=false
   }
   c.faint.position.copy(c.o.position);c.faint.material.uniforms.a15.value=z.ghost()*.93;c.faint.material.uniforms.time17.value=t
  }
  halo15.material.opacity=z.ghost()*.37
 }
}

// Camera-relative ribbons, anchored to fingers or the approaching wave front.
const weft14=(()=>{
 const cap=15124,g=new T.BufferGeometry(),p=new Float32Array(cap*12),v=new Float32Array(cap*16),uv=new Float32Array(cap*8),idx=new Uint16Array(cap*6);
 for(let i=0;i<cap;i++){let n=i*4;idx.set([n,n+1,n+2,n,n+2,n+3],i*6);uv.set([0,0,1,0,1,1,0,1],i*8)}
 g.setIndex(new T.BufferAttribute(idx,1));g.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage));g.setAttribute('q',new T.BufferAttribute(v,4).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.BufferAttribute(uv,2));
 let m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,forceSinglePass:true,
  vertexShader:'attribute vec4 q;varying vec4 r;varying vec2 tex;void main(){tex=uv;r=q;gl_Position=projectionMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec4 r;varying vec2 tex;void main(){float y=2.*tex.y-1.;float a=max(0.,1.-y*y);gl_FragColor=vec4(r.rgb,r.a*a*a*(.38+.62*exp(-42.*y*y)));}'});
 let o=mesh(cam,g,m);o.frustumCulled=false;o.renderOrder=121;let count=0,normal=V(),mid=V();
 function line(a,b,w,c,r,w1=w,r1=r){
  if(count>=cap||max(r,r1)<.00005)return;
  normal.crossVectors(mid.subVectors(b,a),a).normalize();let i=count*12,j=count*16;
  for(let k=0;k<4;k++){
   const u=k===0||k===3,d=u?a:b,l=(u?w:w1)*(k<2?-1:1);
   p[i++]=d.x+l*normal.x;p[i++]=d.y+l*normal.y;p[i++]=d.z+l*normal.z;
   v[j++]=c[0];v[j++]=c[1];v[j++]=c[2];v[j++]=u?r:r1
  }
  count++
 }
 function flush(){
  g.setDrawRange(0,6*count);o.visible=count>0;
  for(let k of ['position','q']){let attr=g.attributes[k];attr.needsUpdate=true}
  count=0
 }return {line,flush}
})();
function effect14(title,grip,heat,dash,sign,wave,gold){
 const {line,flush}=weft14;
 const t=z.t,a=z.age(),drift=z.release(),eyes=z.pulse();
 const scarlet=[1.47,.028,.012],rose=[1.28,.105,.07],amber=[1.62,.66,.13],white=[1.36,1.12,.98],ice=[.15,.58,1.31],jade=[.118,1.14,.98];
 const frac=x=>x-Math.floor(x);
 function spark(u,v,key,s,h,power){
  let w=u;
  for(let j=1;j<=12;j++){
   let b=j/12,r=sin(PI*b)*s,pt=V().lerpVectors(u,v,b).addScaledVector(V(sin(j*14.7+key),cos(j*4.91+2*key),-.4*sin(j*7.4+key)),r);
   line(w,pt,s*.293,h,.68*power);line(w,pt,s*.067,white,power);
   if(j===4||j===8)line(pt,pt.clone().addScaledVector(V(1.45*sin(key+j),-.79,-.44),s),.086*s,h,power*.83);
   w=pt
  }
 }
 if(!z.dead)quills16(line,spark);
 if(title||z.dead){if(z.intro())opening15(line);flush();return}
 flightCharge22(line,dash,heat,sign);
 const power=heat+.78*dash+.4*drift;
 if(power>.014){
  let blood=heat>.02,stage=blood?z.casts:0,twist=stage===2?-1:1,n=(blood?4+2*stage:5),segs=light12?31:48;
  for(let i=0;i<n;i++){
   let phase=i*2.39996+sin(t*.73+i)*.21+stage*.19,glow=!blood?drift>.02?jade:ice:i%5===1&&stage===3?amber:i%3===0?rose:scarlet;
   for(let l=0;l<(light12?2:3);l++){
    let last=null,width=0,alpha=0;
    for(let j=0;j<=segs;j++){
     let u=j/segs,depth=.45+u*9.31;
     let angle=phase+twist*(.72+stage*.39)*u+sin(u*11.8-i+t*5.27)*.067-t*(1.7+.21*stage)*twist+l*.035;
     let r=(1.33-1.14*u+.056*cos(12*u+t*9+i)+l*.024+sin(17*u+i*9+l*3+t*13)*l*.014)*(stage===3?1+.22*heat:1);
     let d=V(depth*r*cos(angle),depth*(.611*r*sin(angle)+.094*sin(5*u+phase)-.03),-depth);
     let v=.58+.42*cos(t*15+u*19+i*7.5+l*.25),gain=power*pow(sin(PI*u),.7)*(.38+.62*v);
     let w=depth*(l===0?.127+v*.062:l===1?.013+.023*v:.0035+.002*v);
     if(last)line(last,d,width,glow,alpha,w,gain*(l===0?.19:l===1?.47:.83));
     width=w;alpha=gain*(l===0?.19:l===1?.47:.83);last=d
    }
   }
  }
  for(let i=0;i<(light12?57:112);i++){
    let u=frac(i*.68429+t*(.9+.6*frac(i*.371))),ph=i*2.3999+t*.71;
    let dr=.54+1.25*frac(i*.23753),x=dr*cos(ph),y=dr*.73*sin(ph),d=6.1-u*5.93;
    let p=V(x,y,-d),v=V(x+.011*cos(i),y+.014*sin(i),-d-.05-.28*frac(i*.8173));
    line(p,v,.0068+.014*frac(i*.39),i%3===0?white:!blood?drift>.02?jade:ice:i%4===1?amber:rose,.92*power,0,.11*power)
  }
 }
 if(z.casts>0&&z.casts<3){
  let scan=z.casts===2?smooth(6.87,10.38,a):0,sweep=z.casts===2?smooth(6.33,7.81,a)-smooth(10.65,11.97,a):0;
  for(let i=0;i<4;i++){
   let last=null;
   for(let j=0;j<=74;j++){
    let u=j/74,x=2*u-1,d=6.8*(1-.34*x*x),y=.213+(i-1.5)*.006+sin(u*7.8+t*1.7+i*.45)*.009+x*x*.08+sweep*(.18-.44*scan);
    let pt=V(10.4*x,y*d,-d),alpha=z.link*(.019+.39*eyes)+sweep*.37;
    if(last){line(last,pt,i===2?.021:.008,amber,alpha);if(i===2)line(last,pt,.34,amber,.63*alpha)}
    last=pt
   }
  }
  if(eyes>.01)for(let s of [-1,1])spark(V(s*.88,.41,-1.28),V(s*.32,.16,-.94),s*18.9+t*6,.0376,amber,.75*eyes)
 }
 if(wave>.01&&cos(view+z.heading()*PI/180)<-.4){
  master.updateWorldMatrix(true,false);let m=clipCam14.multiplyMatrices(cam.matrixWorldInverse,master.matrixWorld);
  for(let l=0;l<4;l++){
   let age=t-z.step-.063*l;if(age<=0)continue;let last=null;
   for(let i=0;i<=96;i++){
    let b=i*PI/48,r=(.23+age*10.1)*(1+.037*cos(7*b+age*18));
    let pt=V(r*sin(b),.06+.03*sin(b*9+t*8),r*cos(b)).applyMatrix4(m);
    if(last&&last.z<-.06&&pt.z<-.06){let w=wave*(.42+.38*sin(b*4+l+t));line(last,pt,.08+.02*l,l%2?amber:ice,w);line(last,pt,.014,white,.85*w)}
    last=pt
   }
  }
 }
 current15(spark,line);
 flush()
}
// Resolve hand, wrist and middle-finger attachment points from the current
// evaluated pose in the same coordinates as the camera-space emissive strips.
function flightCharge22(line,dash,heat,ready){
 const t=z.t,front=cos(view+z.heading()*PI/180),age=z.age();
 const core=[2.12,1.95,1.49],blue=[.218,.915,1.95],gold=[2.36,.99-.71*ready,.183],aura=ready+heat>.22?[1.91,.27,.07]:blue;
 const life=(1-(z.casts===3?smooth(45.5,55.8,age):0))*(1-.83*z.cloud());
 const strike=max(dash,.81*ready+.67*heat+.44*z.blast());
 const M=new T.Matrix4(),p=V(),tmp=V();
 if(front>.38&&han.visible&&life>.004)for(let c of clips)if(c.layer===3&&c.k<3){
  const side=c.k===1?1:-1;
  c.o.updateWorldMatrix(true,false);M.multiplyMatrices(cam.matrixWorldInverse,c.o.matrixWorld);
  const ctr=V(),thumb=V(),cuff=V(),tip=V();let n=0,A=-99,B=-99,C=-99;
  for(let i=0;i<c.p.length;i+=69){ctr.add(p.fromArray(c.p,i).applyMatrix4(M));n++}ctr.divideScalar(n);if(ctr.z>-.14)continue;
  for(let i=0;i<c.p.length;i+=69){
    p.fromArray(c.p,i).applyMatrix4(M);let {x,y,z:dist}=tmp.copy(p).sub(ctr);
    let up=y-4.6*(x*x+dist*dist),low=dist+.23*y-5.9*x*x,forward=-dist+.33*y-side*x*.17;
    if(up>A){A=up;thumb.copy(p)}
    if(low>B){B=low;cuff.copy(p)}
    if(forward>C){C=forward;tip.copy(p)}
  }
  let live=(.52+.26*smooth(.27,.911,cos(4.73*t+side*.94))+.128*sin(19*t+side)+strike*.77)*life;
  if(!z.casts)live*=1-.54*(smooth(55,67,t)-smooth(78.23,83,t));
  const up=V(-.18*side,1,.22).normalize();thumb.addScaledVector(up,.0055);cuff.addScaledVector(up,.021);tip.addScaledVector(up,.0021);
  function thread(from,to,seed,amp,power,limb){
   let path=to.clone().sub(from),h=V().crossVectors(path,V(.21,.29,-1)).normalize(),f=V().crossVectors(path,h).normalize(),last,prev=0,th=0;
   let seg=limb?11:light12?16:27;
   for(let j=0;j<=seg;j++){
    let u=j/seg,env=pow(max(.0,sin(PI*u)),.55);
    let jag=sin(12.51*u+1.82*seed)+.58*cos(24.33*u-3.617*seed)+.48*sin(58.2*u+.72*seed)+.24*sin(122.9*u-seed);
    let high=cos(18.63*u+2.53*seed)+.561*sin(37*u+1.53*seed)+.33*cos(79.93*u+seed)+.17*sin(153*u+2*seed);
    let b=from.clone().addScaledVector(path,u).addScaledVector(h,jag*amp*env).addScaledVector(f,high*amp*env).addScaledVector(up,(limb?.46:1.42)*amp*env);
    let thick=(limb?.512:1.)*(.69+.31*sin(PI*u)+.121*cos(seed+21*u))*min(1.61,max(.52,-b.z*1.58));
    let gain=power*(limb?1-u:.68+.31*sin(PI*u));
    if(j&&max(last.z,b.z)<-.08){
      line(last,b,.0078*th,aura,.176*prev,.0078*thick,.176*gain);
      line(last,b,.00293*th,gold,.71*prev,.00293*thick,.71*gain);
      line(last,b,.00091*th,core,1.54*prev,.00091*thick,1.54*gain);
      if(!limb&&!light12)line(last,b,.018*th,gold,.089*prev,.018*thick,.089*gain);
    }last=b;th=thick;prev=gain;
   }
  }
  for(let i=0;i<4;i++){
    let q=t*(5.53+.33*i)+side*.15+i*.632,u=f15(q),gain=(i===0?.58+.23*cos(t*17):pow(sin(PI*u),.61)*.978)*live;
    let seed=i===0?2.41*t:Math.floor(q)*1.71+4.51*i+.92*side+.64*u;
    let from=i===0?cuff:i===1?thumb:i===2?tip:cuff.clone().lerp(thumb,.41);
    let to=i===0?thumb:i===1?tip:i===2?tip.clone().addScaledVector(V(side*(.07+.0671*cos(seed)+.02*u),.071+.05*sin(seed+1.7),.08+.11*u),1+.38*strike):cuff.clone().add(V(side*(.053+.0426*sin(seed)),.046+.054*cos(seed),.09+.08*u));
    thread(from,to,seed,(i<2?.0065:.0119)*(.98+.41*strike),gain,false);
    if(i)for(let k=0;k<(light12?1:2);k++){
     let root=k?to:from,end=root.clone().add(V((k?-1:1)*side*(.03+.0271*sin(seed)),.02+.041*cos(seed+k+side),.022+.07*u));
     thread(root,end,seed+side*k,.0053,.76*gain,true)
    }
  }
  for(let i=0;i<(light12?23:46);i++){
    let key=i*15.79+side*.741,u=f15(t*(2.67+1.272*f15(i*.311))+.75488*i),a=key+2.38*u,r=.032+.0818*f15(i*.174)+.02*u;
    let tail=ctr.clone().add(V(r*cos(a)+side*u*.08,r*.72*sin(a)+.0077+.041*u,-.067+.312*u));
    if(tail.z>-.15)continue;
    let end=tail.clone().add(V(.007*side+.0073*sin(a),.0044*cos(a),.0138+.0171*f15(key)));
    let fade=live*pow(sin(u*PI),1.32);
    line(tail,end,.0021,i%3?gold:blue,fade*.73,.00044,.01);line(tail,end,.00082,core,fade*.95,.00037,.015);
    if(!light12)line(tail,end,.006,aura,.13*fade)
  }
 }
 const rush=z.steady()*(1-.86*z.home())*(1-.87*z.cloud())+.76*dash+.51*heat;
 if(rush<.019||z.freeSky)return;
 han.updateWorldMatrix(true,false);M.multiplyMatrices(cam.matrixWorldInverse,han.matrixWorld);
 let hot=heat>.13,air=hot?[1.42,.19,.072]:z.casts===2?[1.29,.876,.467]:z.casts===1?[.88,1.06,1.31]:[.541,1.12,1.71];
 for(let i=0;i<(light12?124:246);i++){
    let r=f15(i*.4813121+.727),a=i*2.39996323+.101*sin(t*1.34+i*13.71),u=f15(i*.35857+t*(z.casts?.883:.73)*(.736+.721*f15(i*.35143)));
    let R=1.47+11.7*r,h=i<42?.44:1,dist=23.1-48.2*u,L=.56+1.73*f15(i*.1187)+dash*.71;
    function bow(v){
      let d=dist-L*v,def=.62*exp(-(((d-.41)/4.59)**2)),w=(R+def)*(1+.034*cos(d*.4+a)),phi=a+.17*def+.037*sin(a+d*.6);
      return V((w*cos(phi)+.064*d*z.steerX)*h,.591*w*sin(phi)*h,-d).applyMatrix4(M)
    }
    let ctr=bow(.5);if(ctr.z>-1.11)continue;
    let q=Math.hypot(ctr.x,1.7*ctr.y)/-ctr.z;
    let w=smooth(.31,.98,q)*(1-smooth(1.32,2.39,q))*smooth(.66,2.94,-ctr.z)*sin(u*PI)*rush*(.44+.56*abs(front));
    if(w<.017)continue;
    let l=bow(0),old=0;
    for(let j=1;j<=6;j++){
      let v=j/6,b=bow(v),power=w*sin(v*PI),scale=max(.0037,-b.z*.00118);
      if(max(l.z,b.z)<-.12){
       line(l,b,scale*(.74+.99*r),air,.323*old,scale*(.74+.99*r),.323*power);
       if(i%5===0)line(l,b,scale*6,air,.058*old,scale*6,.058*power);
      }l=b;old=power;
    }
 }
 if(front>.37)for(let s of [-1,1])for(let i=0;i<(light12?5:9);i++){
    let q=t*(1.65+.18*i)+i*1.492+s*.37,v=f15(q),phi=i*31.129+Math.floor(q)*3.211;
    let last,old=0;
    for(let j=0;j<=14;j++){
     let u=j/14,x=1.73+.96*f15(phi*.132)-1.46*v-u*1.13,y=.63+.34*f15(i*.71)+u*.19+.10*v+.064*sin(phi+4*u+3*v);
     let pt=V(s*y,sin(phi*2.145)*(.27+.22*v)-.08*sin(u*4+phi+.32)-.13,-x).applyMatrix4(M);
     let gain=rush*sin(v*PI)*sin(u*PI);
     if(j&&max(last.z,pt.z)<-.13){line(last,pt,.00146,air,.33*old,.00146,.33*gain);line(last,pt,.018,air,.082*old,.018,.082*gain)}
     last=pt;old=gain
    }
 }
}

function updateSky15(title){
 let f=composite.uniforms,q=z.interval()-z.threat(),w=z.warning(),need=z.need(),cloud=z.cloud();
 let gaze22=view+z.heading()*PI/180;
 f.Flow22.value.set(title?0:z.steady()*(1-.83*z.home()),cos(gaze22),sin(gaze22),title||tier===2?0:1);
 {
  const tangent=2*Math.tan(cam.fov*PI/360),m=cam.matrixWorld.elements;
  f.Fw17.value.set(m[10],-m[8],-m[9]);f.Right17.value.set(-m[2],m[0],m[1]).multiplyScalar(tangent*cam.aspect);
  f.Up17.value.set(-m[6],m[4],m[5]).multiplyScalar(tangent)
 }
 if(z.windEye17()>0&&tier===0){
  f.Funnel17.value.set(z.metres22(z.windEye17())+cam.position.z,z.windSide17()-cam.position.x,z.ground17()-cam.position.y);
 }else f.Funnel17.value.set(-9000,0,0);
 f.Threat16.value.set(.094+.906*smooth(-.53,.58,cos(view+z.heading()*PI/180)),z.casts,z.age());
 f.front15.value.set(1.12-1.21*smooth(-3.82,.33,q),w,z.dodge,z.blast());
 f.light15.value.set(z.wrap(),z.cover(),z.black(),z.flash());
 f.cloud15.value.set(cloud,uni.day10.value,uni.dawn.value,z.winter());
 f.action15.value.set(abs(need)===1?need:need===3?z.escapeDir:0,abs(need)===2?need*.5:0,z.t,z.casts===3?z.age()-40:75-abs(z.t-75));
}
function opening15(line){
 let t=z.t,a=t-1.07;if(a<0||t>7.28)return;
 const amber=[2.14,.89,.17],white=[2.31,1.99,1.57],ice=[.51,1.24,1.96];
 crag15.updateWorldMatrix(true,false);let M=clipCam14.multiplyMatrices(cam.matrixWorldInverse,crag15.matrixWorld);
 if(t<2.85){
  let front=smooth(0,.139,a),fade=1-smooth(.38,1.782,a);
  for(let m=0;m<5;m++){
   let last;
   for(let j=0;j<=79;j++){
    let u=j/79,s=front*u,w=s*(1-s)*4,f=.163*sin(31*u+t*12+m)+.124*sin(113*u+m*2-t*9);
    let p=V(27.52-55.22*s+m*.538*w,46.-86.84*s-f-.311*m*w,26.-53.71*s-f).applyMatrix4(M);
    if(last&&max(last.z,p.z)<-.25){
     line(last,p,1.42*w+.08,m?ice:amber,fade*(m?.098:.47));
     line(last,p,m?.09:.39,white,fade*(m?.46:.998))
    }last=p
   }
  }
 }
 // One decaying pressure front on each break, with an attenuated trailing eddy.
 for(let h=0;h<4;h++){
  let second=h>=2,tim=a-(h%2)*.142-(second?4.3:0);if(tim<.003||tim>1.71)continue;
  let r=1.8+56*tim/(1+.24*tim),last=null;
  for(let i=0;i<=117;i++){
   let p=i*TAU/117,ring=r*(1+.026*sin(3*p+.41*h+tim*1.5))+.37*sin(10*p+t*6)+.22*sin(17*p-t*15+h*1.8);
   let pt=V((second?-12:-1)+ring*cos(p),(second?-18.46:1.67)+ring*sin(p),(second?-29:-4)+.11*ring*sin(p*3+tim*.82)+.71*sin(p*12+2*t)).applyMatrix4(M);
   if(last&&pt.z<-.23&&last.z<-.23){
    let wave=.61*sin(p*3.1+t*4.7+h*23)+.28*cos(p*9-t*5+h*.611)+.19*sin(p*19+t*7+h*6.76);
    let f=(1-smooth(.21,1.58,tim))*(.09+.83*smooth(-.324,.518,wave))*(h%2?.27:.66);
    line(last,pt,(2.91+.28*h)*(1+.44*wave),second?amber:ice,.24*f);
    line(last,pt,(.17+.23*f)*(1+.68*wave),second?amber:white,.71*f)
   }last=pt
  }
 }
 for(let j=0;j<(light12?178:447);j++){
  let second=j%3===0,k=f15(j*.39171),ang=j*2.39996,b=a-.019-.341*k-(second?4.289:0);
  if(b<0||b>2.17)continue;
  let pt=u=>{
   let wind=(1-exp(-u*1.31))/1.31;
   return V((second?-12:-2.91)+(3+wind*(14+47*k))*cos(ang),(second?-18.46:-5.3)+7.41*cos(j*7.2)+wind*35*sin(j*3.9)-7.14*u*u,(second?-29:-5.114)-(3+64*wind*k)*sin(ang)).applyMatrix4(M)
  };
  let p=pt(b),q=pt(b+.007+.028*f15(j*.4187));
  if(max(p.z,q.z)<-.1){
    let f=1-smooth(.21,1.79,b);line(p,q,.187,amber,.49*f,.052,.026);line(p,q,.051,k>.86?white:amber,1.31*f,.019,.17*f)
  }
 }
}
function quills16(line,spark){
 let t=z.t,back=t<.64;
 if(!han.visible||(!back&&cos(view+z.heading()*PI/180)>.82))return;
 const h=Math.tan(cam.fov*PI/360)*cam.aspect;
 const ice=[.15,.73,1.56],jade=[.158,1.31,1.03],ivory=[1.7,1.54,1.15];
 let gain=back?.91:(.34+.16*sin(t*4.1)+.5*z.charge15()+.21*z.wave()+.18*z.release())*(1-.67*z.home());
 for(let {k,layer,p,o,g} of clips)if(layer===11&&(k===3||k===4)){
  o.updateWorldMatrix(true,false);
  let M=clipCam14.multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld);
  const uv16=g.attributes.uv.array,color16=g.attributes.shades.array,s=k===3?1:-1,tip=Array(10),score=new Float32Array(10);let q=V();
  for(let i=0;i<p.length;i+=9){
   let row=Math.floor(max(0,min(9,(p[i+1]+.91)*4.9))),value=.31+p[i]*s+.084*p[i+1];
   if(value<=score[row])continue;
   if(peek16>.26&&(p[i]*s<.56||uv16[2*i/3]<61470||color16[4*i/3+2]<color16[4*i/3]+10))continue;
   q.fromArray(p,i).applyMatrix4(M);
   if(q.z>-.18||abs(q.x)>-q.z*h*1.19||abs(q.y)>-q.z*h*.82)continue;
   if(!back&&peek16<.29&&abs(q.x)<-h*.39*q.z&&q.y>.26*q.z)continue;
   score[row]=value;(tip[row]||(tip[row]=V())).copy(q)
  }
  let prev,best,top=-9;
  for(let j=0;j<10;j++)if(tip[j]){
   let end=tip[j],seed=Math.floor(t*16)*1.978+j*4.991+.91*s;
   end.z+=back?.025:.0117;
   if(-end.y/end.z>top){top=-end.y/end.z;best=end}
   if(prev){
    const span=prev.distanceTo(end),bright=gain*(.7+.66*f15(seed));
    if(span>.0128&&span<.76&&prev.x*end.x>0){
     spark(prev,end,seed,min(.0213,.071*span+.0033),ice,bright);
     line(prev,end,back?.037:.019,jade,.16*bright)
    }
   }
   prev=end
  }
  if(!best)continue;
  if(peek16>.26&&lean16*s>0){
   let light=smooth(.26,.96,peek16)*(.82+.14*sin(t*19)+.15*sin(t*32))*(1-.74*z.home());
   let tick=Math.floor(t*15),apex=V(-.027*s+.021*cos(t*6.46),.584+.0316*cos(t*3.47),-1.52);
   let count=0,before=null;
   for(let u=9;u>=0;u--)if(tip[u]){
    let p=tip[u].clone().multiplyScalar(.984);
    if(count&&before.distanceTo(p)<.61){
     let q=before;
     for(let j=1;j<=23;j++){
      let l=j/23,r=sin(PI*l),h=j*16.04+tick*.8131+u;
      let d=V().lerpVectors(before,p,l).addScaledVector(V(-.018*s+.0189*sin(h*4.69),.0129*cos(h*5.87),-.014*cos(h*1.31)),r);
      line(d,q,.0081,ice,light);line(d,q,.0023,ivory,1.46*light);line(d,q,.0361,jade,.25*light);
      q=d
     }
    }
    if(count<4)for(let f=0;f<2;f++){
     let q=p,key=4.211*count+1.634*f+.649*tick;
     for(let j=1;j<=29;j++){
      let l=j/29,b=sin(l*PI),a=j*7.8317+key,r=sin(a)+.81*sin(a*3.784)+.59*cos(a*9.21)+.35*sin(a*13.441);
      let d=V().lerpVectors(p,apex,l).addScaledVector(V(s*(.0211*r+.0681*f+.02*sin(key)),.0097*r+.0074*cos(a*2.7)+.0512-.0276*count,-.0129*cos(a)),b);
      let col=(u+f)%3===1?ice:[1.98,.94,.42],power=light*(.61+.31*sin(.24*a))*(f?.69:1.);
      line(q,d,.0372,col,.31*power);line(q,d,.0087,col,1.36*power);line(q,d,.00251,ivory,2.07*power);
      if(j===8||j===15||j===24)spark(d,d.clone().add(V(s*.13*cos(key),.056,-.05)),key,.00713,col,.62*power);
      q=d
     }
    }
    before=p;count++
   }
   continue
  }
  let dir=best.x>0?1:-1,strength=gain*(1.03+.51*sin(t*16+s));
  for(let i=0;i<3;i++){
   let seed=Math.floor(t*12+.17*i)*2.32+5.42*i+s*1.1771;
   let end=best.clone().addScaledVector(V(dir*(.11+.14*sin(seed)),.27+.12*cos(seed*2+t*4),-.24-.05*i),back?1.6:1);
   if(!back)end.x=dir*max(abs(end.x),-end.z*h*.43);
   let mid=best.clone().lerp(end,.48).add(V(dir*.073*sin(seed*.27),.09,-.083));
   if(!back)mid.x=dir*max(abs(mid.x),-mid.z*h*.426);
   spark(best,mid,seed,.0192,ice,strength);spark(mid,end,seed+1.31,.0132,i?jade:ivory,strength*.81);
   line(best,mid,.052,ice,strength*.25);line(mid,end,.043,jade,strength*.21)
  }
 }
 if(back){
  let m=clipCam14.multiplyMatrices(cam.matrixWorldInverse,han.matrixWorld);
  for(let j=0;j<42;j++){
   let core=j<5,phase=2.3999*j+t*2.04,u=core?0:.74*f15(.419*j+t*1.47),rad=core?.052:.23+.43*f15(.63576*j);
   let last=null,b=0;
   for(let l=0;l<=11;l++){
     let s=l/11,r=u+(core?1:.295)*s,k=phase+r*2.33+.19*sin(t*5+j+r*9.3);
     let d=rad*(.61+.31*r+.22*cos(r*7.8+phase)),p=V(d*sin(k),-.32-1.21*r+cos(k)*d*.66,.19+2.74*r).applyMatrix4(m);
     let f=Math.max(0,sin(PI*s))**.79,w=(core?.025:.0126),a=(core?.86:.36)*(core?1:1.-.7*r);
     if(last){
      line(last,p,w*b*6.1,core?[2.41,1.25,.23]:jade,a*.31*b,w*f*6.1,a*.31*f);
      line(last,p,w*b,core?ivory:j%3?jade:ice,a*b,w*f,a*f)
     }
     b=f;last=p
   }
  }
  for(let i=0;i<105;i++){
   let u=f15(.4761*i+t*(.732+.81*f15(i*.29))),phi=i*2.39996,p=V(1.65*cos(phi),1.1*sin(phi),-1.69-1.07*u),q=p.clone();q.z+=.23+.42*u;
   line(p,q,.0044,i%8?ice:ivory,.25*u,.00095,.001)
  }
 }
}
function current15(spark,line){
 const t=z.t,p=z.pulse(),ice=[.118,.61,1.45],amber=[1.91,.74,.078],white=[1.75,1.47,.96];
 if(!z.freeSky&&z.bodies()&&cos(view+z.heading()*PI/180)<-.28){
  for(let o of [master,...twins])if(o.visible){
   o.updateWorldMatrix(true,false);let M=clipCam14.multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld);
   let q=max(0,z.interval()-z.threat()+3.95),rise=z.warning(),gain=.43*z.trail()+.68*z.gold()+.42*rise;
   const index=o===master?0:o===twins[0]?1:2;
   let age=z.ringAge22(index),hit=1-smooth(.03,.68,age),lead=smooth(53.3,59.7,z.scriptFrame22(0,index))*(1-smooth(81,88,z.scriptFrame22(0,index)));
   let k0=-.104+.207*lead;
   for(let j=0;j<3;j++){
    let life=age-.061*j;if(life<0||life>1.39)continue;
    let x=.077+.72*(1-exp(-life*3.41))+.16*j;
    let w=(1-smooth(.096,1.32,life))*(.83+.56*rise)*(j?.594:1.);
    let size=1+.49*smooth(6,28,z.gap),old,wa=0;
    for(let i=0;i<=62;i++){
     let s=i*TAU/62,span=x*(1+.044*cos(6*s-t*4)+.068*sin(3*s+t*7+j))*size;
     let pt=V(k0+span*cos(s),.026*j-.022+.016*sin(s*4+life*15+j),.093+span*sin(s)+life*.44).applyMatrix4(M);
     let glow=w*(.26+.71*smooth(-.41,.69,sin(3*s+life*8+j)+.41*cos(13*s-j+t*3)));
     if(i&&max(pt.z,old.z)<-.11){line(old,pt,.14*size,amber,.37*wa,.14*size,.37*glow);line(old,pt,.017*size,amber,.98*wa,.017*size,.98*glow);if(!j)line(old,pt,.006*size,white,wa,.006*size,glow)}
     old=pt;wa=glow
    }
   }
   for(let i=0;i<(light12?18:38);i++){
    let spin=i*2.3999+age*1.83,u=f15(i*.143+t*(.73+.38*f15(i*.317))),r=.13+(.39+.61*hit)*(.19+.82*u);
    let a=V(k0+r*sin(spin),.021+.43*u-.31*u*u,r*cos(spin)+1.31*u).applyMatrix4(M),b=V(k0+(r+.046)*sin(spin),.072+.43*u-.31*u*u,r*cos(spin)+1.46*u).applyMatrix4(M);
    if(max(a.z,b.z)>-.096)continue;
    let gain=(.21+.88*hit)*sin(PI*u);
    line(a,b,.013,amber,gain,.003,.027);line(a,b,.058,amber,gain*.23,.028,0)
   }
   if(o===master&&rise>.001)for(let i=0;i<3;i++){
    let r=.11+(.74*max(0,q-.19*i))**1.56*2.03;
    let d=.44*z.gap*smooth(.53,3.88,q),last;
    for(let n=0;n<=86;n++){
     let phi=n*TAU/86,h=r*(1+.017*cos(phi*11+t*6+i)+.031*sin(phi*3-t*2.7)+.013*cos(phi*21+t*3+i*4.4)),pt=V(h*cos(phi),1.35+h*sin(phi),-d+r*(.025*sin(phi*7+t*5)+.136*cos(phi*2+i*1.01))).applyMatrix4(M);
     if(last&&max(pt.z,last.z)<-.072){let storm=.41+.4*cos(phi*3+t*2.37+i*4.3)+.24*sin(phi*8-t*4.47+i)+.21*sin(phi*15+t*5.3);
      let w=rise*(.058+.83*smooth(.194,.79,storm))*(1-.125*i);
      line(last,pt,.43+r*.083,amber,.214*w);line(last,pt,.102+r*.013,amber,.54*w);line(last,pt,(.017+.0019*r)*(.9+storm*.59),white,.83*w)}last=pt
    }
   }
   if(z.casts&&z.trail()>.04){
    let s=o===master?0:o===twins[0]?-1:1;
    for(let k=0;k<(light12?4:6);k++){
     let l=null,prev=0;
     for(let i=0;i<=18;i++){
      let u=i/18,h=1.17*u+u*u*1.28,phi=k*2.39996+1.92*t+u*4.17;
      let p=V(.21*sin(phi)+(.8*s+.316*sin(phi))*h,.88+.45*cos(phi)+(.32+.31*cos(phi))*h,.46+15.3*u).applyMatrix4(M);
      if(p.z>-.12)break;
      let a=z.trail()*(1-u)*(.78+.17*cos(k+t*6-u*17));
      if(l){
       line(l,p,.39*(1.15-u),amber,.17*prev,.39*(1.09-u),.17*a);
       line(l,p,.042*(1.15-u),k%3?amber:white,.76*prev,.042*(1.09-u),.76*a)
      }
      l=p;prev=a
     }
    }
   }
   if(gain>.02){
    for(let i=0;i<11;i++){
     let seed=i*2.399,rad=.59+.082*cos(t*3+i),u=f15(i*.33+t*.67);
     let head=V(rad*cos(seed),.89+.84*sin(seed),.33+9*u).applyMatrix4(M);
     let tail=V((rad+.21)*cos(seed),.87+1.12*sin(seed),1.12+9*u).applyMatrix4(M);
     if(max(head.z,tail.z)<-.08){
      line(head,tail,.122,amber,gain*(1-u)*.46,.06,.04);line(head,tail,.021,white,gain*(1-u)*.71,.0014,.02)
     }
    }
   }
  }
 }
 if(z.casts===3&&z.launch()>=0&&z.age()<43.76){
  const number=light12?140:394;
  for(let i=0;i<number;i++){
    let u=f15(i*.611+t*(.73+.29*f15(i*.61))),x=16*sin(i*2.4)+.83*cos(t*2+i*1.8),y=7*cos(i*17)-3*u,d=15-14.72*u;
    let k=.46+.46*cos(i*3+t*5),r=.008+.022*f15(i*.812);
    line(V(x,y,-d),V(x-.002,y+.004,-d-.27),r,white,k,.74*r,.09)
   }
 }
 if(z.ghost()>.014){
  god15.updateWorldMatrix(true,false);
  let M=clipCam14.multiplyMatrices(cam.matrixWorldInverse,god15.matrixWorld);
  for(let i=0;i<(light12?11:19);i++){
    let s=i%2?-1:1,q=f15(i*.659+t*(.68+.91*f15(i*.183))),v0=i*5.879+Math.floor((t+.07*i)*8)*.271,theta=1.29*sin(i*4.91+t*.19);
    let gain=z.ghost()*max(0,sin(PI*q))*(.64+.33*cos(i+t*8)),range=.32+.78*f15(i*.87);
    for(let l=0;l<2;l++){
     let prev=null,count=l?13:37,first=l?.21+.17*f15(i*.479):0,last=l?first+.321:1;
     for(let j=0;j<=count;j++){
      let w=j/count,u=first+(last-first)*w;
      let mean=cos(v0+u*12.7)*.73+.34*sin(u*35.43-5*v0)+.162*cos(u*96.73+v0*4)+.12*sin(u*213.9-v0*1.29);
      let r=.13+range*u*(.46+.54*q);
      let b=theta+(.072+.061*u)*mean+.113*sin(u*6.25+v0)+l*w*.351*s;
      let pt=V(s*r*cos(b),1.659+r*sin(b),.073+.232*u).applyMatrix4(M);
      if(pt.z>-.5)break;
      let f=gain*(l?.51:1)*smooth(0,.097,w)*(1-smooth(.46,1,w));
      if(j){
       line(prev,pt,.327,amber,f*.16);
       line(prev,pt,l?.0239:.0627,amber,f*.81);
       line(prev,pt,l?.0087:.0171,white,f)
      }
      prev=pt
     }
    }
  }
 }
 if(z.charge15()>.17||z.heat()>.18){
  let h=z.charge15()+z.heat()+z.ghost(),key=Math.floor(t*19);
  for(let i=0;i<5;i++){
   let a=i*2.399+t*1.84,b=a+.4+.3*sin(i+t*19);
   spark(V(1.21*cos(a),.66*sin(a),-1.36),V(.31*cos(b),.19*sin(b),-.81),key*.329+i,.049,i%3===0||z.ghost()>.17?amber:ice,.63*h)
  }
 }
}
let ac,bus,slap16,noiseN,humN,windN,beatN=0;
function soundN(){
 if(!ac){
  let Audio16=window.AudioContext||window.webkitAudioContext;
  if(typeof Audio16!=='function'){silent23();return}
  try{ac=new Audio16({sampleRate:24000,latencyHint:'interactive'})}catch{ac=new Audio16()}
  if(!ac.createStereoPanner)ac.createStereoPanner=()=>{let pan=ac.createGain();pan.pan={value:0,setTargetAtTime:()=>{}};return pan};
  bus=ac.createGain();slap16=ac.createGain();bus.gain.value=.84;let comp=ac.createDynamicsCompressor();comp.threshold.value=-8;comp.ratio.value=4;bus.connect(comp).connect(ac.destination);
  voiceLoad15.then(b=>{if(!b)throw Error('audio');return ac.decodeAudioData(b)}).then(buf=>{if(ac)sound15=buf}).catch(()=>notify23('配音未载入，仍可看字幕游玩'));
  noiseN=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);let a=noiseN.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
  windN=ac.createGain();humN=ac.createGain();
  for(let m of [windN,humN]){m.connect(bus);m.gain.value=.0001}
  // Narrow enough to fold down to mono without combing the dialogue.
  let addSide=(dt,j)=>{
   let edge=ac.createDelay(.2);edge.delayTime.value=dt;slap16.connect(edge);
   for(let x of [-1,1]){
    let gain=ac.createGain();gain.gain.value=x*j;
    let pan=ac.createStereoPanner();pan.pan.value=x;
    edge.connect(gain);gain.connect(pan);pan.connect(bus)
   }
  };
  addSide(.013625,.153);addSide(.03921,-.086);addSide(.0698,.053);
  for(let hz of [73.11,74.05]){let v=ac.createOscillator();v.frequency.value=hz;v.connect(humN);v.start()}
  let v=ac.createBufferSource(),fil=ac.createBiquadFilter();v.buffer=noiseN;v.loop=true;fil.frequency.value=750;v.connect(fil).connect(windN);v.start()
 }
 ac.resume()?.catch(silent23)
}
function boom(hz,dur,level=.23,delay=0,noisy=false){
 if(!ac)return;
 let t=ac.currentTime+delay,a=ac.createGain(),v=noisy?ac.createBufferSource():ac.createOscillator(),f=ac.createBiquadFilter();
 if(noisy){v.buffer=noiseN;f.frequency.value=hz}else{v.frequency.value=hz;v.frequency.exponentialRampToValueAtTime(hz*.46,t+dur);f.frequency.value=6200}
 a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(level,t+.009);a.gain.exponentialRampToValueAtTime(.0001,t+dur);
 let p=ac.createStereoPanner();p.pan.value=.28*cos(view);
 v.connect(f).connect(a).connect(p).connect(bus);v.start(t);v.stop(t+dur)
}

const voiceLoad15=bytes23({file:voice15,size:4319084,sha:'327248ded93cd816dbb1a0b693fc43ca8243958dc85fe8dd48da5e2775c7f677'},n=>{audio23=n/4319084;update23()}).then(b=>b.buffer).catch(()=>null);
let sound15=null,on15=new Map(),triggers15=new Map();
function quiet15(){
 for(let e of on15.values())try{e.stop()}catch{}
 on15.clear();triggers15.clear();beatN=0
}
function output15(i,start,volume=1){
 if(!sound15||start<0||start>z.t+.002)return;
 let [stage,loc,b,n]=bank15[i],d=z.t-start,len=n/24000;
 if(d>=len||triggers15.get(i)===start)return;
 triggers15.set(i,start);
 let node=ac.createBufferSource(),g=ac.createGain();node.buffer=sound15;g.gain.value=volume;
 node.connect(g);
 let track16=[2,3,9,10,12,14,15].includes(i);
 if(track16||i>=29||[16,17,18,25].includes(i)){
  let side16=ac.createGain();side16.gain.value=i>=29?1.21:track16?.61:.89;g.connect(side16);side16.connect(slap16)
 }
 if(i===16||i===17||i===18||i===25||track16){
  let pan=ac.createStereoPanner();pan.pan.value=track16?-.19*sin(view+z.heading()*PI/180):.23*sin(view+z.heading()*PI/180)-.17*Math.sign(z.need());node.follow16=pan;node.boss16=track16;g.connect(pan).connect(bus)
 }else g.connect(bus);
 node.start(0,b/24000+d,len-d);
 if(on15.has(i))on15.get(i).stop();
 on15.set(i,node);node.onended=()=>{if(on15.get(i)===node)on15.delete(i)}
}
function mixN(prev){
 if(!ac)return;
 const t=z.t;
 for(let node of on15.values())if(node.follow16){
  let a=sin(view+z.heading()*PI/180);node.follow16.pan.setTargetAtTime(node.boss16?-.19*a:.23*a-.17*Math.sign(z.need()),ac.currentTime,.063)
 }
 windN.gain.setTargetAtTime((.103+.023*sin(t*3.1))*z.air()*(1-.66*z.intro()),ac.currentTime,.037);
 humN.gain.setTargetAtTime((z.signal()*.016+z.warning()*.022)*(1-z.intro()),ac.currentTime,.04);
 for(let i=0;i<16;i++){
  let [stage,when]=bank15[i];if(stage===z.casts)output15(i,(stage?z.seal:0)+when/24000,i===0?1.04:1.09)
 }
 if(bank15.length>=33)output15(29+z.casts,z.casts?z.seal:0,1.04);
 output15(16,z.step,1.18);output15(17,66.08,1.29);
 output15(18,(z.casts?z.seal:0)+z.threat()-4,.92);
 output15(19,z.hurt,.84);output15(20,z.dodge,.81);output15(21,z.boost,.94);
 if(z.casts){
  output15(21+z.casts,z.seal+[0,2.70,.78,1.22][z.casts]-.34,.94);output15(25,z.echo,.84)
 }
 output15(26,70.48,.89);output15(27,83.36,.9);
 if(z.casts===3){output15(26,z.seal+40.1,.65);output15(28,z.seal+45,.76)}
 if(prev>0&&(z.feed>prev||z.drink>prev))boom(414,.41,.16);
 if(t>=beatN&&(z.ready()>.08||z.alert()||z.slam()>.2)){boom(82,.31,.23);boom(68,.28,.16,.16);beatN=t+.82-z.warning()*.18}
}
const notes15=["","沿峡自动飞行　W A S D 闪避","按住右键　回望身后","左键　借雷光遁开","按住右键　留意他的脚步","点左键　燃血而遁","点左键　再遁百里","点左键　最后一遁","按住右键　他又近了","按住右键　看他三身并行","又被他锁定了","按住右键　再回头看一眼","神雷将尽","静听风声","向左闪开　按 A","向右闪开　按 D","按 S 俯冲　借石梁藏身","循风向右　按 D 穿过沙隙","循风向左　按 A 穿过沙隙","向上拔高　按 W 没入雪云","任选一侧　按 A 或 D 冲出重围","避开了","借山势隐去气息","乘风穿过沙隙","冲出神识","被震波扫中　稳住身形","收翅　落在崖上","气血渐复　准备再遁","按住 Q 或 E　侧望风雷翅"];
if(touchN)Object.assign(notes15,{1:'自动飞行　左侧滑动闪避',28:'长按右侧再横滑　侧望风雷翅',2:'右侧长按　回望身后',3:'轻触右侧　借雷光遁开',4:'右侧长按　留意他的脚步',5:'轻触右侧　燃血而遁',6:'轻触右侧　再遁百里',7:'轻触右侧　最后一遁',8:'右侧长按　他又近了',9:'长按右侧　看他三身并行',11:'右侧长按　再回头看一眼',14:'左侧向左滑　避开震波',15:'左侧向右滑　避开震波',16:'左侧下滑　借石梁藏身',17:'向右滑　穿过沙隙',18:'向左滑　穿过沙隙',19:'向上滑　没入雪云',20:'左右任选一侧　冲出重围'});
let subtitles22=true;
const speech22=[[0,10.901,11.735,"主人"],[0,11.741,13.444,"此人的神识有些奇怪"],[0,13.701,14.495,"似乎"],[0,14.501,15.484,"有好几个"],[0,21.981,24.124,"黄龙山如此关键一战"],[0,24.341,27.255,"你们天南高层无一人前来驰援"],[0,27.261,29.604,"眼睁睁看着同袍战死"],[0,29.901,31.484,"何其凉薄"],[0,35.461,38.404,"我慕兰所争的不过是九国盟疆域"],[0,38.861,41.284,"并非要与整个天南为敌"],[0,41.421,43.895,"而你们天南高层各有所图"],[0,43.901,45.084,"你今日护之"],[0,45.421,46.295,"来日"],[0,46.301,48.564,"不过是他人手中一枚弃子"],[0,49.631,52.214,"元婴后期神识的范围到底有多远"],[0,52.351,54.614,"二百里还是三百里"],[0,54.871,57.654,"可风雷翅一次只能飞遁出几十里"],[0,58.031,60.134,"他一息之间就可赶到前方"],[0,62.771,63.754,"可恶"],[0,64.131,65.794,"辟邪神雷快耗尽了"],[0,67.051,69.794,"今日怎能葬身于此"],[0,78.351,79.854,"必须得想办法"],[0,79.951,81.574,"冲出此人的神识范围"],[0,82.661,83.764,"纵使燃烧精血"],[0,85.021,86.884,"燃烧精血"],[1,0.281,3.144,"也在所不惜"],[1,5.381,6.261,"什么"],[1,10.171,11.634,"诡异的遁术"],[1,12.011,13.754,"很像魔道的血遁"],[1,14.571,15.794,"百里之外"],[1,15.931,17.554,"瞬息而至"],[1,17.771,19.474,"委实有些惊人了"],[1,56.341,57.284,"一次不行"],[1,57.581,58.564,"再来一次"],[2,7.321,8.544,"又是百里之外"],[2,9.161,10.035,"不对"],[2,10.041,11.144,"这次更远"],[2,11.241,13.384,"马上要超出神识探查范围了"],[2,13.961,16.515,"怎么能让一个元婴初期的小子"],[2,16.521,17.864,"从我手上溜走"],[2,58.051,59.154,"再来一次"],[3,28.461,30.164,"四天四夜了"],[3,30.381,33.204,"已用尽了各种逃命的方法"],[3,33.421,34.524,"法力"],[3,34.581,36.324,"还没耗尽吗"],[3,55.111,56.294,"气息消失了"]];
function showSpeech22(active){
 const now22=z.interval(),node22=$('#speech22');
 const line=active&&subtitles22&&speech22.find(([k,l,r])=>k===z.casts&&l<=now22&&now22<r);
 if(node22.textContent!==(line?line[3]:''))node22.textContent=line?line[3]:'';
 node22.style.opacity=line?smooth(line[1],line[1]+.061,now22)*(1-smooth(line[2]-.084,line[2],now22)):0;
}
function overlay14(t,sign,heat){
 const active=state==='running'||state==='qa',a=z.age(),hint=active&&guide14?z.hint():0;
 $('#wind').style.opacity=0;$('#smoke').style.opacity=active?sat(.37*heat+sign*.22):0;
 $('#veil').style.opacity=.34+.33*z.signal()-.21*z.home();
 let tip=notes15[hint]||'';
 if(touchN&&hint>=5&&hint<=7&&right)tip='松开右侧　再轻触一次';
 let node=$('#tip');if(tip!==node.textContent)node.textContent=tip;
 node.style.opacity=hint?z.hintAlpha17():0;
 node.className=hint>=5&&hint<=7?'blood':hint>=14&&hint<=20?'gold':'';
 showSpeech22(active);
 const ep=z.casts===0?(t-8.25):a-12.8;
 let mark=active&&guide14&&ep>=0&&ep<4.2?['初夜　／　黄龙山','一遁　／　千峰','再遁　／　瀚海','三遁　／　雪关'][z.casts]:'';
 if(active&&guide14&&z.casts===3&&a>58.41)mark='第四日　／　空山';
 $('#mark').textContent=mark;$('#mark').style.opacity=z.casts===3&&a>58.41?smooth(58.41,60,a)*(1-smooth(63.48,65.73,a)):smooth(0,.56,ep)*(1-smooth(z.casts?2.42:1.93,z.casts?3.79:2.56,ep));
 $('#sub').style.opacity=z.cue?smooth(-.042,.197,t-z.due()):0;
 $('#sub').className=z.cue?'red':'';
 $('#sub').textContent=active&&z.cue?'血影遁':'';
}
let turnSign17=1,lean16=0,peek16=0,keys={},left=null,right=null,dx=0,dy=0,stamp=0,lookTouch=false,mouseBack=false;
const panel=$('#panel'),play=$('#start'),again=$('#again'),jump15=$('#jump');
const infoN='你是韩立，仲神师正踏空追来。<br>贴峡飞行，向金光的缺口闪避。<br>三次血影遁，撑到第四次日出。';
const hotkeys14=touchN?'左侧滑动闪避　右侧轻触施术，长按回望　左上暂停游戏':'W A S D 闪避　右键回望　左键施术　Q E 侧望　P 暂停';
function clearN(){flick23=null;side23(null);keys={};lean16=peek16=0;shot=lookTouch=mouseBack=false;dx=dy=0;left=right=null}
const script16=$('#script16'),calm16=$('#calm16'),options16=$('#options16');
const view21=$('#view21');
function shiftView21(){
 wide14=wide14===1?-1:wide14+1;
 optionsUI16();
 if(state==='pause'){placeN();render()}
}
view21.onclick=shiftView21;
function optionsUI16(){
 $('#say22').textContent=subtitles22?'关字幕':'开字幕';
 view21.textContent='视野　'+['近','常','广'][wide14+1];

 script16.textContent=guide14?'隐藏提示':'显示提示';
 calm16.textContent=shake15>.5?'减缓摇镜':'恢复摇镜'
}
$('#say22').onclick=()=>{subtitles22=!subtitles22;optionsUI16()};
script16.onclick=()=>{guide14=!guide14;optionsUI16()};
calm16.onclick=()=>{shake15=shake15>.5?.21:1;optionsUI16()};
function menuN(next){screenUi23(next);sel23('device23').hidden=next!=='menu';
 panel.dataset.mode=next;
 options16.hidden=next!=='pause'||!touchN;optionsUI16();
 state=next;clearN();panel.hidden=false;again.hidden=next!=='pause';jump15.hidden=next!=='pause';
 if(document.pointerLockElement)document.exitPointerLock();
 if(ac)ac.suspend()?.catch(()=>{});
 $('#speech22').textContent=$('#mark').textContent=$('#sub').textContent=$('#tip').textContent='';
 $('#keys').textContent=next==='end'?'':hotkeys14;$('#keys').hidden=next!=='menu';
 $('#chapter').textContent=next==='end'?'第四日　／　空山':next==='pause'?'四夜三遁　／　回看章节':'四夜三遁';
 $('#wind').style.opacity=$('#smoke').style.opacity='0';
 $('h1').textContent=next==='pause'?'暂歇':'神识之外';
 $('p').innerHTML=next==='end'?'群山之间，只剩下风声。<br>这一次，他没有跟来。':next==='pause'?(touchN?'左侧滑动闪避，右侧长按回望，横滑侧望。<br>轻触右侧雷遁，见「血影遁」再轻触。':'鼠标环视，按住右键或空格回望，按住 Q 或 E 侧望。<br>W A S D 闪避，左键雷遁，见「血影遁」再点左键。<br>按 H 开关提示，C 开关字幕，V 切换视野，M 减缓摇镜。'):infoN;
 play.textContent=next==='pause'?'继续':next==='end'?'重游':'入峡';play.disabled=false;
}
function reset15(){
 turnSign17=1;quiet15();z=rules();sx=sy=ax=ay=yaw=pitch=back=beatN=0;last14=-1;drops.fill(0);clearN();
 for(let c of clips)c.when=-60
}
function seek15(n){
 reset15();
 const t=[8.24,62.14,83.74,156.68,233.24,257.04][n-1];
 while(z.t<t-.0001&&!z.done)z.move(min(t-z.t,1/60),z.cue,0,0);
}
function beginN(restart=false){
 if((mobile23&&innerWidth<=innerHeight)||state==='boot'||state==='running')return;
 if(state!=='pause'||restart)reset15();
 clearN();screenUi23('running');sel23('device23').hidden=true;panel.hidden=true;state='running';stamp=performance.now();ensureAudio23();mixN(-.001);
 if(!touchN)try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
}
["夜峡","合扇","分身","风沙","雪岭","空山"].forEach((title,i)=>{
 let b=document.createElement('button');b.textContent=(i+1)+' '+title;b.onclick=()=>{if(state==='pause'){seek15(i+1);beginN()}};jump15.append(b)
});
play.onclick=()=>beginN();again.onclick=()=>beginN(true);
function pauseN(){if(state==='running')menuN('pause')}
addEventListener('blur',pauseN);document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseN()});
addEventListener('resize',()=>{if(mobile23&&innerHeight>=innerWidth)pauseN();if(state!=='boot'){placeN();render()}});
addEventListener('contextmenu',ev=>ev.preventDefault());
addEventListener('keydown',e=>{
 if(e.repeat)return;
 if(e.code==='KeyM'){shake15=shake15===1?.21:1;return}
 if(state==='pause'&&/^Digit[1-6]$/.test(e.code)){seek15(Number(e.code.slice(-1)));beginN();return}
 if(e.code==='Enter'&&e.target?.tagName==='BUTTON'&&!e.target.hidden&&e.target.offsetHeight)return;
 if(e.code==='Enter'&&state!=='running'){e.preventDefault();beginN();return}
 if(e.code==='KeyP'||e.code==='Escape'){if(state==='pause')beginN();else pauseN();return}
 if(e.code==='KeyC'){subtitles22=!subtitles22;optionsUI16();return}
 if(e.code==='KeyH'){guide14=!guide14;return}
 if(e.code==='KeyV'){shiftView21();return}
 if(state==='running')keys[e.code]=1
});addEventListener('keyup',e=>keys[e.code]=0);
document.addEventListener('mousemove',e=>{if(state!=='running'||mouseBack||keys.Space||touchN||z.force()>.04||back>.10||abs(lean16)>.071||z.intro())return;
 yaw=max(-PI,min(PI,yaw-(e.movementX||0)*.003));pitch=max(-.75,min(.75,pitch-(e.movementY||0)*.003))});
canvas.onpointerdown=e=>{
 if(state!=='running')return;
 if(e.pointerType==='mouse'&&(!touchN||e.button!==0))return;
 if(e.cancelable)e.preventDefault();
 try{canvas.setPointerCapture(e.pointerId)}catch(err){}
 if(e.clientX<innerWidth*.137&&e.clientY<innerHeight*.168){pauseN();return}
 if(e.clientX<innerWidth/2){if(!left){flick23=null;left={id:e.pointerId,x:e.clientX,y:e.clientY,down:e.timeStamp};if(guide14)side23(left,e)}}
 else if(!right)right={id:e.pointerId,start:performance.now(),down:e.timeStamp,x:e.clientX,y:e.clientY,moved:false,peek:0}
};
addEventListener('mousedown',e=>{if(!touchN&&!e.sourceCapabilities?.firesTouchEvents&&e.target===canvas&&state==='running'){if(e.button===2)mouseBack=true;if(!e.button)shot=true}});
addEventListener('mouseup',e=>{if(e.button===2)mouseBack=false});
canvas.onpointermove=e=>{
 sideMotion23(e)
 if(left?.id===e.pointerId){
 if(guide14)side23(left,e);let rangeN=Math.max(44,Math.min(119,innerHeight*.158));dx=max(-1,min(1,(e.clientX-left.x)/rangeN));dy=max(-1,min(1,(left.y-e.clientY)/rangeN))
}};
function releaseN(e){
 if(left?.id===e.pointerId){
 if(e.type==='pointerup'&&e.timeStamp-left.down<220&&Math.hypot(dx,dy)>.31)flick23={x:dx,y:dy,t:0};
 side23(null);left=null;dx=dy=0
 }
 if(right?.id===e.pointerId){
  if(e.type==='pointerup'){sideMotion23(e);if(!lookTouch&&!right.moved&&e.timeStamp-right.down<240)shot=true}
  right=null;lookTouch=false
 }
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=releaseN;

function tickN(dt){
 if(right&&performance.now()-right.start>=240)lookTouch=true;
 let look=mouseBack||keys.Space||(lookTouch&&!right?.peek);
 let focus16= look||z.force()>.02||z.intro()?0:(right?.peek||((keys.KeyE||0)-(keys.KeyQ||0)));
 if(back<.001&&z.turnBack()<.001)turnSign17=yaw>.0087||lean16<-.001?-1:1;
 if(abs(lean16)>.97)yaw=pitch=0;lean16+=max(-3.07*dt,min(3.07*dt,focus16-lean16));
 if(back>.999||z.force()>.999||z.intro())yaw=pitch=0;
 back=sat(back+dt*(look?2.78:-2.44));
 let fx23=0,fy23=0;
 if(flick23&&!left){let k=1-smooth(.052,.19,flick23.t);fx23=flick23.x*k;fy23=flick23.y*k;flick23.t+=dt;if(flick23.t>.2)flick23=null}
 ax=damp(ax,max(-1,min(1,dx+fx23+(keys.KeyD||0)-(keys.KeyA||0))),6,dt);
 ay=damp(ay,max(-1,min(1,dy+fy23+(keys.KeyW||0)-(keys.KeyS||0))),6,dt);
 sx=damp(sx,ax*(z.casts?18.3:9.4),3.3,dt);sy=damp(sy,ay*(z.casts?16:8.21),3.7,dt);
 let prev=z.t;z.move(dt,shot,ax,ay);shot=false;mixN(prev);
 if(z.done)menuN('end')
}
function runN(n){
 if(state==='running'){
  budget21(n-stamp);tickN(min(.12,max(0,(n-stamp)*.001)));placeN();render()
 }
 stamp=n;requestAnimationFrame(runN)
}
$('p').innerHTML=infoN;$('#keys').textContent=hotkeys14;
Promise.all([...ready,bodies()]).then(()=>{
 z.t=69.28;z.gap=1.18;back=1;
 placeN();render();menuN('menu');finish23();requestAnimationFrame(runN)
}).catch(e=>{console.warn('游戏初始化中断',e?.name);loadingFail23()})