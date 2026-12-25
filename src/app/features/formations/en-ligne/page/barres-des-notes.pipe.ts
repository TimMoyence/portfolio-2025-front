import { Pipe, type PipeTransform } from '@angular/core';
import { NoteDuSitePipe } from '../../../../shared/pipes/note-du-site.pipe';
import type { Note } from '../formation.model';
import type { Barre } from '../hypotheses/schema/schema.component';

@Pipe({ name: 'barresDesNotes', standalone: true })
export class BarresDesNotesPipe implements PipeTransform {
  private readonly noteDuSite = new NoteDuSitePipe();

  transform(notes: readonly Note[], noms: readonly string[]): readonly Barre[] {
    return notes.map((note, rang) => ({
      nom: noms[rang],
      valeur: this.noteDuSite.transform(note),
      debut: 0,
      fin: Number(note) * 100,
    }));
  }
}
