export function confirmRawCsv(): Promise<boolean> {
  const dialog = document.querySelector<HTMLDialogElement>('[data-csv-export-dialog]');
  if (!dialog || dialog.open || typeof dialog.showModal !== 'function') return Promise.resolve(false);
  return new Promise(resolve => {
    dialog.returnValue = 'cancel';
    const onClose = () => resolve(dialog.returnValue === 'raw');
    dialog.addEventListener('close', onClose, { once: true });
    try { dialog.showModal(); }
    catch {
      dialog.removeEventListener('close', onClose);
      resolve(false);
    }
  });
}
