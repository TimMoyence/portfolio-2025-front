import type { Boite } from '../formes';
import { GENRES, TEINTES, type Marque, type Palette } from './marques';

export interface Vue {
  readonly largeur: number;
  readonly hauteur: number;
  readonly densite: number;
}

export interface Carte {
  readonly toile: HTMLCanvasElement;
  readonly preparer: (vue: Vue, marques: readonly Marque[], textes: readonly Boite[]) => void;
  readonly peindre: (palette: Palette) => void;
  readonly liberer: () => void;
}

export const PORTEE_DU_VOILE = 22;
const VOILE_DU_TEXTE = 0.16;
const NOMBRES_PAR_MARQUE = 10;
const NOMBRES_PAR_TEXTE = 4;

const COIN = `
vec4 poser(vec2 place, vec2 ecran) {
  return vec4(place.x / ecran.x * 2. - 1., 1. - place.y / ecran.y * 2., 0., 1.);
}
vec2 coin() { return vec2(gl_VertexID & 1, gl_VertexID >> 1); }
`;

const SOMMETS_DU_VOILE = `#version 300 es
layout(location = 0) in vec4 boite;
uniform vec2 ecran;
out vec2 ecart;
flat out vec2 demi;
${COIN}
void main() {
  demi = boite.zw * .5;
  ecart = (coin() * 2. - 1.) * (demi + ${PORTEE_DU_VOILE + 1}.);
  gl_Position = poser(boite.xy + demi + ecart, ecran);
}`;

const FRAGMENTS_DU_VOILE = `#version 300 es
precision highp float;
in vec2 ecart;
flat in vec2 demi;
out vec4 sortie;
void main() {
  float distance = length(max(abs(ecart) - demi, 0.));
  sortie = vec4(mix(${VOILE_DU_TEXTE}, 1., smoothstep(0., ${PORTEE_DU_VOILE}., distance)));
}`;

const SOMMETS_DE_LA_SCENE = `#version 300 es
layout(location = 0) in vec4 axe;
layout(location = 1) in vec4 trace;
layout(location = 2) in vec2 encre;
uniform vec2 ecran;
uniform vec4 palette[${TEINTES.length}];
out vec2 ici;
flat out vec4 forme;
flat out vec4 couleur;
flat out float longueur;
${COIN}
void main() {
  vec2 elan = axe.zw - axe.xy;
  longueur = length(elan);
  vec2 sens = longueur > 0. ? elan / longueur : vec2(1., 0.);
  float bord = trace.x + 1.;
  ici = mix(vec2(-bord), vec2(longueur + bord, bord), coin());
  forme = vec4(trace.x, trace.y, trace.z, encre.y);
  couleur = palette[int(encre.x)];
  gl_Position = poser(axe.xy + sens * ici.x + vec2(-sens.y, sens.x) * ici.y, ecran);
}`;

const FRAGMENTS_DE_LA_SCENE = `#version 300 es
precision highp float;
in vec2 ici;
flat in vec4 forme;
flat in vec4 couleur;
flat in float longueur;
uniform sampler2D masque;
uniform vec2 toile;
uniform float densite;
out vec4 sortie;
void main() {
  float distance = length(vec2(ici.x - clamp(ici.x, 0., longueur), ici.y));
  float part;
  if (forme.z < ${GENRES.indexOf('point')}.) {
    part = clamp((forme.x - distance) * densite + .5, 0., 1.);
    if (forme.z == ${GENRES.indexOf('pointille')}. && mod(ici.x, 8.) > 3.) part = 0.;
  } else {
    float r = min(distance * distance / (forme.x * forme.x), 1.);
    part = forme.z == ${GENRES.indexOf('halo')}. ? exp(-r * 30.) + exp(-r * 5.) * .28 : exp(-r * 7.);
    part = min(part * (1. - r), 1.);
  }
  float voile = mix(1., texture(masque, gl_FragCoord.xy / toile).r, forme.w);
  float opacite = part * forme.y * couleur.a * voile;
  sortie = vec4(couleur.rgb * opacite, opacite);
}`;

const assembler = (
  gl: WebGL2RenderingContext,
  sommets: string,
  fragments: string,
): {
  readonly programme: WebGLProgram;
  readonly lieu: (nom: string) => WebGLUniformLocation | null;
} => {
  const programme = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, sommets],
    [gl.FRAGMENT_SHADER, fragments],
  ] as const) {
    const nuanceur = gl.createShader(type);
    if (!nuanceur) continue;
    gl.shaderSource(nuanceur, source);
    gl.compileShader(nuanceur);
    gl.attachShader(programme, nuanceur);
  }
  gl.linkProgram(programme);
  return { programme, lieu: (nom) => gl.getUniformLocation(programme, nom) };
};

