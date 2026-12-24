import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { ALL_PROJECTS, PLATFORMS } from '../config/site.config.js';
import {
  initialPlatform,
  platformFromHash,
  resolveLabs,
  roundPicture,
} from './components/Platforms.js';

const labs = new URL('../../../', import.meta.url);
const pictures = new URL('../assets/labs/', labs);
const index = new URL('index.html', labs);

const expected = [
  ['worlds', 'Worlds', 'worlds.webp', ['exomania', 'exomania-survey', 'exomania-clocks']],
  ['living', 'Living Things', 'seed.webp', ['primordial-seed']],
  ['contact', 'Contact', 'low-water.webp', ['low-water', 'heptapod']],
  ['edge', 'The Edge', 'edge.webp', ['black-hole', 'dimensional']],
  ['company', 'The Company', 'company.webp', ['ai-health']],
  ['mind', 'One Mind', 'mind.webp', ['token-ekg', 'the-figure', 'dataspace', 'honesty-decoder', 'roaster']],
  ['tomorrow', 'Tomorrow', 'tomorrow.webp', ['trends', 'memes']],
  ['what-if', 'What If', 'what-if.webp', ['alt-reality']],
  ['route', 'The Route', 'route.webp', ['workout-plans']],
];

function fileUnder(root, address) {
  const url = new URL(address, labs);
  assert.equal(url.protocol, 'file:', `Expected a local file for ${address}`);
  assert.equal(url.host, labs.host, `Unexpected host for ${address}`);
  url.search = '';
  url.hash = '';
  if (url.pathname.endsWith('/')) url.pathname += 'index.html';

  const base = realpathSync(fileURLToPath(root));
  const file = realpathSync(fileURLToPath(url));
  const path = relative(base, file);

  assert.ok(path && !isAbsolute(path) && path !== '..' && !path.startsWith(`..${sep}`),
    `${address} resolves outside ${base}`);
  assert.ok(statSync(file).isFile(), `${address} must resolve to a file`);
  return file;
}

