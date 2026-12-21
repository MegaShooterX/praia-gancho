// O jogo do gancho do hotsite: vista de cima, como o jogo de verdade. Coisas boiam da direita para a esquerda; clicar (ou
// tocar) lança o gancho EXATAMENTE onde se clicou: se acertar uma coisa, ela vem junto; se errar, volta vazio. Nada de
// mira automática. Passada a missão (6 coisas do mar), uma garrafa com mensagem boia até a jangada: pegá-la abre a carta.
(function () {
	const T = (k, v) => window.TXT.t(k, v);
	const REDUZ = matchMedia('(prefers-reduced-motion: reduce)').matches;

	// As coisas do mar: imagem, tamanho (px na escala 1), peso do sorteio.
	const COISAS = [
		{ id: 'madeira', img: 'img/i/madeira.webp', t: 60, p: 3, bolsa: true },
		{ id: 'plastico', img: 'img/i/plastico.webp', t: 58, p: 3, bolsa: true },
		{ id: 'corda', img: 'img/i/corda.webp', t: 58, p: 2, bolsa: true },
		{ id: 'coco', img: 'img/i/coco.webp', t: 52, p: 2, bolsa: true },
		{ id: 'folha', img: 'img/i/folha.webp', t: 62, p: 2, bolsa: true },
		{ id: 'lata', img: 'img/i/lata.webp', t: 50, p: 1, bolsa: false },
		{ id: 'garrafaVidro', img: 'img/i/garrafaVidro.webp', t: 56, p: 1, bolsa: false },
		{ id: 'barril', img: 'img/camadas/barril.webp', t: 74, p: 1, bolsa: false },
		{ id: 'caixote', img: 'img/i/caixote.webp', t: 66, p: 1, bolsa: false }
	];
	const META = 6;

	function carrega(src) {
		const i = new Image();
		i.src = (window.PG_RAIZ || '') + src;
		return i;
	}

	window.Gancho = {
		iniciar(canvas, ui) {
			const ctx = canvas.getContext('2d');
			const imgs = {};
			for (const c of COISAS) imgs[c.id] = carrega(c.img);
			imgs.garrafa = carrega('img/i/garrafa.webp');
			imgs.gancho = carrega('img/i/gancho.webp');
			imgs.tubarao = carrega('img/camadas/tubarao.webp');

			let W = 0;
			let H = 0;
			let esc = 1;
			let dpr = 1;
			const mundo = {
				itens: [],
				gancho: null,
				tubarao: null,
				pops: [],
				bolsa: {},
				pegos: 0,
				fase: 1, // 1: seis coisas, 2: garrafa, 3: lida
				garrafaNoMar: false,
				t: 0,
				proxItem: 0.4,
				proxTubarao: 9,
				mira: null,
				mao: { x: 0, y: 0 },
				balanco: 0
			};
			const jangada = { x: 0, y: 0, w: 0, h: 0 };

			function medir() {
				const r = canvas.getBoundingClientRect();
				W = Math.max(280, r.width);
				H = Math.max(200, r.height);
				dpr = Math.min(2, window.devicePixelRatio || 1);
				canvas.width = Math.round(W * dpr);
				canvas.height = Math.round(H * dpr);
				esc = Math.max(0.62, Math.min(1.25, W / 960));
				jangada.w = 200 * esc;
				jangada.h = 168 * esc;
				jangada.x = Math.max(W * 0.17, jangada.w * 0.5 + 16);
				jangada.y = H * 0.56;
				mundo.mao.x = jangada.x + jangada.w * 0.5 - 14 * esc;
				mundo.mao.y = jangada.y - 6 * esc;
			}

			const peso = COISAS.reduce((s, c) => s + c.p, 0);
			function sorteia() {
				let r = Math.random() * peso;
				for (const c of COISAS) if ((r -= c.p) <= 0) return c;
				return COISAS[0];
			}
			function nova(c, especial) {
				const t = (especial ? 72 : c.t) * esc;
				const area = H - 120 * esc;
				mundo.itens.push({
					c: especial ? { id: 'garrafa', img: '', t: 72 } : c,
					x: W + t,
					y: 70 * esc + Math.random() * area,
					t,
					vx: -(especial ? 34 : 36 + Math.random() * 44) * esc,
					fase: Math.random() * 6.28,
					rot: Math.random() * 6.28,
					gira: (Math.random() - 0.5) * 0.7,
					especial: !!especial
				});
			}

			// ---- entrada
			function alvoDe(e) {
				const r = canvas.getBoundingClientRect();
				return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
			}
			function lanca(x, y) {
				if (mundo.gancho) return;
				ui.escondeDica();
				const m = mundo.mao;
				let dx = x - m.x;
				let dy = y - m.y;
				let d = Math.hypot(dx, dy);
				if (d < 24 * esc) return;
				const max = W * 0.78;
				if (d > max) {
					dx = (dx / d) * max;
					dy = (dy / d) * max;
					d = max;
				}
				mundo.gancho = { x: m.x, y: m.y, tx: m.x + dx, ty: m.y + dy, fase: 'ida', item: null, vazio: false, ang: Math.atan2(dy, dx), tremor: 0 };
			}
			canvas.addEventListener('pointerdown', (e) => {
				e.preventDefault();
				const a = alvoDe(e);
				mundo.mira = a;
				lanca(a.x, a.y);
			});
			canvas.addEventListener('pointermove', (e) => {
				if (e.pointerType === 'mouse' || e.buttons) mundo.mira = alvoDe(e);
			});
			canvas.addEventListener('pointerleave', () => {
				mundo.mira = null;
			});
			// Teclado: espaço ou Enter lança na coisa mais perto.
			function maisPerto() {
				let melhor = null;
				let md = 1e9;
				for (const it of mundo.itens) {
					if (it.preso || it.x > W - 10 || it.x < jangada.x + jangada.w * 0.5) continue;
					const d = Math.hypot(it.x - mundo.mao.x, it.y - mundo.mao.y);
					if (d < md && d < W * 0.78) {
						md = d;
						melhor = it;
					}
				}
				return melhor;
			}
			function lancaNoMaisPerto() {
				const it = maisPerto();
				if (it) lanca(it.x + it.vx * 0.5, it.y);
			}
			canvas.addEventListener('keydown', (e) => {
				if (e.key === ' ' || e.key === 'Enter') {
					e.preventDefault();
					lancaNoMaisPerto();
				}
			});
			ui.botao?.addEventListener('click', lancaNoMaisPerto);

			// ---- regras
			function chegou(g) {
				// Acerto: a coisa cujo centro está dentro do raio do gancho (a mais perto). O tubarão também.
				const raio = 40 * esc;
				if (mundo.tubarao && Math.hypot(mundo.tubarao.x - g.x, mundo.tubarao.y - g.y) < raio + 30 * esc) {
					g.vazio = true;
					g.tremor = 0.7;
					mundo.tubarao.susto = 2.2;
					ui.aviso(T('pq.tubarao'));
					return;
				}
				let melhor = null;
				let md = raio;
				for (const it of mundo.itens) {
					if (it.preso) continue;
					const d = Math.hypot(it.x - g.x, it.y - g.y);
					if (d < md) {
						md = d;
						melhor = it;
					}
				}
				if (melhor) {
					melhor.preso = true;
					g.item = melhor;
				} else {
					g.vazio = true;
					ui.aviso(T('pq.miss'), 900);
				}
			}
			function recolhe(it) {
				const id = it.c.id;
				mundo.pops.push({ x: mundo.mao.x, y: mundo.mao.y - 14, txt: '+1 ' + T('pq.item.' + id), t: 0 });
				if (id === 'garrafa') {
					mundo.fase = 3;
					ui.missao(3);
					ui.carta();
					return;
				}
				const def = COISAS.find((c) => c.id === id);
				if (def && def.bolsa) {
					mundo.bolsa[id] = (mundo.bolsa[id] || 0) + 1;
					ui.bolsa(mundo.bolsa, id);
				}
				if (mundo.fase === 1) {
					mundo.pegos++;
					ui.progresso(mundo.pegos, META);
					if (mundo.pegos >= META) {
						mundo.fase = 2;
						ui.missao(2);
						mundo.garrafaNoMar = true;
						nova(null, true);
					}
				}
			}

			// ---- passo
			function passo(dt) {
				mundo.t += dt;
				mundo.balanco = Math.sin(mundo.t * 1.7) * 0.012;
				mundo.proxItem -= dt;
				const vivos = mundo.itens.filter((i) => !i.especial).length;
				if (mundo.proxItem <= 0 && vivos < 7) {
					nova(sorteia());
					mundo.proxItem = 1.1 + Math.random() * 1.4;
				}
				// A garrafa volta a boiar se passou sem ser pega.
				if (mundo.fase === 2 && !mundo.itens.some((i) => i.especial)) nova(null, true);

				for (const it of mundo.itens) {
					if (it.preso) continue;
					it.x += it.vx * dt;
					it.rot += it.gira * dt;
					it.y += Math.sin(mundo.t * 1.4 + it.fase) * 5 * dt * esc;
				}
				mundo.itens = mundo.itens.filter((i) => i.preso || i.x > -i.t);

				mundo.proxTubarao -= dt;
				if (!mundo.tubarao && mundo.proxTubarao <= 0) {
					const vindoDaDireita = Math.random() < 0.6;
					mundo.tubarao = { x: vindoDaDireita ? W + 80 : jangada.x + jangada.w + 60, y: H * (0.3 + Math.random() * 0.5), vx: (vindoDaDireita ? -1 : 1) * 62 * esc, fase: 0, susto: 0 };
				}
				const s = mundo.tubarao;
				if (s) {
					s.fase += dt;
					s.x += s.vx * (s.susto > 0 ? 2.6 : 1) * dt;
					s.y += Math.sin(s.fase * 1.6) * 16 * dt * esc;
					s.susto = Math.max(0, s.susto - dt);
					if (s.x < -90 || s.x > W + 130) {
						mundo.tubarao = null;
						mundo.proxTubarao = 12 + Math.random() * 10;
					}
				}

				const g = mundo.gancho;
				if (g) {
					const vel = (g.fase === 'ida' ? 1300 : g.item ? 820 : 1100) * esc;
					const alvoX = g.fase === 'ida' ? g.tx : mundo.mao.x;
					const alvoY = g.fase === 'ida' ? g.ty : mundo.mao.y;
					const dx = alvoX - g.x;
					const dy = alvoY - g.y;
					const d = Math.hypot(dx, dy);
					const passoPx = vel * dt;
					if (d <= passoPx) {
						g.x = alvoX;
						g.y = alvoY;
						if (g.fase === 'ida') {
							chegou(g);
							g.fase = 'volta';
							g.pausa = 0.12;
						} else {
							if (g.item) {
								mundo.itens = mundo.itens.filter((i) => i !== g.item);
								recolhe(g.item);
							}
							mundo.gancho = null;
						}
					} else if (g.pausa > 0) {
						g.pausa -= dt;
					} else {
						g.x += (dx / d) * passoPx;
						g.y += (dy / d) * passoPx;
						if (g.fase === 'volta') g.ang = Math.atan2(g.y - mundo.mao.y, g.x - mundo.mao.x);
					}
					g.tremor = Math.max(0, g.tremor - dt);
					if (g.item) {
						g.item.x = g.x;
						g.item.y = g.y;
					}
				}
				for (const p of mundo.pops) p.t += dt;
				mundo.pops = mundo.pops.filter((p) => p.t < 1.3);
			}

			// ---- desenho
			function agua(ctx) {
				const gr = ctx.createLinearGradient(0, 0, 0, H);
				gr.addColorStop(0, '#2fb3c2');
				gr.addColorStop(0.5, '#1789a8');
				gr.addColorStop(1, '#0e6486');
				ctx.fillStyle = gr;
				ctx.fillRect(0, 0, W, H);
				// Luz que dança na água.
				ctx.save();
				ctx.globalCompositeOperation = 'lighter';
				for (let i = 0; i < 26; i++) {
					const bx = (i * 173.3) % W;
					const by = (i * 97.7) % H;
					const x = (bx + Math.sin(mundo.t * 0.3 + i) * 30 + mundo.t * 8 * ((i % 3) + 1)) % (W + 120) - 60;
					const y = by + Math.sin(mundo.t * 0.6 + i * 2) * 8;
					const a = 0.05 + 0.05 * Math.sin(mundo.t * 0.9 + i * 1.7);
					ctx.strokeStyle = `rgba(255,255,255,${Math.max(0.02, a + 0.04)})`;
					ctx.lineWidth = 2.4 * esc;
					ctx.beginPath();
					ctx.ellipse(x, y, (30 + (i % 5) * 9) * esc, (6 + (i % 3) * 2) * esc, 0, Math.PI * 1.05, Math.PI * 1.95);
					ctx.stroke();
				}
				ctx.restore();
				// Fundo escuro nas bordas.
				const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.7);
				v.addColorStop(0, 'rgba(0,30,50,0)');
				v.addColorStop(1, 'rgba(0,30,50,0.32)');
				ctx.fillStyle = v;
				ctx.fillRect(0, 0, W, H);
			}

			function desenhaJangada(ctx) {
				const { x, y, w, h } = jangada;
				ctx.save();
				ctx.translate(x, y + Math.sin(mundo.t * 1.7) * 3 * esc);
				ctx.rotate(mundo.balanco);
				// espuma e sombra
				ctx.fillStyle = 'rgba(0,40,60,0.28)';
				ctx.beginPath();
				ctx.ellipse(6 * esc, 14 * esc, w * 0.62, h * 0.6, 0, 0, 6.3);
				ctx.fill();
				ctx.strokeStyle = 'rgba(255,255,255,0.45)';
				ctx.lineWidth = 3 * esc;
				ctx.beginPath();
				ctx.roundRect(-w / 2 - 6 * esc, -h / 2 - 6 * esc, w + 12 * esc, h + 12 * esc, 14 * esc);
				ctx.stroke();
				// tábuas
				const cols = 4;
				const lin = 3;
				const cw = w / cols;
				const ch = h / lin;
				for (let j = 0; j < lin; j++) {
					for (let i = 0; i < cols; i++) {
						const px = -w / 2 + i * cw;
						const py = -h / 2 + j * ch;
						const tom = (i * 3 + j * 5) % 3;
						ctx.fillStyle = ['#c98d4a', '#bf8140', '#d19853'][tom];
						ctx.beginPath();
						ctx.roundRect(px + 1.5, py + 1.5, cw - 3, ch - 3, 5 * esc);
						ctx.fill();
						ctx.strokeStyle = 'rgba(80,45,15,0.55)';
						ctx.lineWidth = 1.6 * esc;
						ctx.stroke();
						ctx.strokeStyle = 'rgba(100,60,20,0.35)';
						ctx.lineWidth = 1;
						for (let k = 1; k < 4; k++) {
							ctx.beginPath();
							ctx.moveTo(px + 6, py + (ch * k) / 4);
							ctx.lineTo(px + cw - 6, py + (ch * k) / 4 + ((i + k) % 2) * 2);
							ctx.stroke();
						}
					}
				}
				// cordas nas junções
				ctx.strokeStyle = '#efdca8';
				ctx.lineWidth = 4 * esc;
				for (let i = 1; i < cols; i++) {
					ctx.beginPath();
					ctx.moveTo(-w / 2 + i * cw, -h / 2);
					ctx.lineTo(-w / 2 + i * cw, h / 2);
					ctx.stroke();
				}
				// náufrago visto de cima, de chapéu de palha, virado para onde mira
				const m = { x: mundo.mira ? mundo.mira.x : x + w, y: mundo.mira ? mundo.mira.y : y };
				const ang = Math.atan2(m.y - y, m.x - x);
				ctx.translate(w * 0.12, 0);
				ctx.fillStyle = 'rgba(0,0,0,0.22)';
				ctx.beginPath();
				ctx.ellipse(3, 6, 18 * esc, 13 * esc, 0, 0, 6.3);
				ctx.fill();
				ctx.fillStyle = '#4fa05a';
				ctx.beginPath();
				ctx.ellipse(0, 0, 11 * esc, 17 * esc, ang + Math.PI / 2, 0, 6.3);
				ctx.fill();
				ctx.fillStyle = '#e2a06c';
				ctx.beginPath();
				ctx.arc(0, 0, 8.5 * esc, 0, 6.3);
				ctx.fill();
				ctx.fillStyle = '#e8c868';
				ctx.beginPath();
				ctx.arc(0, 0, 16 * esc, 0, 6.3);
				ctx.fill();
				ctx.strokeStyle = '#a77b2c';
				ctx.lineWidth = 2;
				ctx.stroke();
				ctx.fillStyle = '#d6b050';
				ctx.beginPath();
				ctx.arc(0, 0, 8.5 * esc, 0, 6.3);
				ctx.fill();
				ctx.strokeStyle = '#c4452e';
				ctx.lineWidth = 3 * esc;
				ctx.stroke();
				ctx.restore();
			}

			function desenhaItem(ctx, it) {
				const img = it.especial ? imgs.garrafa : imgs[it.c.id];
				if (!img || !img.complete || !img.naturalWidth) return;
				const prop = img.naturalHeight / img.naturalWidth;
				const w = it.t;
				const h = it.t * prop;
				ctx.save();
				ctx.translate(it.x, it.y);
				ctx.rotate(it.rot * (it.c.id === 'barril' ? 0.15 : 1));
				if (it.especial) {
					const pulso = 0.5 + 0.5 * Math.sin(mundo.t * 4);
					const brilho = ctx.createRadialGradient(0, 0, 4, 0, 0, w * 0.95);
					brilho.addColorStop(0, `rgba(255,236,150,${0.55 + pulso * 0.3})`);
					brilho.addColorStop(1, 'rgba(255,236,150,0)');
					ctx.fillStyle = brilho;
					ctx.beginPath();
					ctx.arc(0, 0, w * 0.95, 0, 6.3);
					ctx.fill();
				}
				ctx.shadowColor = 'rgba(0,40,60,0.4)';
				ctx.shadowBlur = 8;
				ctx.shadowOffsetY = 6;
				ctx.drawImage(img, -w / 2, -h / 2, w, h);
				ctx.restore();
				// anel de espuma
				if (!it.preso) {
					ctx.strokeStyle = 'rgba(255,255,255,0.35)';
					ctx.lineWidth = 2 * esc;
					ctx.beginPath();
					ctx.ellipse(it.x, it.y + w * 0.12, w * 0.55, w * 0.22, 0, 0, 6.3);
					ctx.stroke();
				}
			}

			function desenhaTubarao(ctx) {
				const s = mundo.tubarao;
				const img = imgs.tubarao;
				if (!s || !img.complete) return;
				const w = 84 * esc;
				const h = w * (img.naturalHeight / img.naturalWidth);
				ctx.save();
				ctx.translate(s.x, s.y);
				ctx.strokeStyle = 'rgba(255,255,255,0.4)';
				ctx.lineWidth = 2 * esc;
				ctx.beginPath();
				ctx.ellipse(-s.vx * 0.25, 10 * esc, w * 0.9, w * 0.14, 0, 0, 6.3);
				ctx.stroke();
				if (s.vx > 0) ctx.scale(-1, 1);
				if (s.susto > 0) ctx.rotate(Math.sin(mundo.t * 40) * 0.12);
				ctx.drawImage(img, -w / 2, -h / 2, w, h);
				ctx.restore();
			}

			function desenhaGancho(ctx) {
				const g = mundo.gancho;
				if (!g) return;
				const m = mundo.mao;
				const dx = g.x - m.x;
				const dy = g.y - m.y;
				const len = Math.hypot(dx, dy);
				const folga = g.fase === 'ida' ? 0.1 : g.item ? 0.04 : 0.06;
				const ox = g.tremor > 0 ? Math.sin(mundo.t * 60) * 4 : 0;
				ctx.save();
				ctx.lineCap = 'round';
				for (const [cor, lw] of [['#6b4a1d', 6 * esc], ['#efdca8', 3.6 * esc]]) {
					ctx.strokeStyle = cor;
					ctx.lineWidth = lw;
					ctx.beginPath();
					ctx.moveTo(m.x, m.y);
					ctx.quadraticCurveTo((m.x + g.x) / 2 + ox, (m.y + g.y) / 2 + len * folga, g.x, g.y);
					ctx.stroke();
				}
				const img = imgs.gancho;
				if (img.complete) {
					const s = 50 * esc;
					ctx.translate(g.x, g.y);
					ctx.rotate(g.ang + Math.PI / 2 + (g.vazio ? Math.sin(mundo.t * 30) * 0.2 : 0));
					ctx.shadowColor = 'rgba(0,40,60,0.45)';
					ctx.shadowBlur = 6;
					ctx.shadowOffsetY = 5;
					ctx.drawImage(img, -s / 2, -s * 0.78, s, s);
				}
				ctx.restore();
			}

			function desenhaMira(ctx) {
				const a = mundo.mira;
				if (!a || mundo.gancho) return;
				const r = 40 * esc;
				ctx.save();
				ctx.strokeStyle = 'rgba(255,250,240,0.9)';
				ctx.lineWidth = 2.6 * esc;
				ctx.setLineDash([7 * esc, 6 * esc]);
				ctx.lineDashOffset = -mundo.t * 20;
				ctx.beginPath();
				ctx.arc(a.x, a.y, r, 0, 6.3);
				ctx.stroke();
				ctx.setLineDash([]);
				ctx.beginPath();
				ctx.moveTo(a.x - 6, a.y);
				ctx.lineTo(a.x + 6, a.y);
				ctx.moveTo(a.x, a.y - 6);
				ctx.lineTo(a.x, a.y + 6);
				ctx.stroke();
				ctx.restore();
			}

			function desenhaPops(ctx) {
				ctx.save();
				ctx.textAlign = 'center';
				ctx.font = `900 ${Math.round(20 * esc)}px Nunito, system-ui, sans-serif`;
				ctx.lineJoin = 'round';
				for (const p of mundo.pops) {
					const k = p.t / 1.3;
					ctx.globalAlpha = 1 - k * k;
					ctx.lineWidth = 5;
					ctx.strokeStyle = 'rgba(7,42,60,0.9)';
					ctx.strokeText(p.txt, p.x, p.y - k * 56 * esc);
					ctx.fillStyle = '#bdf0a8';
					ctx.fillText(p.txt, p.x, p.y - k * 56 * esc);
				}
				ctx.restore();
			}

			function quadro() {
				ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
				agua(ctx);
				for (const it of mundo.itens) if (!it.preso) desenhaItem(ctx, it);
				desenhaTubarao(ctx);
				desenhaJangada(ctx);
				for (const it of mundo.itens) if (it.preso) desenhaItem(ctx, it);
				desenhaGancho(ctx);
				desenhaMira(ctx);
				desenhaPops(ctx);
			}

			// ---- laço (só enquanto a seção está na tela)
			let rodando = false;
			let antes = 0;
			function laco(agora) {
				if (!rodando) return;
				requestAnimationFrame(laco);
				const dt = Math.min(0.05, (agora - antes) / 1000 || 0.016);
				antes = agora;
				passo(dt);
				quadro();
			}
			function liga() {
				if (rodando) return;
				rodando = true;
				antes = performance.now();
				requestAnimationFrame(laco);
			}
			function desliga() {
				rodando = false;
			}
			new IntersectionObserver((es) => (es[0].isIntersecting ? liga() : desliga()), { threshold: 0.05 }).observe(canvas);
			new ResizeObserver(() => {
				medir();
				if (!rodando) quadro();
			}).observe(canvas);
			medir();
			// Já com algumas coisas boiando, para a tela não começar vazia.
			for (let i = 0; i < 4; i++) {
				nova(sorteia());
				const it = mundo.itens[mundo.itens.length - 1];
				it.x = W * (0.42 + i * 0.13);
			}
			quadro();
			if (REDUZ) mundo.t = 0;

			return {
				/** Depois da carta: o jogo segue livre. */
				fim() {
					mundo.fase = 3;
				}
			};
		}
	};
})();
