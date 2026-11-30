import { Ui } from './ui/ui';

const ui = new Ui();
// Handy for testing from the browser console.
(window as unknown as { td: Ui }).td = ui;