function aboutLinks() {
  const html = readFileSync(index, 'utf8');
  const dialog = html.match(/<dialog\b[^>]*\bid=["']about-dialog["'][^>]*>([\s\S]*?)<\/dialog>/i);
  assert.ok(dialog, 'About dialog is missing');
  return [...dialog[1].matchAll(/<a\b[^>]*\bhref=["']([^"']+)["']/gi)]
    .map((match) => match[1]);
}

test('nine platforms retain their order, names, pictures and lab order', () => {
  assert.equal(PLATFORMS.length, 9);
  assert.deepEqual(PLATFORMS.map((platform) => [
    platform.id,
    platform.name,
    platform.img.split('/').at(-1),
    platform.labs.map((entry) => typeof entry === 'string' ? entry : entry.id),
  ]), expected);
  assert.equal(new Set(PLATFORMS.map((platform) => platform.id)).size, 9);
});

test('each platform supplies both picture positions', () => {
  const positions = {
    worlds: ['60% 50%', '78% 50%'],
    living: ['50% 50%', '50% 50%'],
    contact: ['70% 50%', '72% 50%'],
  };

  for (const platform of PLATFORMS) {
    const expectedPosition = positions[platform.id] ?? ['64% 50%', '66% 40%'];
    assert.deepEqual([platform.at, platform.phone], expectedPosition, platform.id);
  }
});

test('every configured lab resolves to a file inside labs', () => {
  for (const platform of PLATFORMS) {
    const { links, missing } = resolveLabs(platform);
    assert.deepEqual(missing, [], `${platform.id} has unresolved labs`);
    assert.equal(links.length, platform.labs.length, platform.id);
    assert.ok(links.length > 0, `${platform.id} must have an entrance`);

    for (const link of links) {
      assert.ok(link.id, `${platform.id} has a missing lab id`);
      assert.ok(link.title.trim(), `${link.id} has an empty title`);
      assert.ok(link.href.trim(), `${link.id} has an empty address`);
      fileUnder(labs, link.href);
    }
  }
});

test('every built or beta project with a page is reachable from a platform or About', () => {
  const reachable = new Set();

  for (const platform of PLATFORMS) {
    for (const link of resolveLabs(platform).links) {
      reachable.add(fileUnder(labs, link.href));
    }
  }

  const about = aboutLinks();
  assert.ok(about.includes('claude-prep/'), 'Claude Prep must remain in About');
  assert.ok(about.includes('dashboard.html'), 'The owner dashboard must remain in About');

  for (const href of about) {
    const url = new URL(href, labs);
    if (url.protocol === 'file:') reachable.add(fileUnder(labs, href));
  }

  for (const project of ALL_PROJECTS) {
    if (!['built', 'beta'].includes(project.status) || !project.href) continue;
    const file = fileUnder(labs, project.href);
    assert.ok(reachable.has(file), `${project.id} is unreachable at ${project.href}`);
  }
});

test('all full-size and round WebP pictures exist', () => {
  for (const platform of PLATFORMS) {
    assert.match(platform.img, /^\.\.\/assets\/labs\/[^/]+\.webp$/);
    const round = roundPicture(platform.id);
    assert.equal(round, `../assets/labs/round/${platform.id}.webp`);

    for (const address of [platform.img, round]) {
      const file = fileUnder(pictures, address);
      assert.ok(statSync(file).size > 0, `${address} is empty`);
    }
  }
});

test('platform names, lines and entrance titles use the approved punctuation', () => {
  for (const platform of PLATFORMS) {
    const values = [
      platform.name,
      platform.line,
      ...resolveLabs(platform).links.map((link) => link.title),
    ];
    for (const value of values) {
      assert.ok(value.trim(), `${platform.id} has empty copy`);
      assert.doesNotMatch(value, /\u2014| - /, `${platform.id}: ${value}`);
    }
  }
});

test('the first picture and selected tab use the same hash rules', () => {
  for (const platform of PLATFORMS) {
    const hash = `#${platform.id}`;
    assert.equal(platformFromHash(hash), platform);
    assert.equal(initialPlatform(hash), platform);
  }

  for (const hash of ['', '#', '#your-data', '#about', '#unknown', '#contact/extra']) {
    assert.equal(platformFromHash(hash), null, hash);
    assert.equal(initialPlatform(hash), PLATFORMS[0], hash);
  }
});

test('a broken catalogue entry leaves valid links in order and reports its id once', () => {
  const projects = [
    { id: 'first', title: 'First', href: 'first.html' },
    { id: 'unbuilt', title: 'Unbuilt' },
    { id: 'empty', title: 'Empty', href: '  ' },
    { id: 'last', title: 'Last', href: 'last.html' },
  ];
  const platform = {
    labs: [
      'first',
      'absent',
      'unbuilt',
      'absent',
      'empty',
      { id: 'extra', title: 'Extra', href: 'extra.html' },
      { id: 'invalid', title: 'Invalid' },
      'last',
    ],
  };

  assert.deepEqual(resolveLabs(platform, projects), {
    links: [
      { id: 'first', title: 'First', href: 'first.html' },
      { id: 'extra', title: 'Extra', href: 'extra.html' },
      { id: 'last', title: 'Last', href: 'last.html' },
    ],
    missing: ['absent', 'unbuilt', 'empty', 'invalid'],
  });
});

test('explicit entrances preserve their ids and override catalogue titles', () => {
  const projects = [{ id: 'original', title: 'Original', href: 'original.html' }];
  const platform = {
    labs: [
      { id: 'original', title: 'Clearer', href: 'original.html' },
      { id: 'separate', title: 'Separate', href: 'separate.html' },
    ],
  };

  assert.deepEqual(resolveLabs(platform, projects), {
    links: platform.labs,
    missing: [],
  });
  assert.equal(projects[0].title, 'Original');
});
