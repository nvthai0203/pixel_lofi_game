import { applyBackup, backupName, makeBackup, MAX_BACKUP_BYTES, readBackup, type Backup } from '../backup/backup';
import { byId } from './dom';
import { saveFile } from './saveFile';

/** Connects saving everything to a file, and replacing everything from one. */
export function bindBackupButtons(storage: () => Storage, startAgain: () => void): void {
  const save = byId('backup-save', HTMLButtonElement);
  const open = byId('backup-open', HTMLButtonElement);
  const input = byId('backup-file', HTMLInputElement);
  const apply = byId('backup-apply', HTMLButtonElement);
  const status = byId('backup-status', HTMLElement);
  let chosen: Backup | null = null;

  const show = (text: string, backup: Backup | null = null) => {
    status.textContent = text;
    chosen = backup;
    apply.hidden = backup === null;
  };

  save.addEventListener('click', () => {
    const now = new Date();
    const file = new File([makeBackup(storage, now)], backupName(now), { type: 'application/json' });
    saveFile(file).then(
      (downloaded) => show(downloaded ? 'Đã tải bản sao xuống.' : ''),
      () => show('Không lưu được bản sao, bạn thử lại nhé.'),
    );
  });

  open.addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    const text = file.size > MAX_BACKUP_BYTES ? '' : await file.text().catch(() => '');
    // So that the same file can be chosen again.
    input.value = '';
    const backup = readBackup(text);
    if (!backup) {
      show('Đây không phải bản sao của Pixel Lofi.');
      return;
    }
    const day = backup.savedAt.toLocaleDateString('vi-VN');
    show(`Bản sao ngày ${day}, có ${backup.completed} phiên. Mọi thứ đang có ở đây sẽ bị thay, kể cả phiên đang chạy.`, backup);
    apply.focus();
  });

  apply.addEventListener('click', () => {
    if (!chosen) return;
    if (applyBackup(chosen, storage)) startAgain();
    else show('Trình duyệt không cho lưu dữ liệu nên chưa thay gì cả.');
  });
}
