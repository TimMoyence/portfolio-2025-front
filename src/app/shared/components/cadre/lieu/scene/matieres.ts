import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  ColorManagement,
  DoubleSide,
  FrontSide,
  type IUniform,
  ShaderMaterial,
  type ShaderMaterialParameters,
  type Texture,
  Vector2,
  Vector3,
} from 'three';

ColorManagement.enabled = false;
type Uniformes = Record<string, IUniform>;
type Ambiance = readonly [haut: Color, milieu: Color, horizon: Color, lumieres: number];

const c = (teinte: string): Color => new Color(teinte);

const TEINTES: readonly (readonly [string, string, string, number])[] = [
  ['#071022', '#24385a', '#f2a066', 0.75],
  ['#0a2230', '#3f7180', '#ffdca6', 0.7],
  ['#120f20', '#474277', '#e9c0d0', 0.85],
  ['#0d0705', '#532a18', '#f7b45c', 1],
  ['#04110f', '#1c4d49', '#c5e6cf', 1],
  ['#142743', '#6b83a8', '#f6cdab', 0.4],
  ['#0d1c33', '#43618a', '#f3b790', 0.55],
];

export const AMBIANCES: readonly Ambiance[] = TEINTES.map(([haut, milieu, horizon, lumieres]) => [
  c(haut),
  c(milieu),
  c(horizon),
  lumieres,
]);

export const u = {
  t: { value: 0 },
  haut: { value: AMBIANCES[0][0].clone() },
  mil: { value: AMBIANCES[0][1].clone() },
  hor: { value: AMBIANCES[0][2].clone() },
  allume: { value: 0.75 },
};

const COMMUN = `precision highp float;
uniform float t,allume;uniform vec3 haut,mil,hor;
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.55+ns(p*2.1+7.)*.28+ns(p*4.3+13.)*.17;}
vec3 loin(vec3 col,float d){float f=1.-exp(-max(d-12.,0.)*.0085);return mix(col,mix(mil,hor,.42),f*.92);}
`;
const SOMMET = `varying vec2 vU;varying vec3 vP,vL,vN;varying float vD;
void main(){vU=uv;vL=position;mat4 m=modelMatrix;
#ifdef USE_INSTANCING
m=modelMatrix*instanceMatrix;
#endif
vec4 w=m*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(m)*normal);vec4 q=viewMatrix*w;vD=-q.z;gl_Position=projectionMatrix*q;}`;
const ENTREE = 'varying vec2 vU;varying vec3 vP,vL,vN;varying float vD;';

const matiere = (
  corps: string,
  plus: Uniformes = {},
  options: ShaderMaterialParameters = {},
): ShaderMaterial =>
  new ShaderMaterial({
    uniforms: { ...u, ...plus },
    vertexShader: SOMMET,
    fragmentShader: COMMUN + ENTREE + corps,
    side: DoubleSide,
    ...options,
  });

export const pierre = (teinte: string, { lumiere = 1, joints = 1 } = {}): ShaderMaterial =>
  matiere(
    `uniform vec3 teinte;uniform float lum,joints;void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
vec2 q=vec2(vL.x+vP.z*.7,vL.y);vec3 b=teinte*(.8+.3*fb(q*1.1)+.1*ns(q*9.));
float bas=step(vL.y,5.55),j=smoothstep(.1,.0,abs(fract(vL.y/.62)-.5)*.62-.0)*bas;j=max(j,smoothstep(.045,.0,abs(fract(vL.y/.62+.5)-.5)*.62)*bas);
b*=1.-.42*joints*smoothstep(.05,.0,abs(fract(vL.y/.62+.5)-.5)*.62)*bas;
vec3 am=mix(hor*.34+mil*.3,haut*1.2+mil*.75,n.y*.5+.5)*.62;vec3 so=hor*max(dot(n,normalize(vec3(-.55,.18,-.8))),0.)*.5;
float lx=2.1-abs(vL.x),face=.35+.65*max(-n.x,0.)+.5*max(-n.y,0.);
float bm=exp(-lx*lx*1.5)*exp(-max(vL.y-5.9,0.)*.2)*step(5.8,vL.y)+exp(-lx*lx*1.1)*exp(-vL.y*.34)*.85+exp(-abs(vL.y-14.6)*1.1)*.22;
bm*=1.-smoothstep(15.,16.5,vL.y);
float ao=mix(.34,1.,smoothstep(-.5,.02,vL.z))*(1.-.4*exp(-abs(vL.y-14.1)*2.)*step(vL.y,14.3));
vec3 col=b*(am+so)*ao+b*vec3(1.25,.8,.42)*bm*face*lum*allume*ao*1.25;gl_FragColor=vec4(loin(col,vD),1.);}`,
    { teinte: { value: c(teinte) }, lum: { value: lumiere }, joints: { value: joints } },
  );

