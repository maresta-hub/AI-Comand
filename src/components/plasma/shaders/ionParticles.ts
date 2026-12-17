import { fieldMath } from "./continuum";

export const particleVertex =
  fieldMath +
  /* glsl */ `
attribute vec4 seed;
varying vec3 color;
varying float intensity;
uniform float uPixel;
void main(){
  if (hash(seed.xy+seed.zw) > uDensity) {
    gl_Position=vec4(3.,3.,3.,1.); gl_PointSize=1.; intensity=0.; color=vec3(0.); return;
  }
  float a=seed.x, b=seed.y, k=seed.z, h=seed.w;
  vec3 p=vec3(0.);
  float phase=uPhase;
  float t=uTime;
  float s=0.;
  float light=.0;
  vec3 c=vec3(.19,.68,1.);
  if(position.x<.5){
    // A three-dimensional shell: each point moves in its own tilted orbital plane.
    float latitude=(b*2.-1.);
    float az=a*TAU+phase*(.072+.108*h);
    p=vec3(sqrt(1.-latitude*latitude)*vec2(cos(az),sin(az)),latitude);
    p.yz=spin(.33*t*.34)*p.yz;
    float radius=mix(.35,1.035,pow(k,.57));
    radius+=.032*sin(az*6.+t*1.22+latitude*4.)+.023*cos(az*11.-t*.63);
    radius=mix(radius,.28+.7*fract(k-t*.37),uThink*.85);
    p*=radius*breath();
    p.xy*=3.95/(4.23-p.z*.78);
    light=(.06+.34*h)*(.63+.29*p.z)*smoothstep(.2,.43,length(p.xy));
    c=mix(vec3(.23,.26,1.),vec3(.22,.83,1.),h);
    s=.76+1.65*pow(h,5.);
    light*=1.25+uThink*1.7+.66*uListen;
  }else if(position.x<1.5){
    // Two counter-propagating point lattices with a smooth depth gradient.
    float j=floor(k*3.);
    float side=h>.5?1.:-1.;
    float width=max(3.3,uExtent.x+1.);
    float x=mod(a*width+phase*(.175+.025*j),width);
    float branch=fract(k*3.)>.5?1.:-1.;
    float y=pathHeight(x*side,branch,j);
    float line=b*2.-1.;
    float z=sin(x*3.6-phase+j*2.+line*2.4+branch*.62);
    float fan=smoothstep(.38,1.0,x);
    y+=line*mix(.050,.082+spread(x),fan)*(.74+z*.41);
    y+=.038*sin(x*6.-phase*.58+line*3.+j*.64)*(.42+.58*fan);
    p=vec3(x*side,y,z*.34);
    float h2=hash(vec2(b,k));
    s=.94+1.34*h2+.18*z;
    light=(.23+.68*h2)*(.52+.48*fan)*(1.-.86*abs(line))*(.71+.42*uPulse);
    light*=smoothstep(.25,.42,length(p.xy))*smoothstep(0.,.085,x);
    c=mix(vec3(.43,.23,1.),vec3(.13,.87,1.),j==0.?1.:.24);
  }else if(position.x<2.5){
    // Remote stars and motes in the dark, open space.
    p.xy=(vec2(a,b)*2.-1.)*uExtent;
    p.xy+=.037*vec2(sin(t*.23+k*75.),cos(t*.16+h*50.));
    p.z=k;
    s=1.+pow(h,10.)*2.6;
    light=(.13+.62*pow(k,6.))*(.66+.34*sin(t*(.28+k)+a*36.));
    c=mix(vec3(.42,.49,1.),vec3(.5,.88,1.),k);
  }else{
    float l=floor(4.*b);
    float ang=a*TAU+phase*(l==1.?-.4:.3)+l;
    float radius=(.41+.215*l+.012*sin(ang*7.+t*.42)+.012*(k-.5))*breath();
    p=vec3(radius*cos(ang),radius*sin(ang),0.);
    p.yz=spin(.14+.18*l)*p.yz;
    p.xz=spin(.36*sin(l+phase*.13))*p.xz;
    p.xy=spin(l*1.98+.13*phase)*p.xy;
    s=.92+1.51*h;
    light=(.12+.42*pow(sin(a*PI),8.))*(.38+k)*(.9+.4*uPulse);
    c=mix(vec3(.33,.27,1.),vec3(.45,.93,1.),h);
  }
  p.xy+=uPointer*(.022+p.z*.034);
  color=grade(c);
  intensity=light*(1.+.35*uPulse+.12*uImpact);
  gl_Position=vec4(p.xy/uExtent,clamp(p.z*.3,-.9,.9),1.);
  gl_PointSize=clamp(s*uPixel,1.,6.);
}
`;
export const particleFragment = /* glsl */ `
varying vec3 color;
varying float intensity;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float power=1.-smoothstep(.08,1.,length(p));
  gl_FragColor=vec4(color,power*intensity);
}`;
