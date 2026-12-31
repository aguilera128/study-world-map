import { expect, it, vi } from 'vitest';
import { bitmapsSettled, warmBitmap } from './bitmaps';

it('lo que puede esperar empieza cuando acaban las demás imágenes, también si alguna falla o llega otra', async () => {
  const answer: Record<string, (ok: boolean) => void> = {};
  vi.stubGlobal('ImageData', class {});
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ drawImage() {}, getImageData: () => ({ data: [0, 0, 255, 255] }) }) }) });
  vi.stubGlobal('createImageBitmap', async () => ({ close() {} }));
  vi.stubGlobal('fetch', (url: string) => new Promise((done) => (answer[url] = (ok) => done({ ok, status: ok ? 200 : 404, blob: async () => ({}) }))));
  const pause = () => new Promise((done) => setTimeout(done));

  void warmBitmap('/mar.webp');
  void warmBitmap('/relieve.webp').catch(() => {});
  let settled = false;
  void bitmapsSettled().then(() => (settled = true));
  await pause();
  answer['/mar.webp'](true);
  void warmBitmap('/luces.webp');
  await pause();
  answer['/relieve.webp'](false);
  await pause();
  expect(settled).toBe(false);
  answer['/luces.webp'](true);
  await pause();
  expect(settled).toBe(true);
  vi.unstubAllGlobals();
});
