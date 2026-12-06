import { readFile, writeFile } from 'node:fs/promises';

const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

const projects = JSON.parse(await readFile('projects.json', 'utf8'));
const template = await readFile('template.html', 'utf8');
const renderCard = project => {
  const { name, category, description, url, mark, image, imageAlt } = project;
  const tone = project.tone === 'green' ? 'green' : 'violet';
  const artwork = image
    ? `<img src="${escape(image)}" alt="${escape(imageAlt ?? '')}" loading="lazy">`
    : `<span class="mark" aria-hidden="true">${escape(mark ?? name.slice(0, 2))}</span>`;
  const href = url ? new URL(url) : null;
  if (href && href.protocol !== 'https:') throw new Error(`Expected HTTPS URL for ${name}`);
  const link = href ? `<a href="${escape(href.href)}">Visit ${escape(name)}</a>` : '';
  return `<article class="card">
  <div class="art ${tone}">${artwork}</div>
  <div class="card-content"><p class="category">${escape(category)}</p>
  <h3>${escape(name)}</h3><p>${escape(description)}</p>
  ${link}</div>
</article>`;
};

const cards = section => projects
  .filter(project => project.published && (project.section ?? 'live') === section)
  .map(renderCard)
  .join('\n');

const skills = JSON.parse(await readFile('skills.json', 'utf8'));
const skillGroups = Object.entries(skills).map(([group, entries]) =>
  `<article><h3>${escape(group)}</h3><ul class="skills">${entries.map(skill => `<li>${escape(skill)}</li>`).join('')}</ul></article>`
).join('\n');

const html = template
  .replace('<!--PROJECTS-->', () => cards('live'))
  .replace('<!--OTHER-PROJECTS-->', () => cards('other'))
  .replace('<!--SKILLS-->', () => skillGroups);
await writeFile('dist/index.html', html);