export const vitre = (): ShaderMaterial =>
  matiere(`void main(){vec3 n=vec3(-1.,0.,0.),cote=vec3(0.,0.,1.);vec3 v=normalize(vP-cameraPosition);
vec3 r=vec3(dot(v,cote),v.y,max(v.x,.03));r.xy+=vec2(lessThan(abs(r.xy),vec2(1e-4)))*1e-4;
vec3 S=vec3(4.2,vL.y<5.6?5.6:(vL.y<11.?5.2:3.6),4.6);float base=vL.y<5.6?0.:(vL.y<11.?5.7:10.9);
vec2 cel=vec2(floor((vP.z-9.9)/4.2),base);float g=hs(cel+3.1),h=hs(cel.yx+9.7);
vec3 o=vec3(vL.x+2.1,vL.y-base,0.);vec3 lim=(step(0.,r)*S-o)/r;float l=min(lim.x,min(lim.y,lim.z));vec3 p=o+r*l;
vec3 mur=g<.35?vec3(.62,.5,.34):g<.6?vec3(.45,.17,.12):g<.8?vec3(.22,.32,.27):vec3(.55,.45,.38);
if(lim.y<=l)mur=r.y>0.?vec3(.8,.72,.6):vec3(.3,.18,.09);
else{vec2 a=lim.z<=l?p.xy:p.zy;vec2 e=abs(a-vec2(2.1,S.y*.52))-vec2(.55+.3*h,.6);float k=max(e.x,e.y);if(k<0.)mur=mix(vec3(.12,.12,.09),vec3(.5,.45,.36),fb(a*3.+g*9.));else if(k<.08)mur=vec3(.6,.42,.16);if(p.y<.4)mur*=1.25;}
vec3 lampe=vec3(2.1,S.y-1.,2.3);float d=distance(p,lampe);vec3 col=mur*2.7/(1.+d*d*.4)*vec3(1.2,.72,.36);
float rate=length(cross(lampe-o,normalize(r)));col+=vec3(1.,.76,.44)*(smoothstep(.2,.12,rate)*1.6+.1/(.1+rate*rate*5.));
float rid=.7+.3*sin(vL.x*34.+3.*sin(vL.x*5.));col=mix(col,vec3(1.05,.6,.24)*rid,step(.68,fract(g*13.))*.6);
float al=step(vL.y<5.6?.1:.26,h);col*=al*mix(.35,1.05,allume);
float mx=min(abs(vL.x),abs(abs(vL.x)-.62)),my=abs(fract(vL.y/.82)-.5)*.82;float bois=max(smoothstep(.045,.02,mx),smoothstep(.04,.015,abs(my-.41)));
vec3 ref=reflect(v,n);vec3 ci=mix(hor*.75,mil*.7,smoothstep(0.,.4,ref.y));float fr=.16+.84*pow(1.-clamp(abs(v.x),0.,1.),4.);
col=mix(col,ci,fr*.62);col=mix(col,vec3(.3,.29,.27)*(mil*.5+hor*.3),bois*.9);gl_FragColor=vec4(loin(col,vD),1.);}`);

