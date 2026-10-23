import type * as AlphaTab from '@coderline/alphatab';
export const ALPHATAB_ROOT = '/vendor/alphatab/1.8.4/';
let loading: Promise<typeof AlphaTab> | undefined;
export function loadAlphaTab(): Promise<typeof AlphaTab> {
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const timer = setTimeout(() => fail(), 20000);
    const fail = () => { clearTimeout(timer); script.remove(); loading = undefined; reject(new Error('Could not load the tab player. Check your connection and retry.')); };
    script.src = `${ALPHATAB_ROOT}alphaTab.min.js`;
    script.onload = () => {
      clearTimeout(timer);
      const library = (window as unknown as { alphaTab?: typeof AlphaTab }).alphaTab;
      if (library) resolve(library); else fail();
    };
    script.onerror = fail;
    document.head.appendChild(script);
  });
  return loading;
}
