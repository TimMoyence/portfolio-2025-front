const VOIX: readonly (readonly [hauteur: number, volume: number, souffle: number])[] = [
  [110, 0.07, 0.031],
  [164.81, 0.05, 0.047],
  [220, 0.05, 0.038],
  [329.63, 0.03, 0.059],
  [493.88, 0.016, 0.071],
  [987.77, 0.006, 0.113],
];
const DESACCORDS = [-4, 4];
const ARRIVEE_EN_SECONDES = 2;
const DEPART_EN_SECONDES = 0.4;

export function jouerLeCiel(contexte: AudioContext): () => void {
  const debut = contexte.currentTime;
  const sortie = new GainNode(contexte, { gain: 0 });
  sortie.gain.linearRampToValueAtTime(1, debut + ARRIVEE_EN_SECONDES);
  sortie.connect(contexte.destination);
  const douceur = new BiquadFilterNode(contexte, { type: 'lowpass', frequency: 1400 });
  douceur.connect(sortie);

  const sources = VOIX.flatMap(([hauteur, volume, souffle]) => {
    const voix = new GainNode(contexte, { gain: volume / 2 });
    voix.connect(douceur);
    const vague = new OscillatorNode(contexte, { frequency: souffle });
    vague.connect(new GainNode(contexte, { gain: volume / 2 })).connect(voix.gain);
    const cordes = DESACCORDS.map(
      (detune) => new OscillatorNode(contexte, { type: 'triangle', frequency: hauteur, detune }),
    );
    cordes.forEach((corde) => corde.connect(voix));
    return [vague, ...cordes];
  });
  sources.forEach((source) => source.start());

  return () => {
    const depart = contexte.currentTime;
    const fin = depart + DEPART_EN_SECONDES;
    const niveau = sortie.gain.value;
    sortie.gain.cancelScheduledValues(depart);
    sortie.gain.setValueAtTime(niveau, depart);
    sortie.gain.linearRampToValueAtTime(0, fin);
    sources[0].onended = () => void contexte.close();
    sources.forEach((source) => source.stop(fin));
  };
}
