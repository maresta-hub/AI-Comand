// Distances are measured in outer-core radii. Both passes use exactly the same flow.
export const fieldMath = /* glsl */ `
uniform float uTime, uPhase, uPulse, uBass, uAir, uListen, uThink, uTalk;
uniform vec2 uExtent, uPointer;
uniform float uImpact, uEnergy, uWave, uWarp, uBloom, uViolet, uDensity, uScale;
uniform vec4 uTrail;
const float PI = 3.14159265;
const float TAU = 6.28318531;
float sq(float x) { return x*x; }
float bell(float x) { return exp2(-x*x); }
mat2 spin(float a) { float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
float hash(vec2 p) {
  vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
  p3+=dot(p3, p3.yzx+19.19);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
    mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float fbm(vec2 p) {
  mat2 m=mat2(1.54,1.28,-1.28,1.54);
  float n=.54*noise(p); p=m*p+12.42;
  n+=.265*noise(p); p=m*p+4.731;
  n+=.13*noise(p); p=m*p-8.52;
  n+=.065*noise(p);
  return n-.5;
}
float breath(){
  float inhale=.012*sin(.98*uTime)+uListen*(.044+.026*sin(2.95*uTime));
  return 1.+inhale+.042*uBass+.025*uPulse-.084*uThink+.009*uImpact;
}
float envelope(float x) {
  float f=smoothstep(.5,max(1.8,uExtent.x),x);
  vec4 t=uTrail;
  return mix(mix(t.x,t.y,smoothstep(.0,.32,f)),
    mix(t.z,t.w,smoothstep(.63,1.,f)),smoothstep(.31,.65,f));
}
vec3 grade(vec3 color){
  // Keep the spectral range in cyan, blue and violet.
  color.r *= mix(1.,uViolet,smoothstep(.07,.32,color.b-color.g));
  return color*uEnergy;
}
// The same continuous streamlines drive the glowing ribbons and the 3D point field.
// Each flow forks at the shoulders and passes above or below the protected iris.
float mantleRadius(float layer){
  return (layer<.5?.488:(layer<1.5?.695:.847))*breath();
}
float mantleHeight(float x, float layer){
  float radius=mantleRadius(layer);
  float u=x/radius, u2=u*u;
  return radius*exp(-u2*(.425+.15*u2+.54*u2*u2));
}
float spread(float x) {
  return (.046+.098*sq(sin(3.8*x-.55*uPhase))+.046*sq(sin(6.05*x+.43*uPhase)))
       *(.77+.37*uListen+.33*uPulse)*(.71+.29*uWave);
}
float pathHeight(float sx,float side,float layer) {
  float x=abs(sx);
  float R=mantleRadius(layer);
  float u=x/R;
  float tail=smoothstep(.79,1.85,u);
  float open=.72+.46*uListen-.39*uThink+.13*uTalk;
  float signal=.61*uPulse+.39*envelope(x);
  float amp=(open+(layer<.5 ? 1.74 : .51)*signal*smoothstep(.41,1.07,x))*uWave;
  float a=6.25*x-uPhase+layer*2.1;
  float wave=(.109*sin(a+.61*sin(x*2.6-uPhase*.64))+
             .051*sin(10.6*x-1.45*uPhase+layer*3.2)+
             .054*sin(3.1*x-uPhase*.61+.31*side))*amp;
  float split=.056*sin(7.4*x-.84*uPhase+.73*layer)*side;
  wave+=(.032+.072*(1.-step(.5,layer)))*sin(12.*x-1.9*uPhase+layer)*uAir;
  wave+=.038*sin(8.1*x-1.4*uPhase+uTime*.28+layer)*uListen;
  wave+=.052*uPointer.y*sin(2.3*x+layer*.85);
  // Rounded shoulders bend into the side waves. No branch spans the dark eye.
  float height=mantleHeight(x,layer);
  float eddy=.023*sin(9.4*sx+.68*uPhase+side*2.1+layer)+
             .014*sin(15.3*sx-1.28*uPhase+layer*3.1);
  float crest=height*side*(1.+.038*sin(.43*uPhase+side+layer*2.25));
  float bank=bell((u-.94)/.42)*.039*sin(.7*uPhase+side*1.83+layer*2.6);
  return crest+bank+eddy*(1.-tail)*uWarp+tail*(wave+split);
}
`;

export const quadVertex = /* glsl */ `
varying vec2 vCoord;
void main(){vCoord=position.xy;gl_Position=vec4(position.xy,.999,1.);}
`;

