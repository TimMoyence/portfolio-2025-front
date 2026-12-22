import { donnerSigneDeVie } from './signe-de-vie';

describe('signe de vie de la suite Karma', () => {
  const finir = (status: string): jasmine.Spy => {
    let rapporteur: jasmine.CustomReporter = {};
    const informer = jasmine.createSpy('informer');
    const env = {
      addReporter: (ajoute: jasmine.CustomReporter) => {
        rapporteur = ajoute;
      },
    } as unknown as jasmine.Env;
    donnerSigneDeVie(env, informer);
    void rapporteur.specDone?.({ status } as jasmine.SpecResult, () => undefined);
    return informer;
  };

  it('prévient Karma à la fin de chaque spec jouée, sans attendre le paquet de cinquante résultats', () => {
    expect(finir('passed')).toHaveBeenCalledOnceWith({});
    expect(finir('failed')).toHaveBeenCalledOnceWith({});
  });

  it('se tait pour une spec que joue une autre tranche', () => {
    expect(finir('excluded')).not.toHaveBeenCalled();
  });
});
