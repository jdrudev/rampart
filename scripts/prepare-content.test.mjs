import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { ContentError, prepareContent } from './prepare-content.mjs';

const note = (fields, body = '') =>
  `---\n${Object.entries(fields).map(([key, value]) => `${key}: ${value}`).join('\n')}\n---\n${body}`;
const published = (title, body = '', extra = {}) => note({ title, date: '2026-12-04', publish: 'true', ...extra }, body);

function vault(files) {
  const dir = mkdtempSync(join(tmpdir(), 'rampart-'));
  const source = join(dir, 'public');
  for (const [name, content] of Object.entries(files)) {
    const path = join(source, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
  return { source, out: join(dir, 'out') };
}

function failures(files) {
  const { source, out } = vault(files);
  try {
    prepareContent(source, out);
  } catch (error) {
    if (error instanceof ContentError) return error.problems.join('\n');
    throw error;
  }
  return assert.fail('expected the content check to fail');
}

test('publishes flagged notes, rewrites links and copies only their images', () => {
  const { source, out } = vault({
    'First Note.md': published('First', 'See [second](Second%20Note.md#Some%20Heading) and ![diagram|300](attachments/Diagram%201.png)\n'),
    'Sub/Second Note.md': published('Second', 'Back to [first](<../First Note.md>) or [Astro](https://astro.build).\n'),
    'Draft.md': note({ title: 'Draft', date: '2026-12-04' }, '![x](attachments/secret.png)\n'),
    'attachments/Diagram 1.png': 'png',
    'attachments/secret.png': 'png'
  });
  const result = prepareContent(source, out);

  assert.deepEqual(result.published.sort(), ['first-note', 'second-note']);
  assert.equal(result.skipped, 1);
  const first = readFileSync(join(out, 'first-note.md'), 'utf8');
  assert.match(first, /\[second\]\(\/blog\/second-note\/#some-heading\)/);
  assert.match(first, /!\[diagram\]\(\.\/attachments\/first-note\/diagram-1\.png\)/);
  const second = readFileSync(join(out, 'second-note.md'), 'utf8');
  assert.match(second, /\[first\]\(\/blog\/first-note\/\)/);
  assert.match(second, /\(https:\/\/astro\.build\)/);
  const written = readdirSync(out, { recursive: true }).map(String);
  assert.ok(!written.some((path) => /draft|secret/.test(path)), `unexpected files: ${written}`);
});

test('slug field sets the URL and is removed from the output', () => {
  const { source, out } = vault({ 'Note.md': published('Note', 'Body\n', { slug: 'Custom Path' }) });
  prepareContent(source, out);
  assert.ok(existsSync(join(out, 'custom-path.md')));
  assert.doesNotMatch(readFileSync(join(out, 'custom-path.md'), 'utf8'), /^slug:/m);
});

test('refuses to build when nothing is published', () => {
  assert.match(failures({ 'Draft.md': note({ title: 'Draft', date: '2026-12-04' }) }), /No published notes/);
});

test('wikilinks fail outside code only', () => {
  const problems = failures({ 'A.md': published('A', '```\n[[fine]]\n```\nUse `[[fine]]` here.\nBut [[Broken]] here.\n') });
  assert.equal(problems.split('\n').length, 1);
  assert.match(problems, /A\.md:10: wikilink found/);
});

test('links to unpublished notes fail without naming them', () => {
  const problems = failures({
    'A.md': published('A', '[x](Secret%20Plans.md)\n'),
    'Secret Plans.md': note({ title: 'Secret Plans', date: '2026-12-04' })
  });
  assert.match(problems, /links to a note that is not published/);
  assert.doesNotMatch(problems, /Secret/);
});

test('missing images, unsupported links and missing fields fail', () => {
  const problems = failures({
    'A.md': published('A', '![x](nope.png)\n[file](report.pdf)\n'),
    'B.md': note({ date: '2026-12-04', publish: 'true' })
  });
  assert.match(problems, /image not found/);
  assert.match(problems, /local links must point/);
  assert.match(problems, /B\.md: missing required frontmatter field 'title'/);
});

test('two notes with the same URL fail', () => {
  assert.match(failures({ 'a/Note.md': published('One'), 'b/Note.md': published('Two') }), /same URL \/blog\/note\//);
});

test('unfilled template placeholders and bad dates fail', () => {
  const problems = failures({
    'Copied template.md': '---\ntitle: "{{title}}"\ndate:\n  "{ date:YYYY-MM-DD }":\npublish: true\n---\nBody\n',
    'Bad update.md': published('Bad update', '', { updated: 'last tuesday' })
  });
  assert.match(problems, /Copied template\.md: 'date' must be a date/);
  assert.match(problems, /Copied template\.md: frontmatter still has a template placeholder/);
  assert.match(problems, /Bad update\.md: 'updated' must be a date/);
});

test('empty optional fields are dropped, but not ones with a block value', () => {
  const { source, out } = vault({
    'Empty.md': published('Empty', 'Body\n', { updated: '', description: '""', slug: '', tags: '' }),
    'Block.md': published('Block', 'Body\n', { tags: '\n  - one\n  - two' })
  });
  prepareContent(source, out);
  const empty = readFileSync(join(out, 'empty.md'), 'utf8');
  assert.doesNotMatch(empty, /^(updated|description|slug|tags):/m);
  assert.match(empty, /^title: Empty$/m);
  assert.match(readFileSync(join(out, 'block.md'), 'utf8'), /^tags:[ \t]*\n {2}- one\n {2}- two$/m);
});

test('unlisted notes are published and reported separately', () => {
  const { source, out } = vault({
    'Listed.md': published('Listed'),
    'Hidden.md': published('Hidden', 'Back to [listed](Listed.md).\n', { unlisted: 'true', slug: 'k7q2' }),
    'Explicit.md': published('Explicit', '', { unlisted: 'false' })
  });
  const result = prepareContent(source, out);
  assert.deepEqual(result.published.sort(), ['explicit', 'k7q2', 'listed']);
  assert.deepEqual(result.unlisted, ['k7q2']);
  assert.match(readFileSync(join(out, 'k7q2.md'), 'utf8'), /^unlisted: true$/m);
});

test('a bad unlisted value, or a listed note linking to an unlisted one, fails', () => {
  const problems = failures({
    'A.md': published('A', '[hidden](Hidden.md)\n'),
    'Hidden.md': published('Hidden', '', { unlisted: 'true' }),
    'B.md': published('B', '', { unlisted: 'yes' })
  });
  assert.match(problems, /A\.md:6: links to an unlisted note/);
  assert.match(problems, /B\.md: 'unlisted' must be true or false/);
});
