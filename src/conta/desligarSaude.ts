/* Desligar os dados de saúde (frente 09; LGPD art. 11 e 18, Apple 5.1.3): tirar o aceite apaga o que é de saúde, no aparelho e na conta.
   O que conta como saúde: a dieta (o que comeu e a meta), o ciclo, os remédios, os pesos anotados (e o peso dado para o alvo da água),
   os cuidados de saúde na memória do Nivo, as respostas de saúde das perguntas da área e o ciclo e o peso trazidos do Homya. Os hábitos e os planos continuam.
   Com conta, o que só existe no banco (memória e do_homya) apaga primeiro; sem internet, nada muda e a tela diz. O resto vai pelas
   filas de sempre (a dieta e os hábitos pela dados02, os remédios como apagados em itens), que tentam de novo sozinhas. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { CHAVE_MEMORIA, type ItemMemoria } from '../assistente/memoria';
import { useLoja03 } from '../blocos/tarefas/loja03';
import { apagarSaudeDosHabitos, lerContagemSaude } from '../blocos/habitos/guardar';
import { useConta } from '../dados/conta';
import { useLoja } from '../dados/loja';
import { configurado, supabase } from '../dados/supabase';
import { planoDoGrupo } from '../importar/mapear';
import { tirarAceiteSaude } from './aceiteSaude';
import { semSaude } from '../dados/comoEsta';

const PLANO_SAUDE_HOMYA = planoDoGrupo('homya-saude');
const DO_HOMYA_SAUDE = ['cycle', 'numero'];

export type Contagem = { dieta: number; metaDieta: boolean; ciclo: number; pesos: number; remedios: number; cuidados: number | null; doHomya: number | null; respostas?: number };

/* "1 alimento anotado", "3 remédios" */
const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;
export function linhasDoQueSai(c: Contagem): string[] {
  const l: string[] = [];
  if (c.dieta || c.metaDieta) l.push(c.dieta ? `A dieta: ${n(c.dieta, 'alimento anotado', 'alimentos anotados')} e a meta de calorias` : 'A meta de calorias da dieta');
  if (c.ciclo) l.push(`O ciclo: ${n(c.ciclo, 'menstruação anotada', 'menstruações anotadas')}`);
  if (c.remedios) l.push(`Os remédios: ${n(c.remedios, 'remédio', 'remédios')}, com os horários e o que você tomou`);
  if (c.pesos) l.push(`O seu peso, anotado ${c.pesos === 1 ? 'num hábito (o hábito continua)' : `em ${c.pesos} hábitos (os hábitos continuam)`}`);
  if (c.cuidados) l.push(`O que o Nivo guardou sobre a sua saúde: ${n(c.cuidados, 'cuidado', 'cuidados')} na memória`);
  if (c.respostas) l.push(`As suas respostas sobre exames, dores e tratamentos em "Como está ${c.respostas === 1 ? 'a área' : 'as áreas'}" (a nota da área continua)`);
  if (c.doHomya) l.push(`O ciclo e o peso que vieram do Homya: ${n(c.doHomya, 'hábito', 'hábitos')} e as anotações deles`);
  return l;
}

/* os hábitos de ciclo e de peso que vieram do Homya (o id do Homya é o id do hábito no plano "Saúde do Homya") */
async function habitosSaudeDoHomya() {
  const r = await supabase.from('do_homya').select('id_origem').eq('parte', 'habitos').in('documento->>kind', DO_HOMYA_SAUDE);
  return r.error ? null : r.data.map(x => String(x.id_origem));
}

export function useDesligarSaude() {
  const { usuario } = useConta();
  const naConta = configurado && !!usuario;
  const { planos, tirarHabitos, areas, mudarArea } = useLoja();
  /* as respostas de saúde das perguntas da área (src/dados/comoEsta.ts): quantas áreas têm alguma */
  const respostas = areas.filter(a => semSaude(a.notas ?? [])).length;
  const f03 = useLoja03();
  const [contagem, setContagem] = useState<Contagem>();

  useEffect(() => {
    let vivo = true;
    (async () => {
      const ex = await lerContagemSaude();
      let cuidados: number | null = null;
      let doHomya: number | null = null;
      if (naConta) {
        const m = await supabase.from('memoria').select('id', { count: 'exact', head: true }).eq('assunto', 'cuidado');
        cuidados = m.error ? null : (m.count ?? 0);
        const ids = await habitosSaudeDoHomya();
        doHomya = ids ? ids.length : null;
      } else {
        const local: ItemMemoria[] = JSON.parse((await AsyncStorage.getItem(CHAVE_MEMORIA)) ?? '[]');
        cuidados = local.filter(m => m.assunto === 'cuidado').length;
      }
      if (vivo) setContagem({ ...ex, remedios: f03.remedios.length, cuidados, doHomya, respostas });
    })();
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [naConta, f03.remedios.length, respostas]);

  /* devolve a frase do erro, ou null quando apagou */
  const desligar = async (): Promise<string | null> => {
    let homya: string[] = [];
    if (naConta) {
      const ids = await habitosSaudeDoHomya();
      if (!ids) return 'Sem internet agora. Conecte e tente de novo; nada foi apagado.';
      homya = ids;
      const m = await supabase.from('memoria').delete().eq('assunto', 'cuidado');
      if (m.error) return 'Sem internet agora. Conecte e tente de novo; nada foi apagado.';
      if (ids.length) {
        const r1 = await supabase.from('do_homya').delete().eq('parte', 'registros').in('documento->>goal_id', ids);
        const r2 = await supabase.from('do_homya').delete().eq('parte', 'habitos').in('id_origem', ids);
        if (r1.error || r2.error) return 'Não consegui apagar tudo o que veio do Homya. Tente de novo.';
      }
    } else {
      const local: ItemMemoria[] = JSON.parse((await AsyncStorage.getItem(CHAVE_MEMORIA)) ?? '[]');
      await AsyncStorage.setItem(CHAVE_MEMORIA, JSON.stringify(local.filter(m => m.assunto !== 'cuidado')));
    }
    const doHomya = planos.find(p => p.id === PLANO_SAUDE_HOMYA);
    if (doHomya) tirarHabitos(doHomya.id, doHomya.habitos.filter(h => homya.includes(h.id)).map(h => h.id));
    for (const r of f03.remedios) f03.apagar('remedios', r.id);
    for (const a of areas) {
      const sem = semSaude(a.notas ?? []);
      if (sem) mudarArea(a.id, { notas: sem });
    }
    await apagarSaudeDosHabitos();
    await tirarAceiteSaude();
    return null;
  };

  return { contagem, desligar, naConta };
}
