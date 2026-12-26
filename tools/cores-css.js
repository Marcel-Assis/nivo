/* Gera o bloco de variáveis de cor de src/global.css a partir de src/tema/cores.js. Rode `node tools/cores-css.js` depois de mudar uma cor. */
const fs = require('fs');
const path = require('path');
const { CLARO, ESCURO } = require('../src/tema/cores');
const vars = t => Object.entries(t).map(([k, v]) => `--cor-${k}:${v}`).join(';');
const bloco = `/* cores:inicio (gerado por tools/cores-css.js a partir de src/tema/cores.js: não mude à mão) */
:root { ${vars(CLARO)}; color-scheme: light; }
@media (prefers-color-scheme: dark) { :root { ${vars(ESCURO)}; color-scheme: dark; } }
/* cores:fim */`;
const p = path.join(__dirname, '../src/global.css');
let css = fs.readFileSync(p, 'utf8');
if (css.includes('/* cores:inicio')) css = css.replace(/\/\* cores:inicio[\s\S]*?\/\* cores:fim \*\//, bloco);
else css = css.replace(/\/\* as cores do tema[\s\S]*?color-scheme: dark; \} \}/, bloco);
fs.writeFileSync(p, css);
console.log('global.css atualizado');
