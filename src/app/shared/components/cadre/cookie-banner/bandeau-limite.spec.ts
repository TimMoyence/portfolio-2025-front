import { NgZone } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { writeJson } from '../../../../../cours/runtime/core/participant/storage';
import {
  type BandeauMonte,
  monterLeBandeau,
  oublierLeBandeau,
  VERSION_LUE,
} from '../../../../../testing/dom/bandeau-monte';
import { CLE_DU_BANDEAU_LU } from './cookie-banner.component';

const DELAI_MS = 35_000;

describe('BAN-2 · le bandeau s’en va après 35 s', () => {
  beforeEach(oublierLeBandeau);

  describe('sous horloge simulée', () => {
    beforeEach(() => jasmine.clock().install());
    afterEach(() => jasmine.clock().uninstall());

    it('34 999 ms → visible ; 35 000 ms → absent, la version lue est notée', () => {
      const bandeau = monterLeBandeau();

      jasmine.clock().tick(DELAI_MS - 1);
      expect(bandeau.visible()).toBeTrue();
      expect(bandeau.versionNotee()).toBeNull();

      jasmine.clock().tick(1);
      expect(bandeau.visible()).toBeFalse();
      expect(bandeau.versionNotee()).toBe(VERSION_LUE);
    });

    it('nouveau montage après 35 s → absent', () => {
      monterLeBandeau();
      jasmine.clock().tick(DELAI_MS);
      TestBed.resetTestingModule();

      expect(monterLeBandeau().visible()).toBeFalse();
    });

    it('une écriture qui lève → absent quand même, et il revient au chargement suivant', () => {
      spyOn(Storage.prototype, 'setItem').and.throwError('quota');
      const bandeau = monterLeBandeau();

      expect(() => jasmine.clock().tick(DELAI_MS)).not.toThrow();
      expect(bandeau.visible()).toBeFalse();
      TestBed.resetTestingModule();
      expect(monterLeBandeau().visible()).toBeTrue();
    });

    const ANNULATIONS: readonly (readonly [string, (bandeau: BandeauMonte) => void])[] = [
      [
        '« J’ai compris »',
        ({ fixture }) => {
          (
            (fixture.nativeElement as HTMLElement).querySelector(
              '[data-testid="bandeau-cookies-compris"]',
            ) as HTMLButtonElement
          ).click();
          oublierLeBandeau();
        },
      ],
      ['la destruction du composant', ({ fixture }) => fixture.destroy()],
    ];

    for (const [annulation, annuler] of ANNULATIONS) {
      it(`${annulation} annule le délai`, () => {
        const bandeau = monterLeBandeau();
        annuler(bandeau);

        jasmine.clock().tick(DELAI_MS);
        expect(bandeau.versionNotee()).toBeNull();
      });
    }

    it('une version notée ancienne → visible, et le délai repart', () => {
      writeJson(CLE_DU_BANDEAU_LU, '2000-01-01');
      const bandeau = monterLeBandeau();

      expect(bandeau.visible()).toBeTrue();
      jasmine.clock().tick(DELAI_MS);
      expect(bandeau.versionNotee()).toBe(VERSION_LUE);
    });
  });

  describe('programmation du délai', () => {
    const delaisDe35s = (espion: jasmine.Spy): number =>
      espion.calls.allArgs().filter(([, delai]) => delai === DELAI_MS).length;

    it('au rendu serveur → aucun délai programmé, aucun bandeau, aucune écriture', () => {
      const programme = spyOn(window, 'setTimeout').and.callThrough();
      const bandeau = monterLeBandeau('server');

      expect(bandeau.visible()).toBeFalse();
      expect(delaisDe35s(programme)).toBe(0);
      expect(bandeau.versionNotee()).toBeNull();
    });

    it('dans le navigateur → un seul délai, programmé hors de la zone Angular', () => {
      const dansLaZone: boolean[] = [];
      const programme = spyOn(window, 'setTimeout').and.callFake(((
        _rappel: TimerHandler,
        delai?: number,
      ) => {
        if (delai === DELAI_MS) {
          dansLaZone.push(NgZone.isInAngularZone());
        }
        return 0;
      }) as typeof window.setTimeout);
      monterLeBandeau();

      expect(delaisDe35s(programme)).toBe(1);
      expect(dansLaZone).toEqual([false]);
    });
  });
});
