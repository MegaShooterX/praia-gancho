// Wiki do hotsite: menu da barra, menu de línguas e a busca das listas. O conteúdo já vem escrito no HTML.
(function () {
	const $ = (s, r = document) => r.querySelector(s);
	const menu = $('#barraMenu');
	const links = $('#barraLinks');
	menu.addEventListener('click', () => {
		const aberto = links.classList.toggle('aberto');
		menu.setAttribute('aria-expanded', aberto);
	});
	const langs = $('#langs');
	document.addEventListener('click', (e) => {
		if (langs && langs.open && !langs.contains(e.target)) langs.open = false;
	});
	addEventListener('keydown', (e) => {
		if (e.key === 'Escape' && langs) langs.open = false;
	});
	langs?.addEventListener('click', (e) => {
		const a = e.target.closest('a[hreflang]');
		if (!a) return;
		try {
			localStorage.setItem('praiagancho.lang', a.getAttribute('hreflang'));
		} catch {}
	});
	// A busca esconde os cartões que não têm o texto digitado (e os grupos que ficam vazios).
	const caixa = $('#wikiBusca');
	if (!caixa) return;
	const itens = [...document.querySelectorAll('[data-q]')];
	const nada = $('#wikiNada');
	caixa.addEventListener('input', () => {
		const q = caixa.value.trim().toLowerCase();
		let n = 0;
		for (const el of itens) {
			const ok = !q || el.dataset.q.includes(q);
			el.hidden = !ok;
			if (ok) n++;
		}
		for (const g of document.querySelectorAll('.grupo-wiki')) g.hidden = !g.querySelector('[data-q]:not([hidden])');
		nada.hidden = n > 0;
	});
})();
