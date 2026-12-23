// Says once that games and statistics cannot be saved (full disk, folder without write
// access, file held by another program), and once more if it happens again later.
import { state, setState } from '../state.js';
import { t } from '../i18n/index.js';
import { toast } from './toast.js';

/** ok: BootInfo.storageOk, or the opposite of Update.unsaved. */
export function storageNotice(ok) {
  if (ok === state.storageOk) return;
  setState({ storageOk: ok });
  if (!ok) toast(t('error.notSaved'), { tone: 'error', duration: 10000 });
}
