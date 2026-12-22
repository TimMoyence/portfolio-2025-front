export function donnerSigneDeVie(
  env: jasmine.Env,
  informer: (info: Readonly<Record<string, never>>) => void,
): void {
  env.addReporter({
    specDone: ({ status }) => {
      if (status !== 'excluded') {
        informer({});
      }
    },
  });
}
