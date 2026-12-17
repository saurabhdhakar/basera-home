import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { afterEach, expect, it } from 'vitest';

const html = readFileSync('public/basera.html', 'utf8');
const domHtml = html.replace(/<style>[\s\S]*?<\/style>/g, '');
let dom: JSDOM | null = null;

function openMarketplace() {
  dom = new JSDOM(domHtml, { url: 'http://localhost/basera.html', runScripts: 'outside-only' });
  const start = html.indexOf('<script>', html.indexOf('firebase-storage-compat.js'));
  const end = html.indexOf('</script>', start);
  const source = html.slice(start + '<script>'.length, end);
  const initCall = source.lastIndexOf('initFirebase();');
  expect(initCall).toBeGreaterThan(-1);
  dom.window.HTMLElement.prototype.scrollIntoView = () => {};
  dom.window.eval(source.slice(0, initCall));
  return dom.window.document;
}

afterEach(() => {
  dom?.window.close();
  dom = null;
});

it('keeps the active primary navigation tab in sync across all five screens', () => {
  const document = openMarketplace();
  const activeTab = () => document.querySelector('.bottomnav .nav-item.active')?.id;

  expect(activeTab()).toBe('homeNavBtn');

  document.querySelector<HTMLButtonElement>('#chatsNavBtn')!.click();
  expect(activeTab()).toBe('chatsNavBtn');
  expect(document.querySelector('#chatsListScreen')!.classList.contains('open')).toBe(true);

  document.querySelector<HTMLButtonElement>('#myAdsNavBtn')!.click();
  expect(activeTab()).toBe('myAdsNavBtn');
  expect(document.querySelector('#myAdsScreen')!.classList.contains('open')).toBe(true);

  document.querySelector<HTMLButtonElement>('#profileNavBtn')!.click();
  expect(activeTab()).toBe('profileNavBtn');
  expect(document.querySelector('#profileScreen')!.classList.contains('open')).toBe(true);

  document.querySelector<HTMLButtonElement>('#postNavBtn')!.click();
  expect(activeTab()).toBe('postNavBtn');
  expect(document.querySelector('#catPage')!.classList.contains('open')).toBe(true);
});