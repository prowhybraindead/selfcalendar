import { backendGet, backendPost } from '@/lib/api/client';
import type { BackupFilePayload } from '@/lib/store/settings/app-settings-store';

type ImportResponse = {
  ok: boolean;
  imported: {
    subscriptions: number;
    events: number;
  };
};

export function exportBackup() {
  return backendGet<BackupFilePayload>('/backup/export');
}

export function importBackup(payload: BackupFilePayload, replaceExisting = true) {
  return backendPost<ImportResponse>('/backup/import', {
    settings: payload.settings,
    subscriptions: payload.subscriptions,
    events: payload.events,
    replace_existing: replaceExisting,
  });
}
