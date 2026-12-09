const toggle = document.querySelector('.appearance-toggle');
const preference = matchMedia('(prefers-color-scheme: light)');
const root = document.documentElement;
const themeColor = document.querySelector('meta[name="theme-color"]');
const storageKey = 'portfolio-appearance';
let selected;
try {
  selected = localStorage.getItem(storageKey);
} catch {
  // Browser privacy settings can disable storage.
}

const applyAppearance = () => {
  const light = selected === 'light' || (selected !== 'dark' && preference.matches);
  root.dataset.appearance = light ? 'light' : 'dark';
  toggle.setAttribute('aria-pressed', String(light));
  themeColor.content = light ? '#f7f3eb' : '#191a1c';
};

applyAppearance();
toggle.hidden = false;
toggle.addEventListener('click', () => {
  selected = root.dataset.appearance === 'light' ? 'dark' : 'light';
  try {
    localStorage.setItem(storageKey, selected);
  } catch {
    // The choice remains active on this page.
  }
  applyAppearance();
});
preference.addEventListener('change', applyAppearance);
