import {icon} from './ui.js';

const key = 'ascreports-appearance';
const options = [['light','Light'], ['dark','Dark'], ['classic','Classic']];
const colors = {light:'#f3f5fb', dark:'#111318', classic:'#edf0f7'};

export function changeAppearance(choice, remember = true) {
  const mode = Object.hasOwn(colors,choice) ? choice : 'light';
  document.documentElement.dataset.theme = mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',colors[mode]);
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content',mode === 'dark' ? 'dark' : 'light');
  for (const control of document.querySelectorAll('[data-appearance]')) control.value = mode;
  if (remember) {
    try { localStorage.setItem(key,mode); } catch {}
  }
}

export function initializeAppearance() {
  let mode = document.documentElement.dataset.theme;
  try { mode = localStorage.getItem(key) || mode; } catch {}
  changeAppearance(mode,false);
}

export function appearanceControl() {
  const choice = globalThis.document?.documentElement.dataset.theme || 'light';
  return `<label class="appearance-picker">${icon('appearance',16)}<span class="sr-only">Appearance</span><select data-appearance aria-label="Appearance">${options.map(([id,name]) => `<option value="${id}" ${choice === id ? 'selected' : ''}>${name}</option>`).join('')}</select></label>`;
}
