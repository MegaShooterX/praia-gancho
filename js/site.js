// Hotsite do Praia Gancho: a capa que se mexe, o dia e a noite, as abas, o atlas dos peixes, os trechos de jogo e o aviso de língua.
// O texto de cada página já vem escrito no HTML (ferramentas/site-paginas.py); aqui só entra o comportamento.
(function () {
	const $ = (s, r = document) => r.querySelector(s);
	const $$ = (s, r = document) => [...r.querySelectorAll(s)];
	const T = (k, v) => window.TXT.t(k, v);
	const R = window.PG_RAIZ || '';
	const REDUZ = matchMedia('(prefers-reduced-motion: reduce)').matches;

	// Entrada ao rolar: o que ganha a classe "revela" aparece quando entra na tela.
	const revelar = new IntersectionObserver(
		(es) => {
			for (const e of es) {
				if (e.isIntersecting) {
					e.target.classList.add('ve');
					revelar.unobserve(e.target);
				}
			}
		},
		{ threshold: 0.12 }
	);
	for (const e of $$('.sec-cab, .elenco li, .caps, .vitrine, .gancho-moldura, .loja, .atlas-filtros, .revela, .tags, .difs, .sec-texto-l')) {
		e.classList.add('revela');
		revelar.observe(e);
	}

	// ------------------------------------------------------------ barra e línguas
	const barra = $('#barra');
	const menu = $('#barraMenu');
	const links = $('#barraLinks');
	addEventListener('scroll', () => barra.classList.toggle('solida', scrollY > 40), { passive: true });
	menu.addEventListener('click', () => {
		const aberto = links.classList.toggle('aberto');
		menu.setAttribute('aria-expanded', aberto);
	});
	links.addEventListener('click', (e) => {
		if (e.target.closest('a')) {
			links.classList.remove('aberto');
			menu.setAttribute('aria-expanded', 'false');
		}
	});
	const obs = new IntersectionObserver(
		(es) => {
			for (const e of es) {
				if (!e.isIntersecting) continue;
				for (const a of $$('.barra-links a')) a.classList.toggle('ativo', a.getAttribute('href') === '#' + e.target.id);
			}
		},
		{ rootMargin: '-45% 0px -50% 0px' }
	);
	for (const s of $$('main section[id]')) obs.observe(s);
	// O menu de línguas fecha ao clicar fora ou com Esc.
	const langs = $('#langs');
	document.addEventListener('click', (e) => {
		if (langs && langs.open && !langs.contains(e.target)) langs.open = false;
	});
	// Guarda a língua escolhida (o aviso abaixo não insiste com quem já escolheu).
	langs?.addEventListener('click', (e) => {
		const a = e.target.closest('a[hreflang]');
		if (!a) return;
		try {
			localStorage.setItem('praiagancho.lang', a.getAttribute('hreflang'));
		} catch {}
	});

	// Aviso: a página também existe na língua do navegador (sem mandar ninguém para lá sozinho: os buscadores veem cada página como ela é).
	{
		const DE = { pt: 'pt-BR', en: 'en', es: 'es', fr: 'fr', de: 'de', it: 'it', id: 'id', in: 'id', vi: 'vi', tr: 'tr', ru: 'ru', pl: 'pl', ja: 'ja', ko: 'ko' };
		const quer = (() => {
			const n = (navigator.languages && navigator.languages[0]) || navigator.language || '';
			const [b, reg] = n.toLowerCase().split('-');
			if (b === 'zh') return /^(tw|hk|mo)$/.test(reg || '') || n.toLowerCase().includes('hant') ? 'zh-Hant' : 'zh-Hans';
			return DE[b] || null;
		})();
		const lista = window.PG_LANGS || [];
		const aqui = lista.find((l) => l.slug === (window.PG_LANG === 'pt' ? '' : window.PG_LANG));
		const alvo = lista.find((l) => l.code === quer);
		let guardada = null;
		let fechada = false;
		try {
			guardada = localStorage.getItem('praiagancho.lang');
			fechada = sessionStorage.getItem('praiagancho.sug') === '1';
		} catch {}
		if (alvo && aqui && alvo.code !== aqui.code && !fechada && !guardada) {
			const sug = (window.PG_SUG || {})[alvo.code];
			const ir = $('#sugestaoIr');
			$('#sugestaoTxt').textContent = (sug ? sug.sug : T('lang.sugestao')).replace('{lingua}', alvo.nome);
			ir.textContent = (sug ? sug.ir : T('lang.ir')).replace('{lingua}', alvo.nome);
			ir.href = R + (alvo.slug ? alvo.slug + '/' : '');
			ir.hreflang = alvo.hl;
			$('#sugestao').hidden = false;
			document.body.classList.add('com-sugestao');
			$('#sugestaoX').addEventListener('click', () => {
				$('#sugestao').hidden = true;
				document.body.classList.remove('com-sugestao');
				try {
					sessionStorage.setItem('praiagancho.sug', '1');
				} catch {}
			});
		}
	}

	// ------------------------------------------------------------ capa: camadas que se mexem, dia e noite
	const hero = $('#topo');
	const quadro = $('#quadro');
	const camadas = $$('.capa-camada', hero).map((e) => ({ e, fundo: Number(e.dataset.fundo) }));
	const toque = { x: 0, y: 0 };
	const giro = { x: 0, y: 0 };
	let meio = null;
	let arrasto = null;
	let heroVisivel = true;
	const limite = (v) => Math.max(-1, Math.min(1, v));
	if (!REDUZ) {
		addEventListener(
			'pointermove',
			(e) => {
				if (e.pointerType === 'mouse') {
					toque.x = limite((e.clientX / innerWidth) * 2 - 1);
					toque.y = limite((e.clientY / innerHeight) * 2 - 1);
				} else if (arrasto) {
					toque.x = limite((e.clientX - arrasto.x) / (innerWidth * 0.3));
					toque.y = limite((e.clientY - arrasto.y) / (innerHeight * 0.3));
				}
			},
			{ passive: true }
		);
		hero.addEventListener('pointerdown', (e) => {
			if (e.pointerType !== 'mouse') arrasto = { x: e.clientX, y: e.clientY };
		}, { passive: true });
		const solta = (e) => {
			if (e.pointerType === 'mouse') return;
			arrasto = null;
			toque.x = toque.y = 0;
		};
		addEventListener('pointerup', solta, { passive: true });
		addEventListener('pointercancel', solta, { passive: true });
		addEventListener('deviceorientation', (e) => {
			if (e.beta === null || e.gamma === null) return;
			const a = screen.orientation?.angle ?? 0;
			const x = a === 90 ? e.beta : a === 270 ? -e.beta : e.gamma;
			const y = a === 90 ? -e.gamma : a === 270 ? e.gamma : e.beta;
			if (!meio) meio = { x, y };
			meio.x += (x - meio.x) * 0.004;
			meio.y += (y - meio.y) * 0.004;
			giro.x = limite((x - meio.x) / 12);
			giro.y = limite((y - meio.y) / 12);
		});
		new IntersectionObserver((es) => (heroVisivel = es[0].isIntersecting)).observe(hero);
		let x = 0;
		let y = 0;
		let antes = 0;
		const PASSO = 0.011;
		const laco = (agora) => {
			requestAnimationFrame(laco);
			if (!heroVisivel || agora - antes < 30) return;
			const dt = Math.min(0.1, (agora - antes) / 1000);
			antes = agora;
			const s = agora / 1000;
			const querX = limite(Math.sin(s * 0.45) * 0.6 + toque.x + giro.x);
			const querY = limite(Math.sin(s * 0.31) * 0.35 + toque.y + giro.y);
			const k = 1 - Math.exp(-dt * 5);
			x += (querX - x) * k;
			y += (querY - y) * k;
			const w = quadro.offsetWidth * PASSO;
			for (const c of camadas) c.e.style.transform = `translate3d(${(-x * w * c.fundo).toFixed(2)}px, ${(-y * w * c.fundo * 0.45).toFixed(2)}px, 0)`;
		};
		requestAnimationFrame(laco);
	}
	const estrelas = $('#estrelas');
	for (let i = 0; i < 70; i++) {
		const s = document.createElement('i');
		const tam = 0.6 + Math.random() * 1.4;
		s.style.cssText = `left:${(Math.random() * 100).toFixed(1)}%;top:${(Math.random() * 100).toFixed(1)}%;width:${(tam * 0.28).toFixed(2)}%;animation-delay:${(Math.random() * 3).toFixed(1)}s;animation-duration:${(2 + Math.random() * 3).toFixed(1)}s`;
		estrelas.appendChild(s);
	}
	const dn = $('#diaNoite');
	function noite(sim) {
		hero.classList.toggle('noite', sim);
		dn.setAttribute('aria-pressed', sim);
		dn.setAttribute('aria-label', sim ? dn.dataset.dia : dn.dataset.noite);
		document.querySelector('meta[name=theme-color]').content = sim ? '#072a3c' : '#0b3a52';
	}
	dn.addEventListener('click', () => noite(!hero.classList.contains('noite')));
	{
		const h = new Date().getHours();
		noite(h >= 19 || h < 5); // o site acompanha o relógio de quem abre
	}

	// ------------------------------------------------------------ história: a carta
	const carta = $('#cartaFundo');
	let voltaFoco = null;
	function abreCarta(de) {
		voltaFoco = de || document.activeElement;
		// Refaz o cartão para as linhas aparecerem de novo, uma a uma.
		const c = $('#carta');
		const nova = c.cloneNode(true);
		c.replaceWith(nova);
		carta.hidden = false;
		nova.focus({ preventScroll: true });
		document.body.style.overflow = 'hidden';
		$('#cartaX').addEventListener('click', fechaCarta);
	}
	function fechaCarta() {
		carta.hidden = true;
		document.body.style.overflow = '';
		voltaFoco?.focus?.({ preventScroll: true });
		window.__gancho?.fim();
	}
	$('#garrafa').addEventListener('click', (e) => abreCarta(e.currentTarget));
	carta.addEventListener('click', (e) => {
		if (e.target === carta) fechaCarta();
	});
	addEventListener('keydown', (e) => {
		if (e.key !== 'Escape') return;
		if (!carta.hidden) fechaCarta();
		if (!ficha.hidden) fechaFicha();
		if (langs) langs.open = false;
	});

	// ------------------------------------------------------------ o jogo: abas
	const abas = $$('.aba', $('#abas'));
	let abaAtual = 0;
	function mostraAba(i, foco) {
		abaAtual = i;
		abas.forEach((b, n) => {
			const sel = n === i;
			b.setAttribute('aria-selected', sel);
			b.tabIndex = sel ? 0 : -1;
			if (sel && foco) b.focus();
			const p = $('#' + b.getAttribute('aria-controls'));
			if (p) p.hidden = !sel;
		});
	}
	$('#abas').addEventListener('click', (e) => {
		const b = e.target.closest('.aba');
		if (b) mostraAba(Number(b.dataset.i) - 1);
	});
	$('#abas').addEventListener('keydown', (e) => {
		const k = e.key;
		if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(k)) return;
		e.preventDefault();
		let i = abaAtual;
		if (k === 'ArrowDown' || k === 'ArrowRight') i = (i + 1) % abas.length;
		if (k === 'ArrowUp' || k === 'ArrowLeft') i = (i + abas.length - 1) % abas.length;
		if (k === 'Home') i = 0;
		if (k === 'End') i = abas.length - 1;
		mostraAba(i, true);
	});
	// O armário: tocar numa peça a faz pular.
	$$('.armario li').forEach((li) =>
		li.addEventListener('pointerenter', () => {
			li.classList.remove('pula');
			void li.offsetWidth;
			li.classList.add('pula');
		})
	);

	// ------------------------------------------------------------ mini-jogo
	{
		const bolsaEl = $('#gBolsa');
		const ICONES = ['madeira', 'plastico', 'corda', 'coco', 'folha'];
		const dica = $('#gDica');
		const aviso = $('#gAviso');
		let tAviso = 0;
		let fase = 1;
		let ultimaBolsa = {};
		const desenhaBolsa = (b, novo) => {
			bolsaEl.innerHTML = ICONES.map(
				(id) => `<li class="${id === novo ? 'pulo' : ''}"><img src="${R}img/i/${id}.webp" alt="${T('pq.item.' + id)}" title="${T('pq.item.' + id)}"><span>${b?.[id] || 0}</span></li>`
			).join('');
		};
		const ui = {
			botao: $('#gBtn'),
			escondeDica: () => dica.classList.add('some'),
			aviso(txt, ms = 1800) {
				aviso.textContent = txt;
				aviso.classList.add('on');
				clearTimeout(tAviso);
				tAviso = setTimeout(() => aviso.classList.remove('on'), ms);
			},
			bolsa(b, novo) {
				ultimaBolsa = b;
				desenhaBolsa(b, novo);
			},
			progresso(n, meta) {
				$('#gBarra').style.width = Math.min(100, (n / meta) * 100) + '%';
				$('#gConta').textContent = Math.min(n, meta) + '/' + meta;
			},
			missao(f) {
				fase = f;
				const m = $('#gMissao');
				if (f === 2) {
					m.textContent = T('pq.m2');
					$('#gBarra').style.width = '0%';
					$('#gConta').textContent = '0/1';
				} else if (f === 3) {
					m.textContent = T('pq.m3');
					$('#gBarra').style.width = '100%';
					$('#gConta').textContent = '1/1';
					$('#gFim').hidden = false;
				}
			},
			carta: () => abreCarta($('#gancho'))
		};
		desenhaBolsa({}, null);
		window.__gancho = window.Gancho.iniciar($('#gancho'), ui);
	}

	// ------------------------------------------------------------ atlas dos peixes
	const filtros = { hora: 'todos', hab: 'todos', raro: 'todos' };
	let PEIXES = [];
	const ficha = document.createElement('div');
	ficha.className = 'ficha-fundo';
	ficha.hidden = true;
	document.body.appendChild(ficha);
	let foco2 = null;
	function fechaFicha() {
		ficha.hidden = true;
		document.body.style.overflow = '';
		foco2?.focus?.({ preventScroll: true });
	}
	ficha.addEventListener('click', (e) => {
		if (e.target === ficha || e.target.closest('.ficha-x')) fechaFicha();
	});
	const nomeDe = (p) => T('fish.' + p.id);
	const faixa = (p) => `${window.TXT.cm(p.cm[0])} – ${window.TXT.cm(p.cm[1])}`;
	function abreFicha(p, de) {
		foco2 = de;
		const max = 400;
		ficha.innerHTML = `<div class="ficha painel" role="dialog" aria-modal="true" aria-labelledby="fichaT" tabindex="-1">
			<button class="ficha-x" type="button" aria-label="${T('px.fechar')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
			<div class="ficha-topo"><img src="${R}img/peixe/${p.id}.webp" alt=""><div><h3 id="fichaT">${nomeDe(p)}</h3><small class="raro-${p.raro}">${T('raro.' + p.raro)}</small></div></div>
			<dl>
				<dt>${T('px.tamanho')}</dt><dd>${faixa(p)}<div class="barra-cm" aria-hidden="true"><i style="left:${(p.cm[0] / max) * 100}%;width:${Math.max(2, ((p.cm[1] - p.cm[0]) / max) * 100)}%"></i></div></dd>
				<dt>${T('px.onde')}</dt><dd>${T('hab.' + p.habitat)}, ${T('zona.' + p.zona)}</dd>
				<dt>${T('px.quando')}</dt><dd>${T('hora.' + p.hora)}</dd>
				<dt>${T('px.clima')}</dt><dd>${p.clima ? T('clima.' + p.clima) : T('clima.nenhum')}</dd>
				<dt>${T('px.isca')}</dt><dd>${p.isca ? T('isca.' + p.isca) : T('isca.nenhuma')}</dd>
				<dt>${T('px.vara')}</dt><dd>${T('vara.' + p.vara)}</dd>
			</dl><a class="ficha-wiki" href="wiki/peixe/${p.id}/">${T('wiki.ver')} →</a></div>`;
		ficha.hidden = false;
		document.body.style.overflow = 'hidden';
		$('.ficha', ficha).focus({ preventScroll: true });
	}
	const casa = (p) => {
		if (filtros.raro !== 'todos' && String(p.raro) !== filtros.raro) return false;
		if (filtros.hab !== 'todos' && p.habitat !== filtros.hab) return false;
		if (filtros.hora !== 'todos' && p.hora !== 'qualquer' && p.hora !== filtros.hora) return false;
		return true;
	};
	function aplicaFiltros() {
		let n = 0;
		for (const p of PEIXES) {
			const b = $(`.peixe[data-id="${p.id}"]`);
			const ok = casa(p);
			b.parentElement.hidden = !ok;
			if (ok) n++;
		}
		$('#atlasConta').textContent = T('px.mostrando', { n });
		$('#atlasNada').hidden = n > 0;
	}
	function ligaChips(alvo, chave) {
		const el = $(alvo);
		el.addEventListener('click', (e) => {
			const b = e.target.closest('.chip');
			if (!b) return;
			filtros[chave] = b.dataset.v;
			for (const c of $$('.chip', el)) c.setAttribute('aria-pressed', c === b);
			aplicaFiltros();
		});
	}
	ligaChips('#fHora', 'hora');
	ligaChips('#fHab', 'hab');
	ligaChips('#fRaro', 'raro');
	$('#atlas').addEventListener('click', (e) => {
		const b = e.target.closest('.peixe');
		if (b && PEIXES.length) abreFicha(PEIXES.find((p) => p.id === b.dataset.id), b);
	});
	$('#pescar').addEventListener('click', () => {
		if (!PEIXES.length) return;
		const lista = PEIXES.filter(casa);
		const pool = lista.length ? lista : PEIXES;
		// Os raros vêm menos, como no jogo (10, 4, 1,2 e 0,3).
		const peso = [10, 4, 1.2, 0.3];
		let r = Math.random() * pool.reduce((s, p) => s + peso[p.raro], 0);
		let p = pool[0];
		for (const q of pool) {
			if ((r -= peso[q.raro]) <= 0) {
				p = q;
				break;
			}
		}
		const cm = Math.round(p.cm[0] + (p.cm[1] - p.cm[0]) * Math.pow(Math.random(), 1.7));
		const card = $(`.peixe[data-id="${p.id}"]`);
		if (card.parentElement.hidden) {
			for (const k of Object.keys(filtros)) filtros[k] = 'todos';
			for (const g of ['#fHora', '#fHab', '#fRaro']) for (const c of $$('.chip', $(g))) c.setAttribute('aria-pressed', c.dataset.v === 'todos');
			aplicaFiltros();
		}
		card.scrollIntoView({ block: 'center', behavior: REDUZ ? 'auto' : 'smooth' });
		card.classList.remove('destaque');
		void card.offsetWidth;
		card.classList.add('destaque');
		$('#atlasConta').textContent = T('px.sorteioTxt', { nome: nomeDe(p), cm });
	});
	fetch(R + 'js/peixes.json')
		.then((r) => r.json())
		.then((d) => {
			PEIXES = d;
		})
		.catch(() => {});

	// ------------------------------------------------------------ trechos de jogo
	// Cada trecho só carrega e toca quando está na tela (e só se a pessoa aceita movimento).
	const clipeObs = new IntersectionObserver(
		(es) => {
			for (const e of es) {
				const v = e.target;
				if (REDUZ) continue;
				if (e.isIntersecting) {
					if (!v.src) v.src = v.dataset.src;
					v.play().then(() => (v.previousElementSibling.style.opacity = 0)).catch(() => {});
				} else v.pause();
			}
		},
		{ threshold: 0.45 }
	);
	for (const v of $$('#clipes video')) clipeObs.observe(v);
})();
