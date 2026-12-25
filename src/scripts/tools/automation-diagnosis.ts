import { initAutomationDiagnosis } from './automation-diagnosis/controller';

const root = document.querySelector<HTMLElement>('[data-diagnosis-app]');
if (root) initAutomationDiagnosis(root);

if (location.hash === '#sample') {
  const button = document.querySelector<HTMLButtonElement>('[data-diagnosis-sample]');
  button?.scrollIntoView({ block: 'center' });
  button?.click();
}