export const plasmaFragment =
  /* glsl */ `
varying vec2 vCoord;
` +
  fieldMath +
  /* glsl */ `
const vec3 blue=vec3(.032,.18,1.);
const vec3 cyan=vec3(.075,.82,1.);
const vec3 violet=vec3(.65,.105,1.);
const vec3 ice=vec3(.52,.94,1.);
float line(float d,float w){return bell(d/max(w,.0007));}

vec3 membrane(vec2 p, float radius, float speed, float scale, vec3 tint, float width, float phase){
  float r=length(p);
  if(abs(r-radius)>.28+width*.55) return vec3(0.);
  vec2 dir=p/max(r,.0001);
  vec2 rot=spin(uPhase*speed+phase)*dir;
  float eddy=fbm(rot*scale + vec2(r*2.6,uTime*.165+phase));
  float offset=radius + width*(.64*eddy+.14*sin(rot.x*5.+rot.y*3.+phase));
  float dist=r-offset;
  if(abs(dist)>.29) return vec3(0.);
  // A curled flow map gives the membrane separate folds, streaks and plasma pockets.
  vec2 uv=rot*(scale*1.42+4.1*dist)+vec2(phase,dist*4.6-uTime*.17);
  float n=fbm(uv+vec2(eddy*2.8,eddy*1.2));
  float warp=fbm(rot*scale*3.3+vec2(3.8*n+dist*11.,eddy+uTime*.24));
  float d=dist+width*(n*.61+warp*.21);
  float mask=.55+.45*sin(7.*rot.x-4.*rot.y+2.3*eddy+phase);
  float plume=bell(d/(width*.64))*(.48+1.6*abs(warp)+.52*n);
  float d2=d+width*(.24+.54*warp+.18*sin(rot.y*11.+uTime*.4));
  float grain=noise(vec2(rot.y*170.+r*130.,rot.x*130.-uTime));
  float folds=.5+.5*sin((d+warp*.018)*319.+n*4.6);
  vec3 c=tint*(plume*(.095+.14*mask)+.25*line(d,.042));
  c+=mix(tint,ice,.39)*(.16+.88*mask)*(.93*line(d,.0055)+.42*line(d,.016));
  c+=tint*(.51*line(d2,.004)+.18*line(d2,.018)+plume*pow(folds,6.)*.32);
  c+=tint*(.81*line(d+.009*warp,.0024)*grain);
  return c*(1.-smoothstep(.20,.29,abs(dist)));
}
vec3 core(vec2 p) {
  float r=length(p);
  vec2 dir=p/max(r,.00001);
  float a=atan(p.y,p.x);
  vec3 col=vec3(0.);
  float t=uPhase;
  // Dark centre and a hot, breathing inner rim.
  float ellipse=.205+.002*sin(4.*a+t*1.2)+.003*sin(a*3.-t*.96)+.011*uPulse;
  float rim=r-ellipse;
  float hot=.65+.34*uThink+.14*uListen+.35*sin(2.*a+.4*t+.5)+.22*cos(5.*a-t);
  float wind=fbm(spin(t*.26)*dir*3.2+vec2(2.*r,uTime*.42));
  float h=rim+.017*wind;
  col+=blue*(1.03*line(h,.088)+.12*line(h,.15))*uBloom;
  col+=cyan*(.22+.20*uThink+.34*uPulse)*line(h,.065)*uBloom;
  // Counter-rotating lenses and a bright twisting band, with an open dark pupil.
  float twist=a*3.+13.*r+t*1.3+2.8*wind;
  col+=mix(blue,cyan,.32)*line(h-.036-.015*sin(twist),.004)*(.38+.52*hot);
  col+=ice*line(h+.016+.006*cos(twist*2.),.0028)*(.44+.36*sin(twist));
  col+=vec3(.09,.18,.94)*line(r-.113-.031*wind,.024)*(.26+.26*cos(twist))*uBloom;
  col+=cyan*(.30+.80*hot)*line(h,.033);
  col+=ice*(.80+hot)*line(h,.0082);
  // A moving caustic rolls across the rim, with a softer reflection opposite it.
  vec2 flare=p-spin(.76+.35*sin(t*.48))*vec2(.212,0.);
  col+=ice*(1.75*bell(length(flare)/.033)+.58*bell(length(flare*vec2(.43,1.))/.018));
  col+=cyan*.24*bell(length(flare)/.094);
  col+=cyan*(.4+.6*hot)*line(h+.014,.0055);
  col+=mix(blue,cyan,.4)*line(h-.028-.02*wind,.006)*.61;
  col+=vec3(.004,.012,.095)*bell(r/.18);
  vec2 uv=spin(-.36*t)*p;
  float ripple=fbm(uv*11.+uTime*.12);
  col+=blue*max(.0,ripple+.09)*.38*line(r-.125,.085);
  // The outer shell is a thin blue lens with grazing reflections near its edge.
  // The luminous filaments inside it are the incoming and outgoing streams.
  col+=.34*membrane(p,.313,-.29,3.1,vec3(.08,.41,1.),.122,2.7);
  col+=.27*membrane(p,.603,.172,2.83,mix(blue,cyan,.17),.212,1.6);
  col+=.32*membrane(p,.793,-.125,3.12,mix(blue,violet,.36),.141,.1);
  col+=.49*membrane(p,.969,.104,3.1,mix(blue,violet,.19),.096,3.75);
  float corona=r-.995-.007*sin(3.*a-.17*t)-.014*wind;
  float shimmer=.54+.46*cos(3.*a+uPhase*.28);
  col+=mix(blue,violet,.26)*(.44+.61*shimmer)*(.66*line(corona,.019)+.33*line(corona,.055));
  col+=vec3(.47,.64,1.)*(.20+.57*shimmer)*line(corona,.004);
  col+=blue*.42*line(corona+.036,.006)*(.62+.36*sin(a*7.+t*.42));
  // Splitting tendrils and translucent orbital boundaries.
  float cloud=fbm((spin(-.09*t)*p)*4.+vec2(wind*2.,t*.07));
  float dust=fbm(p*11.+cloud*4.6+wind*2.-uTime*.16);
  float density=bell((r-.695)/.46)*smoothstep(.18,.46,r);
  float strand=sin(r*64.+cloud*13.+5.*dust-.65*uPhase);
  col+=mix(violet,blue,.55+.43*sin(a*3.+.3*t))*
       density*(.128+.32*abs(dust))*(.46+.45*strand+.52*cloud);
  col+=vec3(.17,.26,.95)*density*(.05+max(0.,dust+.18))*.34;
  float orbit=fract(r*3.76+.13*t);
  col+=blue*.11*line(orbit-.5,.03)*density;
  float flash=pow(max(0.,cos(3.*a+1.18*t+8.*r)),12.);
  col+=cyan*.45*flash*density*line(strand-.41,.24);
  col+=mix(cyan,violet,.52)*density*line(strand+.7,.12)*(.10+.28*flash);
  // Fine caustic arcs sweep over opposite faces of the sphere.
  for(int orbitIndex=0;orbitIndex<3;orbitIndex++){
    float j=float(orbitIndex);
    float theta=a+t*(.37+j*.12)*(orbitIndex==1?-1.:1.)+j*2.0944;
    float r0=.384+.236*j+.038*sin(2.*theta)+.014*wind;
    float cusp=pow(.5+.5*cos(theta),9.);
    col+=mix(cyan,violet,j*.42)*cusp*(.61*line(r-r0,.0032)+.22*line(r-r0,.025))*uBloom;
    col+=mix(cyan,ice,.54)*line(r-r0,.006)*pow(.5+.5*cos(theta+.45),128.);
  }
  float inward=fract(2.7*r+.91*uTime);
  col+=uThink*mix(blue,violet,.38)*line(inward-.43,.055)*density*(.72+.28*sin(a*6.+t));
  col+=uListen*cyan*(.42+.35*sin(2.95*uTime))*line(r-.913-.016*wind,.043);
  return col;
}
vec3 currents(vec2 p){
  float x=abs(p.x), y=p.y, r=length(p);
  float iris=smoothstep(.224,.38,r/breath());
  float fan=smoothstep(.6,1.5,x);
  float junction=bell((x-.86)/.34);
  vec2 q=vec2(x-uPhase*.27,y);
  float warp=fbm(q*3.8+vec2(.0,uTime*.24));
  float curls=fbm(q*vec2(7.,6.8)+warp*2.4-uTime*.15);
  float detail=fbm(q*vec2(14.,13.)+2.8*curls+uTime*.15);
  float w=spread(x);
  vec3 col=vec3(0.);
  // A separate pair of paths per layer. The larger loops wrap the smaller ones.
  for(int k=0;k<3;k++){
    float j=float(k);
    float R=mantleRadius(j);
    float flank=bell((x/R-.8)/.38);
    float crown=1.-smoothstep(.50,1.73,x/R);
    float thickness=(.058+.041*flank+.026*junction)*(1.-fan)+w*fan;
    float lift=((.069+.023*flank+.067*fan)*warp+(.066+.017*junction)*curls+.038*detail)*uWarp;
    for(int branch=0;branch<2;branch++){
      float side=branch==0?1.:-1.;
      float path=pathHeight(p.x,side,j);
      float dy=(y-path)/(1.+flank*.59);
      float ripples=sin(p.x*16.+side*2.6-uPhase*.6+warp*3.2+j*2.8);
      float d=dy+lift*(.70+.31*side)+(.010+.005*j)*ripples*side;
      float hue=.48+.46*sin(j*2.5+side*1.2+6.*p.x-1.4*y-.49*uPhase+1.5*curls);
      vec3 tint=k==0 ? mix(blue,cyan,.43+.36*hue)
                 : (k==1 ? mix(blue,violet,.28+.49*hue) : mix(blue,cyan,.05+.33*hue));
      float power=(k==0?1.00:(k==1?.77:.41))*
        (.58+.49*hue+.16*junction+.48*uPulse*(k==0?1.:.41))*(.95-.25*fan);
      float thread=sin(224.*d+8.*detail+4.*warp+side*.74);
      float split=d+(.032+.032*detail+.019*ripples)*side;
      vec3 energy=tint*(.235*line(d,thickness*1.25)+.32*line(d,.031)+
                    .41*line(split,.009)+.24*line(d-.052*side,.004)*hue);
      energy+=mix(tint,ice,.32)*(.74*line(d,.006)+.41*line(d+.022*curls,.003));
      energy+=tint*(.3+.38*hue)*pow(.5+.5*thread,5.)*line(d,thickness*.76);
      energy+=tint*.14*line(d,.146)*(.35+crown);
      float drive=(.68*uPulse+.32*envelope(x));
      float packet=pow(.5+.5*cos(5.2*x-2.06*uPhase+1.9*j+side*.43),5.);
      energy+=mix(tint,ice,.48)*line(d,.009)*packet*(.3+drive*.74);
      energy+=tint*line(d,.081)*(.17+.35*drive)*packet*uBloom;
      if(k==0) {
        energy+=cyan*(.19+.71*drive)*line(d,.018);
        energy+=ice*drive*line(d,.005)*.92;
      }
      col+=power*energy;
    }
  }
  // Caustics sit where the split streams meet the luminous shell.
  vec2 knot=vec2((x-.92)*.72,y-.62*pathHeight(p.x,1.,0.));
  col+=mix(blue,violet,.42)*(.25+.11*warp)*bell(length(knot)/.23);
  col+=blue*(.084+.14*abs(curls))*bell(y/.39)*smoothstep(.4,1.,x);
  return col*iris;
}
void main(){
  vec2 p=vCoord*uExtent;
  p-=uPointer*.022;
  p*=1.+.018*uImpact*bell((length(p)-.52)/.4);
  float r=length(p);
  vec2 unit=p/max(.001,r);
  vec3 col=vec3(.0019,.006,.024);
  col+=vec3(.008,.017,.077)*bell(r/1.38);
  float radial=pow(max(0.,noise(unit*164.+uTime*.09)),4.);
  col+=blue*(.018+.11*radial)*bell((r-.77)/.54);
  vec2 b=p/breath();
  if(r<1.53) col+=core(b)*(1.+.34*uPulse+.19*uThink)*(1.-smoothstep(1.16,1.53,r));
  if(abs(p.y)<1.16 && (r<1.32 || abs(p.y)<.83)) {
    float bound=mix(1.16,.82,smoothstep(1.04,1.30,r));
    col+=currents(p)*(1.-smoothstep(bound-.21,bound,abs(p.y)));
  }
  // Very fine instrumentation arcs are independent of the turbulent plasma.
  float a=atan(b.y,b.x);
  float arc=smoothstep(-.24,.79,sin(a*3.+uPhase*.23));
  float ringR=length(b);
  col+=mix(blue,cyan,.47)*arc*(.55*line(ringR-1.102,.0032)+.22*line(ringR-1.122,.0024));
  col+=violet*.30*line(r-1.315,.003)*smoothstep(.0,.43,sin(4.*a-uTime*.16));
  col+=blue*.16*line(r-1.33,.0022);
  col+=vec3(.012,.019,.038)*bell((r-1.27)/.15);
  float distanceToPulse=r-(.21+1.24*(1.-uImpact));
  col+=cyan*sq(uImpact)*(.57*line(distanceToPulse,.011)+.32*line(distanceToPulse,.046));
  float halo=bell((r-.87)/.29);
  col+=uBloom*(violet*.072*halo*sq(sin(a*2.+.4*uPhase))+blue*.075*halo);
  col=grade(col);
  float grain=hash(gl_FragCoord.xy)-.5;
  col=1.-exp(-col*vec3(1.06,1.08,1.16));
  col+=grain*.013;
  gl_FragColor=vec4(max(vec3(0.),col),1.);
}
`;
