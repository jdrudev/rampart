// Copies published notes from the Obsidian vault's public folder into content/blog for the Astro build.
// A note is published only when it sits in the source folder and has `publish: true` in its frontmatter.
// Any problem stops the build before content/blog is touched. Error messages name only published notes.
// Notes with `unlisted: true` are built but left out of listings, and their URLs are kept out of the logs.
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.avif']);
const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const LINK = /(!?)\[([^\]]*)\]\((?:<([^>]+)>|([^()\s]+))(\s+"[^"]*")?\)/g;

export class ContentError extends Error {
  constructor(problems) {
    super(problems.join('\n'));
    this.problems = problems;
  }
}

export function slugify(text) {
  return text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Matches the heading ids Astro generates, so note#heading links land on the right section.
const headingId = (text) => text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');

function splitFrontmatter(text) {
  const match = /^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(text);
  if (!match) return null;
  return { frontmatter: match[1], body: text.slice(match[0].length), offset: match[0].split('\n').length - 1 };
}

const isDate = (value) => /^\d{4}-\d{2}-\d{2}/.test(value ?? '') && !Number.isNaN(Date.parse(value));

function field(frontmatter, name) {
  const match = new RegExp(`^${name}:[ \\t]*(.*)$`, 'm').exec(frontmatter);
  return match ? match[1].trim().replace(/^(['"])(.*)\1$/, '$2') : undefined;
}

function listFiles(root) {
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .filter((path) => !relative(root, path).split(sep).some((part) => part.startsWith('.')));
}

// Applies rewrite() to every line outside fenced code blocks and inline code spans.
function rewriteOutsideCode(body, rewrite) {
  let fence = null;
  return body
    .split('\n')
    .map((line, index) => {
      const marker = /^\s*(`{3,}|~{3,})/.exec(line);
      if (fence) {
        if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length) fence = null;
        return line;
      }
      if (marker) {
        fence = marker[1];
        return line;
      }
      return line
        .split(/(`+[^`]*`+)/)
        .map((segment, part) => (part % 2 ? segment : rewrite(segment, index + 1)))
        .join('');
    })
    .join('\n');
}

export function prepareContent(source, out) {
  const root = resolve(source);
  const outDir = resolve(out);
  if (!existsSync(root) || !statSync(root).isDirectory()) throw new ContentError([`Source folder not found: ${source}`]);

  const files = listFiles(root);
  const problems = [];
  const notes = [];
  let skipped = 0;

  for (const file of files.filter((path) => extname(path).toLowerCase() === '.md')) {
    const name = relative(root, file);
    const parts = splitFrontmatter(readFileSync(file, 'utf8').replace(/\r\n?/g, '\n'));
    if (!parts || field(parts.frontmatter, 'publish')?.toLowerCase() !== 'true') {
      skipped += 1;
      continue;
    }
    if (!field(parts.frontmatter, 'title')) problems.push(`${name}: missing required frontmatter field 'title'`);
    if (!isDate(field(parts.frontmatter, 'date'))) problems.push(`${name}: 'date' must be a date like 2026-12-04`);
    const updated = field(parts.frontmatter, 'updated');
    if (updated && !isDate(updated)) problems.push(`${name}: 'updated' must be a date like 2026-12-04`);
    if (/\{\{.*?\}\}/.test(parts.frontmatter)) {
      problems.push(`${name}: frontmatter still has a template placeholder like {{title}}; use Templates: Insert template instead of copying the template file`);
    }
    const unlisted = field(parts.frontmatter, 'unlisted')?.toLowerCase();
    if (unlisted !== undefined && unlisted !== 'true' && unlisted !== 'false') problems.push(`${name}: 'unlisted' must be true or false`);
    const slug = slugify(field(parts.frontmatter, 'slug') || basename(file, extname(file)));
    if (!slug) problems.push(`${name}: cannot build a URL from the filename; add a 'slug' field`);
    notes.push({ file, name, slug, unlisted: unlisted === 'true', ...parts });
  }
  if (notes.length === 0) problems.push('No published notes found (each needs publish: true). Refusing to build an empty site.');

  const seen = new Map();
  for (const note of notes) {
    if (seen.has(note.slug)) problems.push(`${note.name}: same URL /blog/${note.slug}/ as ${seen.get(note.slug)}`);
    else seen.set(note.slug, note.name);
  }

  const noteFiles = notes.map((note) => note.file);
  const imageFiles = files.filter((path) => IMAGE_EXTENSIONS.has(extname(path).toLowerCase()));
  const slugOf = new Map(notes.map((note) => [note.file, note.slug]));
  const unlistedFiles = new Set(notes.filter((note) => note.unlisted).map((note) => note.file));

  // Obsidian writes paths relative to the note, relative to the vault root, or as a bare filename.
  const find = (note, target, candidates) => {
    for (const base of [dirname(note.file), root, dirname(root)]) {
      const path = resolve(base, target);
      if (candidates.includes(path)) return path;
    }
    if (target.includes('/')) return undefined;
    const matches = candidates.filter((path) => basename(path).toLowerCase() === target.toLowerCase());
    return matches.length === 1 ? matches[0] : undefined;
  };

  const outputs = [];
  const copies = [];
  for (const note of notes) {
    const images = new Map();
    const report = (line, message) => problems.push(`${note.name}:${note.offset + line}: ${message}`);

    const body = rewriteOutsideCode(note.body, (segment, line) => {
      if (segment.includes('[[')) report(line, 'wikilink found; turn off "Use [[Wikilinks]]" in Obsidian and use a Markdown link');
      return segment.replace(LINK, (whole, bang, text, angled, bare, title = '') => {
        const raw = angled ?? bare;
        if (SCHEME.test(raw) || raw.startsWith('#') || raw.startsWith('/')) return whole;
        let decoded;
        try {
          decoded = decodeURIComponent(raw);
        } catch {
          report(line, 'link has invalid URL encoding');
          return whole;
        }
        const hash = decoded.indexOf('#');
        const path = hash === -1 ? decoded : decoded.slice(0, hash);
        const anchor = hash === -1 ? '' : `#${headingId(decoded.slice(hash + 1))}`;
        const extension = extname(path).toLowerCase();

        if (extension === '.md') {
          if (bang) {
            report(line, 'embedding a note is not supported; link to it instead');
            return whole;
          }
          const target = find(note, path, noteFiles);
          if (!target) {
            report(line, 'links to a note that is not published');
            return whole;
          }
          if (unlistedFiles.has(target) && !note.unlisted) {
            report(line, 'links to an unlisted note, which would make it findable');
            return whole;
          }
          return `[${text}](/blog/${slugOf.get(target)}/${anchor}${title})`;
        }

        if (bang && IMAGE_EXTENSIONS.has(extension)) {
          const target = find(note, path, imageFiles);
          if (!target) {
            report(line, 'image not found in the published folder');
            return whole;
          }
          if (!images.has(target)) {
            const stem = slugify(basename(target, extname(target))) || 'image';
            let fileName = `${stem}${extension}`;
            for (let n = 2; [...images.values()].includes(fileName); n += 1) fileName = `${stem}-${n}${extension}`;
            images.set(target, fileName);
            copies.push([target, join(outDir, 'attachments', note.slug, fileName)]);
          }
          const alt = text.replace(/\|\d+(x\d+)?$/, '');
          return `![${alt}](./attachments/${note.slug}/${images.get(target)}${title})`;
        }

        report(line, 'local links must point to a published note or an image');
        return whole;
      });
    });

    // Optional fields left empty, as in the post template, would reach Astro as null: an empty
    // `updated:` becomes 1 January 1970. Drop them, unless a YAML block follows on the next lines.
    const frontmatter = note.frontmatter
      .replace(/^slug:.*(\n|$)/m, '')
      .replace(/^(?:updated|description|tags):[ \t]*(?:""|'')?[ \t]*(?:\n(?![ \t-])|(?![\s\S]))/gm, '');
    outputs.push([join(outDir, `${note.slug}.md`), `---\n${frontmatter}\n---\n${body}`]);
  }

  if (problems.length) throw new ContentError(problems);

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  for (const [path, text] of outputs) writeFileSync(path, text);
  for (const [from, to] of copies) {
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(from, to);
  }
  return { published: notes.map((note) => note.slug), unlisted: notes.filter((note) => note.unlisted).map((note) => note.slug), skipped };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const source = process.argv[2] ?? process.env.RAMPART_VAULT;
  if (!source) {
    console.error('Usage: npm run content -- <path to the vault public folder>  (or set RAMPART_VAULT)');
    process.exit(1);
  }
  // In GitHub Actions, also show problems as annotations and on the run's summary page.
  const inActions = process.env.GITHUB_ACTIONS === 'true';
  const summary = (text) => process.env.GITHUB_STEP_SUMMARY && appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
  try {
    const result = prepareContent(source, fileURLToPath(new URL('../content/blog', import.meta.url)));
    // The repo's Actions logs are public, so unlisted notes are counted but never named.
    const listed = result.published.filter((slug) => !result.unlisted.includes(slug));
    const hidden = result.unlisted.length ? ` (+${result.unlisted.length} unlisted)` : '';
    console.log(`Published ${listed.length} notes${hidden}: ${listed.join(', ')}`);
    if (result.skipped) console.log(`Skipped ${result.skipped} notes without publish: true.`);
    summary(`### Published ${listed.length} notes${hidden}\n\n${listed.map((slug) => `- /blog/${slug}/`).join('\n')}`);
  } catch (error) {
    if (!(error instanceof ContentError)) throw error;
    console.error(`Content check failed:\n${error.problems.map((problem) => `  - ${problem}`).join('\n')}`);
    if (inActions) {
      for (const problem of error.problems) {
        console.log(`::error title=Post not published::${problem.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A')}`);
      }
    }
    summary(`### Content check failed, site not updated\n\n${error.problems.map((problem) => `- ${problem}`).join('\n')}\n\nFix these notes in the vault and push again. The live site is unchanged.`);
    process.exit(1);
  }
}
