import { binder, paragraphs } from './bind.mjs';

const monthName = (date) => new Date(`${date}T12:00:00Z`).toLocaleString('en-US', { month: 'long', timeZone: 'UTC' });

/** Fills index.html from content/page.json. */
export function render(document, data, options) {
	const b = binder(document, data, options);
	const { one, text, photo, link } = b;
	const items = (path) => b.value(path) ?? [];
	const focus = (el, value) => { if (value) el.style.objectPosition = value; else el.removeAttribute('style'); };

	/** Paragraphs that may hold links written as [words](address). */
	const rich = (value) => paragraphs(value).map((t) => {
		const p = document.createElement('p');
		for (const part of t.split(/(\[[^\]]+\]\(https?:[^)\s]+\))/)) {
			const m = part.match(/^\[([^\]]+)\]\((.+)\)$/);
			if (!m) { p.append(part); continue; }
			const a = document.createElement('a');
			a.href = m[2];
			a.target = '_top';
			a.textContent = m[1];
			p.append(a);
		}
		return p;
	});

	for (const sel of ['meta[name=description]', 'meta[property="og:description"]']) one(sel).setAttribute('content', b.value('description') ?? '');

	const hero = one('.pd-hero');
	const slides = items('hero.photos').filter((s) => s?.photo);
	text(one('h1', hero), 'hero.heading');
	text(one('.pd-hero__line span', hero), 'hero.line');
	if (slides.length) {
		const still = one('.pd-hero__still', hero);
		photo(still, 'hero.photos.0.photo', 'hero.photos.0.photoAlt');
		focus(still, slides[0].photoFocus);
		one('.pd-hero__motion', hero).dataset.slides = JSON.stringify(slides.map((s) => ({ src: b.src(s.photo), focus: s.photoFocus || undefined })));
	}

	const happens = one('.pd-happens');
	text(one('h2', happens), 'happens.heading');
	b.list(happens.querySelectorAll('.pd-door'), items('happens.items'), (el, door, i) => {
		const at = `happens.items.${i}`;
		if (i > 0) el.classList.remove('is-open');
		text(one('.pd-door__title', el), `${at}.title`);
		text(one('.pd-door__meta', el), `${at}.meta`);
		b.paragraphs(el.querySelectorAll('.pd-door__body p'), `${at}.text`);
		const photos = door.photos ?? [];
		b.list(el.querySelectorAll('.pd-door__layer img'), photos, (img, p, k) => {
			img.classList.toggle('is-shown', k === 0);
			if (!img.classList.length) img.removeAttribute('class');
			photo(img, `${at}.photos.${k}.photo`);
			// Only the first photo is described; the rest are a slideshow behind it.
			img.setAttribute('alt', k === 0 ? p.photoAlt ?? '' : '');
			focus(img, p.photoFocus);
		});
		b.list(el.querySelectorAll('.pd-door__ticks i'), photos, () => {});
	});

	const program = one('.pd-gwu');
	const banner = one('.pd-gwu__bar-bg img', program);
	photo(banner, 'program.photo');
	focus(banner, b.value('program.photoFocus'));
	text(one('h2', program), 'program.heading');
	text(one('.pd-gwu__bar-text span', program), 'program.label');
	text(one('.pd-gwu__intro', program), 'program.text');
	text(one('.pd-gwu__more', program), 'program.linkLabel');
	link(one('.pd-gwu__more', program), 'program.link');
	text(one('.pd-gwu__credit', program), 'program.credit');

	// One list of days, grouped here by month in date order.
	const days = items('schedule.days').map((day, index) => ({ day, index })).filter(({ day }) => /^\d{4}-\d\d-\d\d$/.test(day?.date ?? '')).sort((x, y) => x.day.date.localeCompare(y.day.date));
	const months = [...new Set(days.map(({ day }) => day.date.slice(0, 7)))];
	b.list(program.querySelectorAll('.gs__month-block'), months, (block, month) => {
		one('.gs__month h3', block).textContent = monthName(`${month}-01`);
		text(one('.gs__month span', block), 'schedule.hours');
		b.list(block.querySelectorAll('.gs-row'), days.filter(({ day }) => day.date.startsWith(month)), (row, { day, index }) => {
			const at = `schedule.days.${index}`;
			row.dataset.date = day.date;
			row.style.setProperty('--glow', day.color || '#6E6A5F');
			one('.gs-row__d', row).firstChild.data = String(Number(day.date.slice(8)));
			b.mark(one('.gs-row__d', row), `${at}.date`);
			const tag = one('.gs-row__tag', row);
			text(tag, `${at}.kind`);
			tag.classList.toggle('themed', day.kind !== 'Workday');
			text(one('h4', row), `${at}.title`);
			text(one('summary p', row), `${at}.text`);
			photo(one('.gs-row__bg img', row), `${at}.photo`);
			const more = one('.gs-row__more', row);
			const pics = (day.photos ?? []).filter((p) => p?.photo).map((p) => {
				const img = document.createElement('img');
				img.setAttribute('src', b.src(p.photo));
				img.setAttribute('alt', p.photoAlt ?? '');
				img.setAttribute('loading', 'lazy');
				return img;
			});
			const strip = document.createElement('div');
			strip.className = 'gs-row__pics';
			strip.append(...pics);
			more.replaceChildren(...(pics.length ? [strip] : []), ...rich(day.more));
			b.mark(more, `${at}.more`);
		});
	});
	if (months.length) {
		const [year, month] = months.at(-1).split('-').map(Number);
		one('.gs__empty', program).textContent = `${monthName(new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10))} dates coming soon.`;
	}
	text(one('.gs__note:not(.gs__empty)', program), 'schedule.note');

	// The rail repeats its photos once so it can scroll without a gap, and the viewer has a thumbnail of each.
	const feed = one('.pd-feed');
	const rail = items('feed.photos').filter((p) => p?.photo);
	text(one('h2', feed), 'feed.heading');
	text(one('.pd-feed__head p', feed), 'feed.text');
	const tile = (copy) => (el, p, i) => {
		el.dataset.i = i;
		el.setAttribute('aria-label', `Open photo: ${p.photoAlt ?? ''}`);
		photo(one('img', el), `feed.photos.${i}.photo`);
		one('img', el).setAttribute('alt', copy ? '' : p.photoAlt ?? '');
	};
	b.list(feed.querySelectorAll('.pd-feed__item:not([aria-hidden])'), rail, tile(false));
	b.list(feed.querySelectorAll('.pd-feed__item[aria-hidden]'), rail, tile(true));
	b.list(feed.querySelectorAll('.pd-lb__thumb'), rail, (el, p, i) => {
		el.dataset.i = i;
		el.setAttribute('aria-label', `Photo ${i + 1}: ${p.photoAlt ?? ''}`);
		photo(one('img', el), `feed.photos.${i}.photo`);
	});

	const visit = one('.pi-visit');
	text(one('h2', visit), 'visit.heading');
	b.list(visit.querySelectorAll('.pi-visit__row'), items('visit.facts'), (el, f, i) => {
		text(one('dt', el), `visit.facts.${i}.title`);
		text(one('dd', el), `visit.facts.${i}.text`);
	});
	for (const a of document.querySelectorAll('.pd-hero__line a, .pi-visit a.pi-btn')) link(a, 'visit.directions');
	photo(one('.pi-visit__media img', visit), 'visit.photo', 'visit.photoAlt');
	text(one('figcaption', visit), 'visit.caption');
	const map = `https://www.google.com/maps?q=${encodeURIComponent(b.value('visit.mapSearch') ?? '').replaceAll('%20', '+').replaceAll('%2C', ',')}&z=16&output=embed`;
	if (one('.pi-visit__map', visit).getAttribute('src') !== map) one('.pi-visit__map', visit).setAttribute('src', map);

	const lot = one('.pd-lot');
	text(one('h2', lot), 'lot.heading');
	b.paragraphs(lot.querySelectorAll('.pd-lot__body p'), 'lot.text');
	text(one('.pd-lot__fine', lot), 'lot.note');
	const video = one('.pd-lot__video', lot);
	video.setAttribute('poster', b.src(b.value('lot.photo')));
	video.setAttribute('aria-label', b.value('lot.photoAlt') ?? '');
	for (const [name, path] of [['srcLarge', 'lot.video'], ['srcSmall', 'lot.videoSmall']]) {
		const value = b.value(path) || b.value('lot.video');
		if (value) video.dataset[name] = b.src(value);
		else delete video.dataset[name];
	}

	const touch = one('.pd-touch');
	text(one('h2', touch), 'touch.heading');
	text(one('label', touch), 'touch.text');
	text(one('button', touch), 'touch.button');
}
