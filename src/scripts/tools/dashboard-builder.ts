import { initDashboardBuilder } from './dashboard-builder/controller';

const root = document.querySelector<HTMLElement>('[data-dashboard-app]');
if (root) initDashboardBuilder(root);

if (location.hash === '#sample') {
  const button = document.querySelector<HTMLButtonElement>('[data-dashboard-sample]');
  button?.scrollIntoView({ block: 'center' });
  button?.click();
}
