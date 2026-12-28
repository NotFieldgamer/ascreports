import {icon} from './ui.js';

const tabs=[
  ['overview','grid','Home'],['charts','chart','Charts'],['transits','orbit','Gochar'],['calendar','calendar','Calendar'],['reports','file','Reports']
];

export function enableAndroidSurface() {
  const requested=new URLSearchParams(location.search).get('app')==='android';
  let enabled=requested;
  try {
    if(requested)sessionStorage.setItem('ascreports-android','1');
    enabled ||= sessionStorage.getItem('ascreports-android')==='1';
  }catch{
    // The launch URL still selects the layout if browser storage is unavailable.
  }
  if(enabled)document.documentElement.dataset.surface='android';
  return enabled;
}

export function androidNavigation(route,menuOpen) {
  const more=menuOpen||!tabs.some(([id])=>id===route);
  return `<nav class="android-tabs" aria-label="App shortcuts">${tabs.map(([id,glyph,label])=>
    `<button type="button" data-route="${id}" ${route===id?'aria-current="page"':''}><span class="android-tab-icon">${icon(glyph,20)}</span><span>${label}</span></button>`
  ).join('')}<button type="button" data-action="toggle-nav" aria-expanded="${menuOpen}" aria-controls="workspace-menu" ${more?'class="android-tab-active"':''}><span class="android-tab-icon">${icon('menu',20)}</span><span>More</span></button></nav>`;
}