export const uni = (teinte: string, eclat = 0): ShaderMaterial =>
  matiere(
    'uniform vec3 teinte;uniform float eclat;void main(){vec3 n=normalize(vN);vec3 col=teinte*(mix(hor*.4,haut*1.3+mil*.6,n.y*.5+.5)+hor*max(dot(n,normalize(vec3(-.4,.2,-.9))),0.)*.6);col=mix(col,vec3(1.35,1.02,.62),eclat*mix(.35,1.,allume));gl_FragColor=vec4(loin(col,vD*(1.-eclat*.6)),1.);}',
    { teinte: { value: c(teinte) }, eclat: { value: eclat } },
  );

export const tram = (longueur: number, voitures: number, soufflet: number): ShaderMaterial =>
  matiere(
    `uniform vec3 plan;void main(){float y=vL.y,x=vL.x,bout=plan.x*.5-abs(vL.z);vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 v=normalize(vP-cameraPosition);
float pas=plan.x/plan.y,s=mod(vL.z+plan.x*.5,pas)-pas*.5,joint=pas*.5-abs(s);float aux=step(joint,plan.z*.5)*step(2.8,bout);
float w=fwidth(y)+.004,wz=fwidth(vL.z)+.006;vec3 ciel=mix(hor*.9,mil*.85,smoothstep(0.,.55,reflect(v,n).y));
vec3 am=mix(hor*.36+mil*.3,haut*.9+mil*.75,n.y*.5+.5);vec3 caisse=vec3(.72,.77,.82)*(am+hor*max(dot(n,normalize(vec3(-.55,.18,-.8))),0.)*.45);
caisse+=vec3(1.2,.78,.42)*.13*allume*max(-n.x,0.)*exp(-y*.35);caisse=mix(caisse,ciel,.1+.35*pow(1.-abs(dot(v,n)),4.));
float porte=smoothstep(.72+wz,.72,abs(abs(s)-1.9))*step(3.2,bout);float bas=mix(1.16,.42,porte);
float cote=smoothstep(bas-w,bas+w,y)*smoothstep(2.86+w,2.86-w,y)*step(2.5,bout);float nez=step(bout,2.5)*smoothstep(1.32-w,1.32+w,y)*smoothstep(3.06+w,3.06-w,y);
float montant=smoothstep(.03+wz,.03,abs(abs(abs(s)-1.9)-.72))+smoothstep(.018+wz,.018,abs(abs(s)-1.9))*porte;montant=max(montant,smoothstep(.02+wz,.02,abs(s))*step(3.2,bout));
float cel=floor((vL.z+plan.x*.5)/.8),as=hs(vec2(cel,3.7));float dossier=step(abs(fract((vL.z+plan.x*.5)/.8)-.5),.24)*step(y,1.62)*(1.-porte);
float tete=smoothstep(.13,.1,length(vec2((fract((vL.z+plan.x*.5)/.8)-.5)*.8,y-1.78)))*step(.52,as)*(1.-porte);
vec3 dedans=mix(vec3(.62,.5,.36),vec3(1.18,1.02,.78),smoothstep(1.2,2.75,y));dedans=mix(dedans,vec3(1.5,1.36,1.12),smoothstep(2.6,2.66,y)*smoothstep(2.76,2.72,y));
dedans=mix(dedans,vec3(.1,.16,.2),dossier*.85);dedans=mix(dedans,vec3(.09,.07,.07),tete*.9);dedans*=vec3(1.08,.9,.66)*mix(.45,1.,allume);
float fr=.08+.92*pow(1.-clamp(abs(dot(v,n)),0.,1.),4.);vec3 verre=mix(dedans,ciel,clamp(fr+.06,0.,.8));float cadre=1.-smoothstep(bas+.05,bas+.05+w,y)*smoothstep(2.74+w,2.74,y);verre=mix(verre,vec3(.03,.035,.045)+ciel*.12,clamp(max(montant,cadre),0.,1.));
vec3 pare=mix(vec3(.05,.06,.075)+vec3(.35,.26,.15)*allume*smoothstep(2.,1.4,y)*.35,ciel,.2+fr*.6);
vec2 led=vec2(x*17.,y*17.);float girouette=step(abs(x),.46)*step(2.72,y)*step(y,2.96);pare=mix(pare,vec3(.02),girouette*.8);
pare+=vec3(1.4,.82,.22)*girouette*step(.42,hs(floor(led)))*smoothstep(.45,.25,length(fract(led)-.5))*step(2.77,y)*step(y,2.92);
vec3 col=mix(caisse,verre,cote);col=mix(col,pare,nez);
col=mix(col,vec3(.05,.055,.065)*(1.+ciel),smoothstep(.44+w,.44,y));col=mix(col,vec3(.47,.075,.12)*(am+.35),smoothstep(.05+w,.05,abs(y-.98))*step(2.4,bout)*(1.-porte));
col=mix(col,vec3(.05)*(.6+.5*sin(vL.z*70.)),aux);
float phare=smoothstep(.15,.1,length(vec2((abs(x)-.5)*.62,y-.86)))*step(bout,1.9);vec3 feu=vL.z>0.?vec3(1.7,1.55,1.25):vec3(1.3,.08,.05);col=mix(col,feu,phare);
gl_FragColor=vec4(loin(col,vD),1.);}`,
    { plan: { value: new Vector3(longueur, voitures, soufflet) } },
  );

