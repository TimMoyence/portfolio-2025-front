const CARTE_LOGICIELLE = /swiftshader|llvmpipe|softpipe|software|basic render/i;

export const TEXTE_A_L_ETROIT = '(max-width: 22.4rem), (max-height: 38.6rem)';

export function peutMontrerLaTroisD(): boolean {
  const { connection } = navigator as Navigator & {
    readonly connection?: { readonly saveData?: boolean };
  };
  if (connection?.saveData || matchMedia(TEXTE_A_L_ETROIT).matches) return false;
  const contexte = document.createElement('canvas').getContext('webgl2');
  if (!contexte) return false;
  const details = contexte.getExtension('WEBGL_debug_renderer_info');
  const carte = String(
    contexte.getParameter(details ? details.UNMASKED_RENDERER_WEBGL : contexte.RENDERER),
  );
  contexte.getExtension('WEBGL_lose_context')?.loseContext();
  return !CARTE_LOGICIELLE.test(carte);
}
