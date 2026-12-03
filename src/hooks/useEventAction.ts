import { useToast } from '../context/ToastContext';
import { EventError } from '../services/events';

/**
 * Runs an event service call. Rule violations (EventError) are shown as an error toast.
 * Resolves to true when the call succeeded, false when it failed.
 */
export function useEventAction() {
  const toast = useToast();
  return async <T>(fn: () => Promise<T>, ok?: (result: T) => string | undefined): Promise<boolean> => {
    try {
      const result = await fn();
      const message = ok?.(result);
      if (message) toast.success(message);
      return true;
    } catch (e) {
      toast.error(e instanceof EventError ? e.message : 'Something went wrong. Please try again.');
      return false;
    }
  };
}
