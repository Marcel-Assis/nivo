/* Frente 02 · onde a rotina e a escala ficam: no aparelho (AsyncStorage, chave nivo-rotina-v1), como o resto do Nivo antes do login.
   Subir para o banco é o lote D da frente 02 (com o ok do Marcel ou do Gus). As telas leem e mudam só por aqui. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';
import { ROTINA_INICIAL, type ConfigRotina, type TipoDeDia } from './dias';
import { mudou, registrarFonte } from '../habitos/fonte02';
import { desfazerDia, trocarDias, trocarEscala, type Escala, type Mudanca } from './escala';
import { aoTrocarConta } from '../../conta/dono';

const CHAVE = 'nivo-rotina-v1';
export const ROTINA_VAZIA: ConfigRotina = { tipos: ROTINA_INICIAL, escalas: [], mudancas: {}, trabalho: 'util', folga: 'folga', saidaDaNoite: 'descanso' };

let estado: ConfigRotina = ROTINA_VAZIA;
let lido = false;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach(f => f());

function gravar(novo: ConfigRotina, daPessoa = true) {
  estado = novo;
  avisar();
  if (daPessoa) mudou('rotina');
  AsyncStorage.setItem(CHAVE, JSON.stringify(novo)).catch(() => {});
}

let leitura: Promise<void> | null = null;
function ler() {
  if (leitura) return leitura;
  lido = true;
  leitura = AsyncStorage.getItem(CHAVE)
    .then(t => { if (t) estado = { ...ROTINA_VAZIA, ...JSON.parse(t) }; })
    .catch(() => {})
    .then(avisar);
  return leitura;
}
/* outra conta entrou neste aparelho: começa do vazio (src/conta/dono.ts) */
aoTrocarConta(() => {
  estado = ROTINA_VAZIA;
  leitura = null;
  lido = false;
  avisar();
});
/* sobe e desce pelo banco (frente 02, tabela dados02); o Sincronizar02 chama (ver registrarHabitos02 em habitos/guardar.ts) */
export function registrarRotina02() {
  registrarFonte('rotina', { pronta: ler, ler: () => estado, aplicar: v => gravar({ ...ROTINA_VAZIA, ...(v as ConfigRotina) }, false) });
}
registrarRotina02();

export function useRotina() {
  useEffect(() => { ler(); }, []);
  const c = useSyncExternalStore(f => (ouvintes.add(f), () => ouvintes.delete(f)), () => estado, () => estado);
  return {
    rotina: c,
    temEscala: c.escalas.length > 0,
    /* a escala nova vale a partir de "desde"; o passado fica como estava */
    mudarEscala: (desde: string, e: Escala) => gravar({ ...c, escalas: trocarEscala(c.escalas, desde, e) }),
    mudarDia: (dia: string, m: Mudanca) => gravar({ ...c, mudancas: { ...desfazerDia(c.mudancas, dia), [dia]: m } }),
    trocar: (a: string, b: string) => gravar({ ...c, mudancas: trocarDias(desfazerDia(desfazerDia(c.mudancas, a), b), a, b) }),
    desfazer: (dia: string) => gravar({ ...c, mudancas: desfazerDia(c.mudancas, dia) }),
    /* volta o estado anterior inteiro (o Desfazer do aviso) */
    voltar: (antes: ConfigRotina) => gravar(antes),
    mudarTipo: (t: TipoDeDia) => gravar({ ...c, tipos: c.tipos.map(x => (x.id === t.id ? t : x)) }),
  };
}
