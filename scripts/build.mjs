// Builds the published page into _site/: index.html filled from content/page.json, the photos, and the Tina editor if it was built.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { JSDOM } from 'jsdom';
import sharp from 'sharp';
import { render } from '../site/page.mjs';

const OUT = '_site';
const FOLDERS = ['uploads', 'brand'];
const MAX_BYTES = 1_000_000;
const MAX_EDGE = 2400;

// Tina stores a photo as /uploads/name.jpg, or as its own media address when editing in the cloud.
const local = (value) => (value ?? '').replace(/^https:\/\/assets\.tina(?:js)?\.io\/[^/]+\/(?:__staging\/.+?\/__file\/)?(?:uploads\/)?/, 'uploads/').replace(/^\//, '');

const data = JSON.parse(readFileSync('content/page.json', 'utf8'));
const missing = new Set();
const src = (value) => {
	const path = local(value);
	if (path && !/^https?:/.test(path) && !existsSync(decodeURI(path))) missing.add(path);
	return path;
};
const dom = new JSDOM(readFileSync('index.html', 'utf8'));
render(dom.window.document, data, { src });
if (missing.size) {
	console.error(`Not published. These files are named in content/page.json but are not in the repository:\n${[...missing].join('\n')}`);
	process.exit(1);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
for (const folder of FOLDERS) cpSync(folder, join(OUT, folder), { recursive: true });

// Photos straight from a phone or camera are resized for the web. The originals stay as they are.
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
for (const file of FOLDERS.flatMap((f) => walk(join(OUT, f)))) {
	const type = { '.jpg': 'jpeg', '.jpeg': 'jpeg', '.png': 'png', '.webp': 'webp', '.avif': 'avif' }[extname(file).toLowerCase()];
	if (!type || statSync(file).size <= MAX_BYTES) continue;
	const small = await sharp(readFileSync(file)).rotate().resize(MAX_EDGE, MAX_EDGE, { fit: 'inside', withoutEnlargement: true }).toFormat(type, { quality: 80 }).toBuffer();
	if (small.length < statSync(file).size) writeFileSync(file, small);
}

let html = dom.serialize();
if (existsSync('admin/index.html')) {
	cpSync('admin', join(OUT, 'admin'), { recursive: true });
	cpSync('site', join(OUT, 'edit'), { recursive: true });
	const queries = readFileSync('tina/__generated__/queries.gql', 'utf8').match(/query page\([\s\S]*?\n}/)[0];
	const query = `${queries}\n${readFileSync('tina/__generated__/frags.gql', 'utf8')}`;
	writeFileSync(join(OUT, 'edit/query.json'), JSON.stringify({ query, variables: { relativePath: 'page.json' } }));
	// Loads the live preview only inside the Tina editor, never for visitors or inside plantify.org.
	html = html.replace('</body>', () => `<script type="module">let editor=false;try{editor=self!==top&&parent.location.origin===location.origin}catch{}if(editor)import('./edit/preview.mjs')</script>\n</body>`);
}
writeFileSync(join(OUT, 'index.html'), html);
writeFileSync(join(OUT, '.nojekyll'), '');
console.log(`Built ${OUT}/${existsSync('admin/index.html') ? ' with the Tina editor' : ' without the Tina editor'}.`);
