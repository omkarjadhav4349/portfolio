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
const images = project => (project.images ?? []).map(({ src, alt, width, height }) => ({
  src: imageSrc(src, project.name),
  alt: alt ?? '',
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

const renderCard = project => {
  const { name, category, description, mark } = project;
  const themes = resolveThemes(project);
  const slug = slugOf(project);
  const [first] = images(project);
  const cardImage = project.image
    ? { src: imageSrc(project.image, name), alt: project.imageAlt ?? '' }
    : first;
  const tone = project.tone === 'green' ? 'green' : 'violet';
  const artwork = cardImage
    ? `<img src="${escape(cardImage.src)}" alt="${escape(cardImage.alt)}" loading="lazy">`
    : `<span class="mark" aria-hidden="true">${escape(mark ?? name.slice(0, 2))}</span>`;
  const href = httpsUrl(project.url, name);
  const links = [
    slug ? `<a href="projects/${escape(slug)}/">View project</a>` : '',
    href ? `<a href="${escape(href)}">Visit ${escape(name)}</a>` : ''
  ].join('');
  const themed = themes ? ` themed-card" style="${cssVars(themes.default, name)}` : '';
  return `<article class="card${themed}">
  <div class="art${themes ? '' : ` ${tone}`}">${artwork}</div>
  <div class="card-content"><p class="category">${escape(category)}</p>
  <h3>${escape(name)}</h3><p>${escape(description)}</p>
  <div class="card-links">${links}</div></div>
</article>`;
};

const cards = section => projects
  .filter(project => project.published && (project.section ?? 'live') === section && project !== featuredProject)
  .map(renderCard)
  .join('\n');

const renderGallery = (project, depth) => {
  const list = images(project);
  if (!list.length) {
    return `<div class="art gallery-empty"><span class="mark" aria-hidden="true">${escape(project.mark ?? project.name.slice(0, 2))}</span></div>`;
  }
  const slides = list.map((image, index) => {
    const size = image.width ? ` width="${image.width}" height="${image.height}"` : '';
    const portrait = image.width && image.height > image.width ? ' portrait' : '';
    return `<figure class="slide${index === 0 ? ' is-active' : ''}${portrait}"${index === 0 ? '' : ' aria-hidden="true"'}><img src="${escape(fromDepth(image.src, depth))}" alt="${escape(image.alt)}"${size}${index === 0 ? '' : ' loading="lazy"'}></figure>`;
  }).join('');
  if (list.length === 1) return `<div class="gallery"><div class="slides">${slides}</div></div>`;
  const dots = list.map((_, index) =>
    `<button type="button" class="dot-btn" data-dot="${index}" aria-label="Show image ${index + 1} of ${list.length}" aria-current="${index === 0}"></button>`
  ).join('');
  return `<div class="gallery" data-gallery role="group" aria-roledescription="carousel" aria-label="${escape(project.name)} screenshots">
<div class="slides">${slides}</div>
<div class="gallery-controls"><button type="button" data-prev aria-label="Previous image">&#8249;</button><div class="dots">${dots}</div><button type="button" data-next aria-label="Next image">&#8250;</button><button type="button" class="toggle" data-toggle aria-pressed="false">Pause</button></div>
</div>`;
};

const liveProjects = projects.filter(project =>
  project.published && (project.section ?? 'live') === 'live' && slugOf(project) && project.theme);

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
  const more = liveProjects.filter(other => other !== project).map(other => {
    const otherThemes = resolveThemes(other);
    return `<a class="more-card" href="../${escape(slugOf(other))}/" style="${cssVars(otherThemes.default, other.name)}"><span class="swatch" aria-hidden="true"></span><strong>${escape(other.name)}</strong><span>${escape(other.category)}</span></a>`;
  }).join('\n');
  const canonical = `${SITE_URL}projects/${slug}/`;
  return fill(projectTemplate, {
    title: escape(project.name),
    metaDescription: escape(project.description),
    canonical: escape(canonical),
    bg: escape(color(project.theme.bg, 'bg')),
    ogImage: firstImage
      ? `<meta property="og:image" content="${escape(absolute(firstImage.src))}">\n<meta name="twitter:card" content="summary_large_image">`
      : '<meta name="twitter:card" content="summary">',
    themeCss,
    category: escape(project.category),
    name: escape(project.name),
    tagline: escape(project.tagline ?? project.description),
    actions: [
      href ? `<a class="button" href="${escape(href)}">Visit ${escape(project.name)}</a>` : '',
      founder ? `<a class="button ghost" href="${escape(founder)}">Founder page</a>` : ''
    ].join(''),
    themeSwitch: switcher,
    gallery: renderGallery(project, 2),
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
    images: images(project).map(image => ({ ...image, src: absolute(image.src) }))
  };
};

const skills = JSON.parse(await readFile('skills.json', 'utf8'));
const skillGroups = Object.entries(skills).map(([group, entries]) =>
  `<article><h3>${escape(group)}</h3><ul class="skills">${entries.map(skill => `<li>${escape(skill)}</li>`).join('')}</ul></article>`
).join('\n');

const featuredProject = liveProjects.find(project => project.featured);
const featuredImages = featuredProject ? images(featuredProject) : [];
const [heroImage, ...caseImages] = featuredImages;
const renderShot = ({ src, alt, width, height }, loading) =>
  `<img src="${escape(src)}" alt="${escape(alt)}" width="${width}" height="${height}" loading="${loading}" decoding="async"${loading === 'eager' ? ' fetchpriority="high"' : ''}>`;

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
      ${caseImages.map((image, index) => `<figure>${renderShot(image, 'lazy')}
        <figcaption>${escape(featured.captions[index] ?? image.alt)}</figcaption>
      </figure>`).join('')}
    </div>
  </article>`;
};

const html = fill(template, {
  canonical: escape(SITE_URL),
  socialImage: heroImage
    ? `<meta property="og:image" content="${escape(absolute(heroImage.src))}">\n<meta name="twitter:card" content="summary_large_image">`
    : '<meta name="twitter:card" content="summary">',
  heroMedia: heroImage
    ? `<a class="hero-project" href="#work" aria-label="See ${escape(featuredProject.name)} featured work">${renderShot(heroImage, 'eager')}</a>`
    : '',
  featured: featuredProject ? renderFeatured(featuredProject) : ''
})
  .replace('<!--PROJECTS-->', () => cards('live'))
  .replace('<!--OTHER-PROJECTS-->', () => cards('other'))
  .replace('<!--SKILLS-->', () => skillGroups);
await writeFile('dist/index.html', html);

await rm('dist/projects', { recursive: true, force: true });
for (const project of liveProjects) {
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
