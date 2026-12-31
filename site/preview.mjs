// Shows edits on the page as they are typed in the Tina editor. Speaks the same messages as Tina's own useTina hook.
import { render } from './page.mjs';

const ID = 'plantify-page';
const { query, variables } = await (await fetch(new URL('./query.json', import.meta.url))).json();
const send = (message) => parent.postMessage(message, location.origin);

const src = (value) => (value ?? '').replace(/^\//, '');
const mark = (el, path) => el.setAttribute('data-tina-field', `${ID}---${path.startsWith('page.') ? path : `page.${path}`}`);

const style = document.createElement('style');
style.textContent = '[data-tina-field]{outline:2px dashed rgba(34,150,254,.5);outline-offset:2px}[data-tina-field]:hover{outline-color:#2296fe;cursor:pointer}'
	// An empty photo stays visible here as a blank box, so it can still be clicked to pick one.
	+ 'img[data-tina-field][hidden]{display:block!important;min-height:120px;background:#e8e4da;content:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27/%3E")}';

let quickEdit = false;
addEventListener('message', (e) => {
	if (e.source !== parent || e.origin !== location.origin) return;
	if (e.data?.type === 'quickEditEnabled') {
		quickEdit = e.data.value;
		if (quickEdit) document.head.append(style); else style.remove();
	}
	if (e.data?.type === 'updateData' && e.data.id === ID && e.data.data?.page) {
		render(document, e.data.data.page, { src, mark });
		send({ type: 'quick-edit', value: true });
	}
});
// A click opens that field in the editor, and links never leave the preview.
document.addEventListener('click', (e) => {
	const link = e.target.closest('a[href]:not([href^="#"])');
	const field = quickEdit && e.target.closest('[data-tina-field]');
	if (link || field) e.preventDefault();
	if (field) { e.stopPropagation(); send({ type: 'field:selected', fieldName: field.getAttribute('data-tina-field') }); }
}, true);

send({ type: 'open', id: ID, query, variables, data: {} });
addEventListener('pagehide', () => send({ type: 'close', id: ID }));
