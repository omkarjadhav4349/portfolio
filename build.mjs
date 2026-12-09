import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';

const SITE_URL = new URL(process.env.SITE_URL ?? 'https://omkarjadhav4349.github.io/portfolio/').href.replace(/\/?$/, '/');

const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

const THEME_KEYS = ['bg', 'panel', 'ink', 'muted', 'accent', 'onAccent', 'line', 'glow', 'art'];
const REQUIRED_THEME_KEYS = ['bg', 'panel', 'ink', 'muted', 'accent', 'onAccent', 'line'];
const cssName = key => key.replace(/[A-Z]/g, char => `-${char.toLowerCase()}`);
const color = (value, label) => {
  if (!/^#[0-9a-f]{3,8}$/i.test(value ?? '')) throw new Error(`Invalid colour for ${label}: ${value}`);
  return value;
};
const cssVars = (theme, label) => THEME_KEYS
  .filter(key => theme[key] !== undefined)
  .map(key => `--${cssName(key)}:${color(theme[key], `${label}.${key}`)}`)
  .join(';');
const titleCase = name => name.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' ');

// theme is the default palette; themes holds named variants that override it.
const resolveThemes = project => {
  if (!project.theme) return null;
  for (const key of REQUIRED_THEME_KEYS) color(project.theme[key], `${project.name}.theme.${key}`);
  const themes = { default: project.theme };
  for (const [name, overrides] of Object.entries(project.themes ?? {})) {
    if (!/^[a-z0-9-]+$/.test(name) || name === 'default') throw new Error(`Invalid theme name "${name}" for ${project.name}`);
    themes[name] = { ...project.theme, ...overrides };
  }
  return themes;
};

