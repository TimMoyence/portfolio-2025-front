import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SlideComponent } from './slide.component';

@Component({
  standalone: true,
  imports: [SlideComponent],
  template: `<app-slide id="hero">Contenu hero</app-slide>`,
})
class HostComponent {}

function sectionRendue(): HTMLElement {
  const fixture = TestBed.createComponent(HostComponent);
  fixture.detectChanges();
  return (fixture.nativeElement as HTMLElement).querySelector('section.slide') as HTMLElement;
}

describe('SlideComponent', () => {
  it('rend la projection ng-content', () => {
    expect(sectionRendue().textContent?.trim()).toBe('Contenu hero');
  });

  it("applique l'attribut id à la section", () => {
    expect(sectionRendue().id).toBe('hero');
  });

  it('définit role et aria-roledescription', () => {
    const section = sectionRendue();
    expect(section.getAttribute('role')).toBe('region');
    expect(section.getAttribute('aria-roledescription')).toBe('slide');
  });
});