export const cielMat = (): ShaderMaterial =>
  new ShaderMaterial({
    uniforms: u,
    depthWrite: false,
    side: DoubleSide,
    vertexShader:
      'varying vec3 vR;void main(){vR=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      COMMUN +
      `varying vec3 vR;void main(){vec3 d=normalize(vR);float y=max(d.y,0.);
vec3 col=mix(hor,mil,smoothstep(-.02,.19,y));col=mix(col,haut,smoothstep(.08,.55,y));
float s=max(dot(d,normalize(vec3(-.32,.03,-1.))),0.);col+=hor*(pow(s,26.)*.34+pow(s,5.)*.1);
vec2 q=d.xz/(y+.09);float n=fb(vec2(q.x*.42,q.y*1.5)+vec2(t*.012,0.)),n2=fb(vec2(q.x*1.1,q.y*3.1)-vec2(t*.02,3.));
float b=smoothstep(.44,.84,n*.8+n2*.24)*smoothstep(.015,.1,y)*(1.-smoothstep(.2,.65,y));
vec3 nu=mix(mix(haut,mil,.35),hor*1.04,clamp(.34+.45*s+.5*(n2-.4),0.,1.));col=mix(col,nu,b*.58);
col+=(hs(gl_FragCoord.xy+fract(t))-.5)*.018;gl_FragColor=vec4(col,1.);}`,
  });

export const villeMat = (m: Texture): ShaderMaterial =>
  matiere(
    `uniform sampler2D m;void main(){float a=texture2D(m,vU).a*smoothstep(0.,.04,vU.x)*smoothstep(1.,.96,vU.x);if(a<.01)discard;
vec3 col=mix(mix(haut,mil,.5),hor,.24*(1.-vU.y));vec2 g=vU*vec2(420.,30.);vec2 f=abs(fract(g)-.5);float k=step(.83,hs(floor(g)))*step(vU.y,.32)*step(max(f.x,f.y),.32);
col+=vec3(1.,.66,.32)*k*allume*.8*(.8+.2*sin(t*.7+hs(floor(g))*40.));gl_FragColor=vec4(col,a);}`,
    { m: { value: m } },
    { transparent: true, depthWrite: false },
  );

