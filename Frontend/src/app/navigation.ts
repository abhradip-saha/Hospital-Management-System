import { Router } from '@angular/router';

type NavigationCommands = Parameters<Router['navigate']>[0];
type NavigationOptions = Parameters<Router['navigate']>[1];
type NavigationFailureReason = 'cancelled' | 'error';

export function navigateWithHandling(
  router: Router,
  commands: NavigationCommands,
  onFailure: (reason: NavigationFailureReason, error?: unknown) => void,
  options?: NavigationOptions,
): void {
  try {
    const navigation = options === undefined
      ? router.navigate(commands)
      : router.navigate(commands, options);
    void navigation.then((navigated) => {
      if (!navigated) {
        onFailure('cancelled');
      }
    }).catch((error: unknown) => onFailure('error', error));
  } catch (error: unknown) {
    onFailure('error', error);
  }
}
