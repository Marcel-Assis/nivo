/* Deixa no aparelho o que o widget do Hoje mostra (frente 02, E2). Sem tela: fica na raiz, dentro das lojas (src/app/_layout.tsx).
   - O widget nunca consulta o banco: lê só o que este componente grava, quando o dia muda e quando o app vai para o fundo.
   - Sem login (ou ao sair), grava só o convite para entrar: os passos da conta somem do widget. Ao trocar de conta, as lojas
     voltam ao vazio (src/conta/dono.ts) e o widget passa a mostrar o dia da conta nova.
   - Vão hoje e amanhã, para o widget virar o dia sozinho à meia-noite. O nome do remédio nunca vai (resumo.ts). */
import { useEffect, useMemo, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { useConta } from '../dados/conta';
import { hoje, somarDias } from '../dados/datas';
import { useLoja, type ItemDoDia } from '../dados/loja';
import { configurado } from '../dados/supabase';
import { hojeDa03, useLoja03 } from '../blocos/tarefas/loja03';
import { TEMAS } from '../tema/cores';
import { mostrarNoWidget } from './HojeWidget';
import { montarDia, type ItemWidget } from './resumo';
import { WIDGET_ENTRAR, type WidgetHojeProps } from './tipos';

const CORES = TEMAS.caderno.claro as Record<string, string>;
const nomeDe = (i: ItemDoDia) => (i.tipo === 'habito' ? i.habito.nome : i.tarefa.nome);

export function AtualizarWidget() {
  if (Platform.OS === 'web') return null;
  return <Gravar />;
}

function Gravar() {
  const { usuario } = useConta();
  const { doDia, areas, pronto } = useLoja();
  const f03 = useLoja03();
  const dentro = !!usuario || !configurado;

  const props: WidgetHojeProps | null = useMemo(() => {
    if (!dentro) return WIDGET_ENTRAR;
    if (!pronto) return null;
    const cor = (area: string | null | undefined) => {
      const a = areas.find(x => x.id === area);
      return a ? (CORES[a.cor] ?? null) : null;
    };
    const dia0 = hoje();
    const dias = [dia0, somarDias(dia0, 1)].map(dia => {
      const itens: ItemWidget[] = [
        ...doDia(dia).map(i => ({ nome: nomeDe(i), cor: cor(i.plano.area), feito: i.feito, conta: true })),
        ...hojeDa03(f03, dia).map(i => ({ nome: i.titulo, cor: cor(i.area), feito: i.feito, conta: i.marcavel, saude: i.origem === 'remedio', hora: i.hora })),
      ];
      return montarDia(dia, itens);
    });
    return { estado: 'dia', dias };
  }, [dentro, pronto, doDia, areas, f03]);

  /* grava só quando mudou (o widget recarrega a cada gravação, e o sistema limita quantas vezes por dia) */
  const ultimo = useRef('');
  const atual = useRef(props);
  atual.current = props;
  useEffect(() => {
    if (!props) return;
    const t = setTimeout(() => gravar(props), 800);
    return () => clearTimeout(t);
  }, [props]);
  useEffect(() => {
    const s = AppState.addEventListener('change', e => e === 'background' && atual.current && gravar(atual.current));
    return () => s.remove();
  }, []);

  function gravar(p: WidgetHojeProps) {
    const texto = JSON.stringify(p);
    if (texto === ultimo.current) return;
    ultimo.current = texto;
    try {
      mostrarNoWidget(p);
    } catch {
      /* sem o widget instalado no build (ou no Expo Go), segue sem ele */
    }
  }
  return null;
}