export const ecranMat = (w: number, h: number, bord: number): ShaderMaterial =>
  matiere(
    `uniform sampler2D m;uniform vec2 taille;uniform float bord,on;void main(){if(vP.y<0.)discard;vec2 p=(vU-.5)*taille,q=abs(p)-taille*.5+bord*1.9;float r=length(max(q,0.))+min(max(q.x,q.y),0.)-bord*1.9;float w=fwidth(r),a=1.-smoothstep(-w,w,r);
vec2 i=(p/(taille-bord*2.))+.5;vec3 col=mix(mil*.3,texture2D(m,i).rgb*.95,on);float e=smoothstep(-bord-w,-bord+w,r);
vec3 al=vec3(.03,.035,.045)+hor*.2*smoothstep(.2,1.,vU.y)+hor*.5*smoothstep(-bord*.28,0.,r)*smoothstep(.3,1.,vU.y);col=mix(col,al,e);
float mouille=smoothstep(.5,0.,vP.y);col*=1.-.16*mouille;col+=hor*.035*smoothstep(.55,.6,fract((vU.x+vU.y*.5)*.8))*(1.-e);
a*=smoothstep(1.2,4.,vD);gl_FragColor=vec4(loin(col,vD-6.),a);}`,
    {
      m: { value: null },
      taille: { value: new Vector2(w, h) },
      bord: { value: bord },
      on: { value: 0 },
    },
    { transparent: true },
  );

export const feuilleMat = (m: Texture, w: number, h: number): ShaderMaterial =>
  matiere(
    `uniform sampler2D m;uniform vec2 taille;uniform float elu;void main(){if(vP.y<0.)discard;vec2 p=(vU-.5)*taille,q=abs(p)-taille*.5+.04;float r=length(max(q,0.))+min(max(q.x,q.y),0.)-.04,w=fwidth(r),a=1.-smoothstep(-w,w,r);
vec3 pa=vec3(.95,.93,.88)*(.95+.07*fb(vU*vec2(60.,80.)));vec4 e=texture2D(m,vU);vec3 col=mix(pa,e.rgb,e.a);col*=mix(vec3(.84,.86,.92),vec3(1.06,1.02,.94),.35+.65*elu);col*=.93+.07*smoothstep(0.,.5,vU.x);
a*=smoothstep(1.2,4.,vD);gl_FragColor=vec4(loin(col,vD-8.),a);}`,
    { m: { value: m }, taille: { value: new Vector2(w, h) }, elu: { value: 0 } },
    { transparent: true },
  );

export const motMat = (m: Texture): ShaderMaterial =>
  matiere(
    'uniform sampler2D m;void main(){if(vP.y<0.)discard;float a=texture2D(m,vU).a*smoothstep(1.5,6.,vD);if(a<.004)discard;vec3 col=mix(vec3(1.),hor,.06+.36*(1.-vU.y));gl_FragColor=vec4(col,a);}',
    { m: { value: m } },
    { transparent: true, depthWrite: false },
  );

export const haloMat = (): ShaderMaterial =>
  matiere(
    'void main(){float r=length(vU-.5)*2.;float a=pow(max(1.-r,0.),3.)*.75+smoothstep(.16,.05,r)*.6;gl_FragColor=vec4(vec3(1.2,.8,.42)*a*mix(.3,1.,allume)*exp(-vD*.006),1.);}',
    {},
    { transparent: true, depthWrite: false, blending: AdditiveBlending },
  );

export const brumeMat = (graine: number): ShaderMaterial =>
  matiere(
    `uniform float dense,graine;void main(){float n=fb(vec2(vP.x*.16+t*.09+graine*7.,vU.y*1.6-t*.05+graine));float a=smoothstep(.3,.85,n)*smoothstep(0.,.16,vU.y)*pow(1.-vU.y,1.6)*smoothstep(0.,.2,vU.x)*smoothstep(1.,.8,vU.x);a*=dense*smoothstep(1.,7.,vD);gl_FragColor=vec4(mix(mil,hor,.62)*1.05,a);}`,
    { dense: { value: 0 }, graine: { value: graine } },
    { transparent: true, depthWrite: false },
  );

export const oiseauMat = (): ShaderMaterial =>
  new ShaderMaterial({
    uniforms: u,
    side: DoubleSide,
    vertexShader:
      'uniform float t;attribute float ph;void main(){vec3 p=position;p.y+=abs(p.x)*sin(t*7.+ph)*.9;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);}',
    fragmentShader: COMMUN + 'void main(){gl_FragColor=vec4(mix(haut,mil,.35),1.);}',
  });

