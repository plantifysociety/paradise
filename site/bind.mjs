// Puts content into the page's existing HTML. Used by the build and by the live preview in the Tina editor.
export const get = (data, path) => path.split('.').reduce((v, k) => v?.[k], data);
export const paragraphs = (text) => (text ?? '').split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean);
export const lines = (text) => (text ?? '').split('\n').map((t) => t.trim()).filter(Boolean);

/** `src` turns a stored photo path into an address. `mark` tags an element for click-to-edit; the build leaves it out. */
export function binder(root, data, { src, mark = () => {} }) {
	const doc = root.ownerDocument ?? root;
	const write = (node, text) => { if (node.textContent !== text) node.textContent = text; };
	const b = {
		src,
		value: (path) => get(data, path),
		one: (sel, from = root) => {
			const el = from.querySelector(sel);
			if (!el) throw new Error(`index.html has no "${sel}"`);
			return el;
		},
		mark,
		text(el, path, value = get(data, path)) { write(el, value ?? ''); mark(el, path); },
		lines(el, path) {
			el.replaceChildren(...lines(get(data, path)).flatMap((t, i) => (i ? [doc.createElement('br'), ` ${t}`] : [t])));
			mark(el, path);
		},
		link(el, path) { el.setAttribute('href', get(data, path) || '#'); },
		photo(el, path, altPath) {
			const url = src(get(data, path));
			// No photo: hide the image, so it never shows as broken.
			el.toggleAttribute('hidden', !url);
			if (el.getAttribute('src') !== (url || null)) {
				if (url) el.setAttribute('src', url);
				else el.removeAttribute('src');
				// The old photo's size no longer applies.
				el.removeAttribute('width');
				el.removeAttribute('height');
			}
			if (altPath) el.setAttribute('alt', get(data, altPath) ?? '');
			mark(el, path);
		},
		/** Fits a run of matching elements to a list: reuses them in order, copies the last for extras, hides leftovers. */
		list(els, items, each) {
			els = [...els];
			if (!els.length) throw new Error('index.html has no element to repeat');
			while (els.length < items.length) {
				const copy = els.at(-1).cloneNode(true);
				els.at(-1).after(copy);
				els.push(copy);
			}
			els.forEach((el, i) => {
				if (i < items.length) { el.style.removeProperty('display'); if (!el.getAttribute('style')) el.removeAttribute('style'); each(el, items[i], i); }
				else if (i === 0) el.style.setProperty('display', 'none', 'important');
				else el.remove();
			});
		},
		paragraphs(els, path) { b.list(els, paragraphs(get(data, path)), (el, t) => { write(el, t); mark(el, path); }); },
	};
	return b;
}
