// Theme preview: ?theme=naruto or the theme buttons switch the palette.
const root = document.documentElement;
const themeButtons = [...document.querySelectorAll('[data-theme-choice]')];
const applyTheme = name => {
  root.dataset.theme = name;
  themeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.themeChoice === name)));
};
const wanted = new URLSearchParams(location.search).get('theme');
if (wanted && themeButtons.some(button => button.dataset.themeChoice === wanted)) applyTheme(wanted);
themeButtons.forEach(button => button.addEventListener('click', () => applyTheme(button.dataset.themeChoice)));