export const eauMat = (
  refl: Texture,
  res: Vector2,
  gouttes: readonly Vector3[],
  quai: number,
): ShaderMaterial =>
  matiere(
    `uniform sampler2D refl;uniform vec2 res;uniform vec3 g[14];uniform float quai;
float hh(vec2 p){return fb(p*vec2(.85,1.5)+vec2(t*.1,t*.16))*.62+ns(p*vec2(3.,5.2)-vec2(t*.22,t*.3))*.12;}
void main(){vec2 p=vP.xz;float d=length(vP-cameraPosition),e=.04+d*.004,sol=smoothstep(quai-.06,quai+.06,p.x);float h=hh(p);vec2 n=vec2(hh(p+vec2(e,0.))-h,hh(p+vec2(0.,e))-h)/e;n*=.6/(1.+d*.05);
for(int i=0;i<14;i++){float a=t-g[i].z;if(a>0.&&a<4.){vec2 v=p-g[i].xy;float l=length(v)+.001,r=l-a*1.5;n+=v/l*sin(r*11.)*exp(-r*r*7.)*exp(-a*1.5)*.6;}}
vec2 s=gl_FragCoord.xy/res;s.y=1.-s.y;float k=1./(1.+d*.035);
vec2 sl=abs(fract(p/vec2(1.5,1.))-.5);float joint=smoothstep(.485,.497,max(sl.x,sl.y)),grain=fb(p*3.)+.3*hs(floor(p/vec2(1.5,1.)));float flaque=smoothstep(.42,.62,fb(p*.33+4.));
n=mix(n,vec2(grain-.5,fb(p*5.)-.5)*.22*(1.-flaque*.8),sol);vec2 o=n*vec2(.034,-.06)*k;float lod=sol*mix(3.2,1.2,flaque);
vec3 col=textureLod(refl,s+o,lod).rgb*.46+textureLod(refl,s+o*1.7-vec2(0.,.004+.012*sol),lod).rgb*.3+textureLod(refl,s+o*.5+vec2(0.,.004+.012*sol),lod).rgb*.24;
float co=normalize(cameraPosition-vP).y,f=mix(.34,1.,pow(1.-clamp(co,0.,1.),2.6));
vec3 dalle=vec3(.3,.31,.33)*(.6+.6*grain)*(1.-.55*joint)*(mil*.8+haut+hor*.12);
float ld=(fract(p.y/11.+.5)-.5)*11.,lx=p.x-(quai+2.2);float nappe=exp(-(ld*ld+lx*lx)*.11);dalle+=vec3(.95,.6,.3)*nappe*.5*allume*(.6+.5*grain)*sol;
vec3 fond=mix(haut*.55+dalle*.2*exp(-d*.09)*(1.-joint),dalle,sol);col=mix(fond,col,f*mix(.93,mix(.34,.72,flaque),sol));
col+=hor*pow(max(-n.y*1.4+n.x*.5,0.),3.)*.14*k*(1.-sol);col=mix(col,loin(col,d),.35*smoothstep(40.,150.,d));col+=(hs(gl_FragCoord.xy+fract(t))-.5)*.018;gl_FragColor=vec4(col,1.);}`,
    { refl: { value: refl }, res: { value: res }, g: { value: gouttes }, quai: { value: quai } },
    { side: FrontSide },
  );

export const texteEnTexture = (
  dessiner: (pinceau: CanvasRenderingContext2D, toile: HTMLCanvasElement) => void,
  largeur: number,
  hauteur: number,
): CanvasTexture => {
  const toile = document.createElement('canvas');
  toile.width = largeur;
  toile.height = hauteur;
  const pinceau = toile.getContext('2d');
  if (pinceau) dessiner(pinceau, toile);
  const texture = new CanvasTexture(toile);
  texture.anisotropy = 8;
  return texture;
};
