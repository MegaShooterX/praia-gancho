// Os textos que o script da página usa (jogo do gancho, atlas, aviso de língua) vêm de js/t-<língua>.js, montado por
// ferramentas/site-paginas.py a partir de site/textos/<língua>.json e das tabelas do jogo. A página em si já vem escrita.
(function () {
	const dic = () => window.TXT_DICT || {};
	window.TXT = {
		raiz: window.PG_RAIZ || '',
		t(chave, vars) {
			let s = dic()[chave] ?? chave;
			if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
			return s;
		},
		/** Tamanho de peixe: "35 cm" ou "1,2 m" (vírgula ou ponto, como a língua escreve). */
		cm(v) {
			if (v < 100) return v + ' cm';
			const m = (Math.round(v / 10) / 10).toString();
			return (dic()._dec === ',' ? m.replace('.', ',') : m) + ' m';
		}
	};
})();