const ouvrirUnTampon = (gl: WebGL2RenderingContext, tailles: readonly number[]) => {
  const attributs = gl.createVertexArray();
  const tampon = gl.createBuffer();
  const pas = tailles.reduce((somme, taille) => somme + taille, 0) * 4;
  gl.bindVertexArray(attributs);
  gl.bindBuffer(gl.ARRAY_BUFFER, tampon);
  let debut = 0;
  tailles.forEach((taille, lieu) => {
    gl.enableVertexAttribArray(lieu);
    gl.vertexAttribPointer(lieu, taille, gl.FLOAT, false, pas, debut);
    gl.vertexAttribDivisor(lieu, 1);
    debut += taille * 4;
  });
  return {
    attributs,
    remplir: (nombres: Float32Array): void => {
      gl.bindBuffer(gl.ARRAY_BUFFER, tampon);
      gl.bufferData(gl.ARRAY_BUFFER, nombres, gl.STREAM_DRAW);
    },
  };
};

const coderLesMarques = (marques: readonly Marque[]): Float32Array => {
  const nombres = new Float32Array(marques.length * NOMBRES_PAR_MARQUE);
  marques.forEach(({ de, vers, demiCote, opacite, genre, teinte, voilee }, rang) => {
    const debut = rang * NOMBRES_PAR_MARQUE;
    nombres[debut] = de.x;
    nombres[debut + 1] = de.y;
    nombres[debut + 2] = vers.x;
    nombres[debut + 3] = vers.y;
    nombres[debut + 4] = demiCote;
    nombres[debut + 5] = opacite;
    nombres[debut + 6] = GENRES.indexOf(genre);
    nombres[debut + 8] = TEINTES.indexOf(teinte);
    nombres[debut + 9] = Number(voilee);
  });
  return nombres;
};

const monter = (gl: WebGL2RenderingContext): Pick<Carte, 'preparer' | 'peindre'> => {
  const voile = assembler(gl, SOMMETS_DU_VOILE, FRAGMENTS_DU_VOILE);
  const scene = assembler(gl, SOMMETS_DE_LA_SCENE, FRAGMENTS_DE_LA_SCENE);
  const boites = ouvrirUnTampon(gl, [NOMBRES_PAR_TEXTE]);
  const traces = ouvrirUnTampon(gl, [4, 4, 2]);
  const masque = gl.createTexture();
  const cadre = gl.createFramebuffer();
  let nombre = 0;
  let tailleDuMasque = '';
  gl.bindTexture(gl.TEXTURE_2D, masque);
  for (const reglage of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
    gl.texParameteri(gl.TEXTURE_2D, reglage, gl.CLAMP_TO_EDGE);
  }
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const voiler = ({ largeur, hauteur }: Vue, textes: readonly Boite[]): void => {
    if (tailleDuMasque !== `${largeur}×${hauteur}`) {
      tailleDuMasque = `${largeur}×${hauteur}`;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, largeur, hauteur, 0, gl.RED, gl.UNSIGNED_BYTE, null);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, cadre);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, masque, 0);
    gl.viewport(0, 0, largeur, hauteur);
    gl.clearColor(1, 1, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(voile.programme);
    gl.uniform2f(voile.lieu('ecran'), largeur, hauteur);
    gl.bindVertexArray(boites.attributs);
    boites.remplir(
      new Float32Array(
        textes.flatMap(({ left, top, width, height }) => [left, top, width, height]),
      ),
    );
    gl.blendEquation(gl.MIN);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, textes.length);
    gl.blendEquation(gl.FUNC_ADD);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.clearColor(0, 0, 0, 0);
  };

  return {
    preparer: (vue, marques, textes) => {
      voiler(vue, textes);
      const { width, height } = gl.canvas;
      nombre = marques.length;
      gl.viewport(0, 0, width, height);
      gl.useProgram(scene.programme);
      gl.uniform2f(scene.lieu('ecran'), vue.largeur, vue.hauteur);
      gl.uniform2f(scene.lieu('toile'), width, height);
      gl.uniform1f(scene.lieu('densite'), vue.densite);
      gl.bindVertexArray(traces.attributs);
      traces.remplir(coderLesMarques(marques));
    },
    peindre: (palette) => {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform4fv(
        scene.lieu('palette'),
        TEINTES.flatMap((teinte) => palette[teinte]),
      );
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nombre);
    },
  };
};

export const tailler = (toile: HTMLCanvasElement, largeur: number, hauteur: number): void => {
  if (toile.width === largeur && toile.height === hauteur) return;
  toile.width = largeur;
  toile.height = hauteur;
};

export const ouvrirLaCarte = (redessiner: () => void): Carte | null => {
  const toile = document.createElement('canvas');
  const gl = toile.getContext('webgl2', { antialias: false, depth: false });
  if (!gl) return null;
  let montage = monter(gl);
  const perdre = (evenement: Event): void => {
    evenement.preventDefault();
    redessiner();
  };
  const reprendre = (): void => {
    montage = monter(gl);
    redessiner();
  };
  toile.addEventListener('webglcontextlost', perdre);
  toile.addEventListener('webglcontextrestored', reprendre);
  return {
    toile,
    preparer: (vue, marques, textes) => {
      tailler(toile, Math.floor(vue.largeur * vue.densite), Math.floor(vue.hauteur * vue.densite));
      montage.preparer(vue, marques, textes);
    },
    peindre: (palette) => montage.peindre(palette),
    liberer: () => {
      toile.removeEventListener('webglcontextlost', perdre);
      toile.removeEventListener('webglcontextrestored', reprendre);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
};
