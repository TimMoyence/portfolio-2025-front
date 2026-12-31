export function faqRendue(racine: HTMLElement, questionsAttendues: number): HTMLElement {
  const faq = racine.querySelector<HTMLElement>('[itemtype="https://schema.org/FAQPage"]');
  expect(faq).not.toBeNull();
  expect(faq!.querySelectorAll('details').length).toBe(questionsAttendues);
  return faq!;
}