const imageSrc = (src, name) => {
  if (/^https:\/\//.test(src)) return src;
  if (!/^img\/[a-z0-9][a-z0-9/_.-]*$/i.test(src) || src.includes('..')) {
    throw new Error(`Image path for ${name} must be https:// or start with img/: ${src}`);
  }
  return src;
};
const images = project => (project.images ?? []).map(({ src, alt, width, height, smallSrc, caption }) => ({
  src: imageSrc(src, project.name),
  alt: alt ?? '',
  ...(smallSrc ? { smallSrc: imageSrc(smallSrc, project.name) } : {}),
  ...(caption ? { caption } : {}),
  ...(Number.isInteger(width) && Number.isInteger(height) ? { width, height } : {})
}));
const fromDepth = (src, depth) => /^https:\/\//.test(src) ? src : '../'.repeat(depth) + src;
const absolute = src => new URL(src, SITE_URL).href;

const slugOf = project => {
  if (!project.slug) return null;
  if (!/^[a-z0-9-]+$/.test(project.slug)) throw new Error(`Invalid slug for ${project.name}`);
  return project.slug;
};
const httpsUrl = (value, name) => {
  if (!value) return null;
  const href = new URL(value);
  if (href.protocol !== 'https:') throw new Error(`Expected HTTPS URL for ${name}`);
  return href.href;
};

const projects = JSON.parse(await readFile('projects.json', 'utf8'));
const template = await readFile('template.html', 'utf8');
const projectTemplate = await readFile('project-template.html', 'utf8');
const fill = (source, values) => source.replace(/\{\{(\w+)\}\}/g, (_, key) => {
  if (!(key in values)) throw new Error(`Missing template value: ${key}`);
  return values[key];
});

const iconPaths = {
  file: '<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6M9 16h6"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18m-14 5h3"/>',
  landmark: '<path d="M3 10h18L12 4zM5 20h14M7 10v7m5-7v7m5-7v7"/>',
  calculator: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8m-8 4h1m6 0h1m-8 4h1m6 0h1"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 17h2"/>',
  messages: '<path d="M5 5h14v10H9l-4 4zM8 9h8m-8 3h5"/>',
  external: '<path d="M7 17 17 7M7 7h10v10"/>'
};
const icon = name => iconPaths[name]
  ? `<svg class="ui-icon" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${iconPaths[name]}</svg>`
  : '';

const renderImage = (image, { depth = 0, eager = false, sizes = '(max-width: 720px) 100vw, 560px' } = {}) => {
  const src = escape(fromDepth(image.src, depth));
  const dimensions = image.width ? ` width="${image.width}" height="${image.height}"` : '';
  const responsive = image.smallSrc && image.width
    ? ` srcset="${escape(fromDepth(image.smallSrc, depth))} 480w, ${src} ${image.width}w" sizes="${sizes}"`
    : '';
  return `<img src="${src}" alt="${escape(image.alt)}"${dimensions}${responsive} decoding="async"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
};

const renderCard = project => {
  const { name, category, description, mark } = project;
  const slug = slugOf(project);
  const [first] = images(project);
  const cardImage = project.image
    ? { src: imageSrc(project.image, name), alt: project.imageAlt ?? '' }
    : first;
  const artwork = cardImage
    ? renderImage(cardImage)
    : `<span class="mark" aria-hidden="true">${escape(mark ?? name.slice(0, 2))}</span>`;
  const href = httpsUrl(project.url, name);
  const source = httpsUrl(project.sourceUrl, name);
  const links = [
    slug ? `<a href="projects/${escape(slug)}/" aria-label="View the ${escape(name)} case study">View case study</a>` : '',
    href ? `<a href="${escape(href)}">Visit ${escape(name)} ${icon('external')}</a>` : '',
    source ? `<a href="${escape(source)}" aria-label="View ${escape(name)} source code">View source ${icon('external')}</a>` : ''
  ].join('');
  const tone = project.tone === 'green' ? 'green' : 'violet';
  const accent = project.theme ? ` style="--project-accent:${color(project.theme.accent, name)}"` : '';
  return `<article class="card showcase-card"${accent}>
  <div class="art ${tone}">${artwork}</div>
  <div class="card-content"><p class="category">${icon(project.icon)} ${escape(category)}</p>
  <h3>${escape(name)}</h3><p>${escape(description)}</p>
  <div class="card-links">${links}</div></div>
</article>`;
};

const cards = section => projects
  .filter(project => project.published && (project.section ?? 'live') === section && project !== featuredProject)
  .map(renderCard)
  .join('\n');

const renderGallery = (project, depth) => images(project).map((image, index) => {
  const url = escape(fromDepth(image.src, depth));
  return `<figure class="shot">
  <a href="${url}">${renderImage(image, { depth, eager: index === 0, sizes: '(max-width: 720px) 100vw, 1100px' })}</a>
  <figcaption>${escape(image.caption ?? image.alt)}</figcaption>
</figure>`;
}).join('');

const caseStudies = projects.filter(project => project.published && slugOf(project) && project.theme);
const liveProjects = caseStudies.filter(project => (project.section ?? 'live') === 'live');

const jsonLd = value => `<script type="application/ld+json">${JSON.stringify(value).replaceAll('<', '\\u003c')}</script>`;
const author = { '@type': 'Person', name: 'Omkar Jadhav', url: SITE_URL };

const renderProjectPage = project => {
  const slug = slugOf(project);
  const themes = resolveThemes(project);
  const href = httpsUrl(project.url, project.name);
  const founder = httpsUrl(project.founderUrl, project.name);
  const [firstImage] = images(project);
  const themeCss = Object.entries(themes)
    .map(([name, theme]) => `${name === 'default' ? ':root' : `:root[data-theme="${name}"]`}{${cssVars(theme, `${project.name}.${name}`)}}`)
    .join('\n');
  const switcher = Object.keys(themes).length > 1
    ? `<div class="theme-switch" role="group" aria-label="Preview ${escape(project.name)} theme"><span>Theme</span>${Object.keys(themes).map((name, index) =>
        `<button type="button" data-theme-choice="${name}" aria-pressed="${index === 0}">${escape(titleCase(name))}</button>`).join('')}</div>`
    : '';
  const source = httpsUrl(project.sourceUrl, project.name);
  const gallery = renderGallery(project, 2);
  const more = caseStudies.filter(other => other !== project).map(other => {
    const otherThemes = resolveThemes(other);
    return `<a class="more-card" href="../${escape(slugOf(other))}/" style="${cssVars(otherThemes.default, other.name)}"><span class="swatch" aria-hidden="true"></span><strong>${escape(other.name)}</strong><span>${escape(other.category)}</span></a>`;
  }).join('\n');
  const canonical = `${SITE_URL}projects/${slug}/`;
  return fill(projectTemplate, {
    title: escape(project.name),
    metaDescription: escape(project.description),
    canonical: escape(canonical),
    structuredData: jsonLd({ '@context': 'https://schema.org', '@type': 'CreativeWork', name: project.name, url: canonical, description: project.description, author }),
    bg: escape(color(project.theme.bg, 'bg')),
    ogImage: firstImage
      ? `<meta property="og:image" content="${escape(absolute(firstImage.src))}">\n<meta name="twitter:card" content="summary_large_image">`
      : '<meta name="twitter:card" content="summary">',
    themeCss,
    category: escape(project.category),
    name: escape(project.name),
    tagline: escape(project.tagline ?? project.description),
    actions: [
      href ? `<a class="button" href="${escape(href)}">Visit ${escape(project.name)} ${icon('external')}</a>` : '',
      source ? `<a class="button" href="${escape(source)}">View source ${icon('external')}</a>` : '',
      founder ? `<a class="button ghost" href="${escape(founder)}">Founder page</a>` : ''
    ].join(''),
    themeSwitch: switcher,
    gallery: gallery ? `<section class="gallery-wrap" aria-labelledby="gallery-title"><h2 id="gallery-title">${href ? 'Screenshots' : 'Project walkthrough'}</h2><div class="shot-grid">${gallery}</div></section>` : '',
    about: escape(project.about ?? project.description),
    tags: (project.tags ?? []).map(tag => `<li>${escape(tag)}</li>`).join(''),
    highlights: (project.highlights ?? []).map(item => `<li>${escape(item)}</li>`).join(''),
    more
  });
};

const toApi = project => {
  const themes = resolveThemes(project);
  const id = project.id ?? project.slug;
  if (!id) throw new Error(`Live project ${project.name} needs an id`);
  return {
    id,
    name: project.name,
    category: project.category,
    tagline: project.tagline,
    description: project.description,
    about: project.about,
    url: httpsUrl(project.url, project.name),
    founderUrl: httpsUrl(project.founderUrl, project.name) ?? undefined,
    portfolioUrl: `${SITE_URL}projects/${slugOf(project)}/`,
    tags: project.tags ?? [],
    highlights: project.highlights ?? [],
    theme: themes.default,
    themes,
    images: images(project).map(({ src, alt, width, height }) => ({ src: absolute(src), alt, ...(width ? { width, height } : {}) }))
  };
};

const skills = JSON.parse(await readFile('skills.json', 'utf8'));
const skillGroups = Object.entries(skills).map(([group, entries]) =>
  `<article><h3>${escape(group)}</h3><ul class="skills">${entries.map(skill => `<li>${escape(skill)}</li>`).join('')}</ul></article>`
).join('\n');

const featuredProject = liveProjects.find(project => project.featured);
const featuredImages = featuredProject ? images(featuredProject) : [];
const [heroImage, ...caseImages] = featuredImages;
const renderFeatured = project => {
  const { name, featured, theme } = project;
  const workUrl = `projects/${slugOf(project)}/`;
  return `<article class="featured-case" style="${cssVars(theme, name)}">
    <div class="case-copy">
      <h3>${escape(name)}</h3>
      <p class="case-tagline">${escape(project.tagline)}</p>
      <dl>
        <div><dt>The problem</dt><dd>${escape(featured.problem)}</dd></div>
        <div><dt>What I built</dt><dd>${escape(featured.approach)}</dd></div>
      </dl>
      <div class="actions">
        <a class="button" href="${escape(workUrl)}">Read the case study</a>
        <a class="button ghost" href="${escape(httpsUrl(project.url, name))}">Visit ${escape(name)}</a>
      </div>
    </div>
    <div class="case-shots">
      ${caseImages.map((image, index) => `<figure>${renderImage(image)}
        <figcaption>${escape(featured.captions[index] ?? image.alt)}</figcaption>
      </figure>`).join('')}
    </div>
  </article>`;
};

const html = fill(template, {
  canonical: escape(SITE_URL),
  structuredData: jsonLd({ '@context': 'https://schema.org', '@type': 'ProfilePage', url: SITE_URL, mainEntity: author }),
  socialImage: heroImage
    ? `<meta property="og:image" content="${escape(absolute(heroImage.src))}">\n<meta name="twitter:card" content="summary_large_image">`
    : '<meta name="twitter:card" content="summary">',
  heroMedia: heroImage
    ? `<a class="hero-project" href="#work" aria-label="See ${escape(featuredProject.name)} featured work">${renderImage(heroImage, { eager: true })}</a>`
    : '',
  featured: featuredProject ? renderFeatured(featuredProject) : ''
})
  .replace('<!--PROJECTS-->', () => cards('live'))
  .replace('<!--OTHER-PROJECTS-->', () => cards('other'))
  .replace('<!--SKILLS-->', () => skillGroups);
await writeFile('dist/index.html', html);

await rm('dist/projects', { recursive: true, force: true });
for (const project of caseStudies) {
  const dir = `dist/projects/${slugOf(project)}`;
  await mkdir(dir, { recursive: true });
  await writeFile(`${dir}/index.html`, renderProjectPage(project));
}

// Public JSON API: other sites fetch this to show "more from the founder".
const api = {
  version: 1,
  owner: { name: 'Omkar Jadhav', url: SITE_URL },
  projects: projects
    .filter(project => project.published && (project.section ?? 'live') === 'live' && project.url && (project.id ?? project.slug) && project.theme)
    .map(toApi)
};
await mkdir('dist/api', { recursive: true });
await writeFile('dist/api/projects.json', JSON.stringify(api, null, 2) + '\n');

const sitemapUrls = [SITE_URL, ...caseStudies.map(project => absolute(`projects/${slugOf(project)}/`))];
const sitemap = sitemapUrls.map(url => `  <url><loc>${escape(url)}</loc></url>`).join('\n');
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap}\n</urlset>\n`);
