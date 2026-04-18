import { toast } from 'sonner';

import { localizeApiError, localizeText } from '@/lib/ui/messages';

export function showSuccessToast(enMessage: string, viMessage: string) {
  toast.success(localizeText(enMessage, viMessage));
}

export function showErrorToast(error: unknown, fallbackEn = 'Operation failed', fallbackVi = 'Thao tac that bai') {
  const message = localizeApiError(error) || localizeText(fallbackEn, fallbackVi);
  toast.error(message);
}
