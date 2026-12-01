import { useToast } from '../context/ToastContext';
import { ComplaintError } from '../services/complaints';

/**
 * Runs a complaint service call. Rule violations (ComplaintError) are shown as an error toast.
 * Resolves to true when the call succeeded, false when it failed.
 */
export function useComplaintAction() {
  const toast = useToast();
  return async (fn: () => Promise<unknown>, successMessage?: string): Promise<boolean> => {
    try {
      await fn();
      if (successMessage) toast.success(successMessage);
      return true;
    } catch (e) {
      toast.error(e instanceof ComplaintError ? e.message : 'Something went wrong. Please try again.');
      return false;
    }
  };
}
