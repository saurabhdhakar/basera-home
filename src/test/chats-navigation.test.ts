import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { afterEach, expect, it } from 'vitest';

const html = readFileSync('public/basera.html', 'utf8');
const domHtml = html.replace(/<style>[\s\S]*?<\/style>/g, '');
let dom: JSDOM | null = null;

function openMarketplace(savedChats: string) {
  dom = new JSDOM(domHtml, { url: 'http://localhost/basera.html', runScripts: 'outside-only' });
  dom.window.localStorage.setItem('basera_chats_v1', savedChats);
  const start = html.indexOf('<script>', html.indexOf('firebase-storage-compat.js'));
  const end = html.indexOf('</script>', start);
  const source = html.slice(start + '<script>'.length, end);
  const call = source.lastIndexOf('initFirebase();');
  expect(call).toBeGreaterThan(-1);
  const script = source.slice(0, call) + source.slice(call + 'initFirebase();'.length);
  dom.window.HTMLElement.prototype.scrollIntoView = () => {};
  dom.window.eval(script);
  dom.window.document.querySelector<HTMLButtonElement>('#chatsNavBtn')!.click();
  return dom.window.document;
}

afterEach(() => {
  dom?.window.close();
  dom = null;
});

it('shows the empty state instead of a blank list when saved chat data is null', () => {
  const document = openMarketplace('null');

  expect(document.querySelector('#chatsListScreen')!.classList.contains('open')).toBe(true);
  expect(document.querySelector('#chatEmptyAction')!.textContent).toBe('Explore Properties');
});

it('opens a legacy chat whose saved record has no messages array', () => {
  const document = openMarketplace(JSON.stringify({
    'legacy-room': { title: 'Old room', price: 5000, ownerName: 'Previous Owner' },
  }));

  const row = document.querySelector<HTMLElement>('[data-cid="legacy-room"]')!;
  expect(row.textContent).toContain('Previous Owner · Old room');
  row.click();
  document.querySelector<HTMLButtonElement>('#continueChatBtn')!.click();

  expect(document.querySelector('#chatDetailScreen')!.classList.contains('open')).toBe(true);
  expect(document.querySelector('#chatHeaderName')!.textContent).toBe('Previous Owner');
});

it('keeps valid saved messages visible in the chat list', () => {
  const document = openMarketplace(JSON.stringify({
    room1: {
      listingId: 'room1', title: 'Sunshine Room', price: 6500, ownerName: 'Asha',
      messages: [{ from: 'them', text: 'Is the room available?', time: 1760000000000 }],
    },
  }));

  expect(document.querySelector('[data-cid="room1"] .cr-preview')!.textContent).toBe('Is the room available?');
});
