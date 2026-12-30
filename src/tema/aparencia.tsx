/* A Aparência (frente 06): qual tema a pessoa escolheu em Você › Aparência e as cores que valem agora.
   Opções: Caderno claro (padrão), Caderno escuro, Seguir o celular (Caderno), Seda (com a Cor e o Fundo: Escuro, Claro ou Celular).
   Trocar o tema não muda o layout: as telas são as mesmas; as cores trocam pelas variáveis CSS (as classes bg-fundo, text-texto… e o
   COR.* leem var(--cor-*)) e o Seda troca algumas peças por variantes de vidro (useSeda() em src/components/ui.tsx).
   Guarda no aparelho (AsyncStorage) e, com login, na conta (user_metadata.aparencia do Supabase: sem tabela nova). Ao entrar,
   a escolha da conta vale se for mais nova que a do aparelho. Sem internet, sobe na próxima vez que o app abrir com login. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { vars } from 'nativewind';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform, View, useColorScheme } from 'react-native';
import { useConta } from '../dados/conta';
import { configurado, supabase } from '../dados/supabase';
import { CORES_SEDA, DESTAQUES_LINHO, TEMAS, linho, seda, type CorSeda, type DestaqueLinho, type Tema } from './cores';

export type Estilo = 'caderno-claro' | 'caderno-escuro' | 'celular' | 'seda' | 'linho';
export type FundoSeda = 'escuro' | 'claro' | 'celular';
export type Escolha = { estilo: Estilo; cor: CorSeda; fundo: FundoSeda; destaque?: DestaqueLinho; quando: number; subir?: boolean };

export const PADRAO: Escolha = { estilo: 'caderno-claro', cor: 'verde', fundo: 'escuro', quando: 0 };
const CHAVE = 'nivo-aparencia-v1';

export const ESTILOS: { k: Estilo; nome: string; sub?: string }[] = [
  { k: 'caderno-claro', nome: 'Caderno claro' },
  { k: 'caderno-escuro', nome: 'Caderno escuro' },
  { k: 'celular', nome: 'Seguir o celular', sub: 'Caderno claro ou escuro, como o celular estiver' },
  { k: 'seda', nome: 'Seda', sub: 'a cara do Homya' },
  { k: 'linho', nome: 'Linho', sub: 'papel quente, cartões lisos e títulos com serifa' },
];
export const DESTAQUES: DestaqueLinho[] = ['lima', 'terracota'];
export const FUNDOS: { k: FundoSeda; nome: string }[] = [
  { k: 'escuro', nome: 'Escuro' },
  { k: 'claro', nome: 'Claro' },
  { k: 'celular', nome: 'Celular' },
];
export const CORES: CorSeda[] = ['verde', 'azul', 'ambar', 'ametista'];

/* aceita só o que conhece (o que vem do aparelho ou da conta pode ser velho ou estranho) */
export function limparEscolha(o: unknown): Escolha | null {
  if (!o || typeof o !== 'object') return null;
  const e = o as Partial<Escolha>;
  if (!ESTILOS.some(x => x.k === e.estilo)) return null;
  return {
    estilo: e.estilo as Estilo,
    cor: CORES.includes(e.cor as CorSeda) ? (e.cor as CorSeda) : 'verde',
    fundo: FUNDOS.some(x => x.k === e.fundo) ? (e.fundo as FundoSeda) : 'escuro',
    ...(e.destaque && DESTAQUES.includes(e.destaque) ? { destaque: e.destaque } : null),
    quando: typeof e.quando === 'number' ? e.quando : 0,
    ...(e.subir ? { subir: true } : null),
  };
}

/* o tema que vale: o Seda ou o Caderno, claro ou escuro, e as cores dele */
export function resolver(e: Escolha, celularEscuro: boolean): { seda: boolean; linho: boolean; escuro: boolean; cor: CorSeda; cores: Tema } {
  /* Linho: usa as peças do Seda (cartão e linha), com superfície lisa e o fundo do Seda (Escuro, Claro ou Celular) */
  if (e.estilo === 'linho') {
    const escuro = e.fundo === 'celular' ? celularEscuro : e.fundo === 'escuro';
    return { seda: true, linho: true, escuro, cor: e.cor, cores: linho(e.destaque ?? 'lima', escuro ? 'escuro' : 'claro') };
  }
  if (e.estilo === 'seda') {
    const escuro = e.fundo === 'celular' ? celularEscuro : e.fundo === 'escuro';
    return { seda: true, linho: false, escuro, cor: e.cor, cores: seda(e.cor, escuro ? 'escuro' : 'claro') };
  }
  const escuro = e.estilo === 'celular' ? celularEscuro : e.estilo === 'caderno-escuro';
  return { seda: false, linho: false, escuro, cor: e.cor, cores: escuro ? TEMAS.caderno.escuro : TEMAS.caderno.claro };
}

/* a frase da linha "Aparência" em Você: "Seda · Verde · Escuro", "Caderno claro" */
export function resumo(e: Escolha) {
  if (e.estilo === 'linho') return `Linho · ${DESTAQUES_LINHO[e.destaque ?? 'lima'].nome} · ${FUNDOS.find(x => x.k === e.fundo)!.nome}`;
  if (e.estilo !== 'seda') return ESTILOS.find(x => x.k === e.estilo)!.nome;
  return `Seda · ${CORES_SEDA[e.cor].nome} · ${FUNDOS.find(x => x.k === e.fundo)!.nome}`;
}

/* na web, lê o que está guardado já no primeiro desenho (o AsyncStorage da web é o localStorage), para não piscar o Caderno */
function lerNaHora(): Escolha {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return PADRAO;
  try {
    return limparEscolha(JSON.parse(localStorage.getItem(CHAVE) ?? 'null')) ?? PADRAO;
  } catch {
    return PADRAO;
  }
}

type Api = ReturnType<typeof resolver> & { escolha: Escolha; definir: (patch: Partial<Omit<Escolha, 'quando' | 'subir'>>) => void };
const Ctx = createContext<Api | null>(null);

export function AparenciaProvider({ children }: { children: ReactNode }) {
  const [escolha, setEscolha] = useState<Escolha>(lerNaHora);
  const celularEscuro = useColorScheme() === 'dark';
  const { sessao } = useConta();
  const subido = useRef(0);

  /* no celular (o AsyncStorage não lê na hora): lê depois de abrir */
  useEffect(() => {
    if (Platform.OS === 'web') return;
    AsyncStorage.getItem(CHAVE)
      .then(t => {
        const e = limparEscolha(t ? JSON.parse(t) : null);
        if (e) setEscolha(e);
      })
      .catch(() => {});
  }, []);

  /* com login: a da conta vale se for mais nova; a do aparelho sobe se for mais nova ou ficou pendente */
  const usuario = sessao?.user.id;
  const daConta = limparEscolha(sessao?.user.user_metadata?.aparencia);
  useEffect(() => {
    if (!configurado || !usuario) return;
    if (daConta && daConta.quando > escolha.quando) {
      const e = { ...daConta, subir: undefined };
      setEscolha(e);
      AsyncStorage.setItem(CHAVE, JSON.stringify(e)).catch(() => {});
      return;
    }
    if (subido.current === escolha.quando) return;
    if (escolha.subir || (escolha.quando && (!daConta || escolha.quando > daConta.quando))) {
      const { subir: _s, ...limpa } = escolha;
      subido.current = escolha.quando;
      supabase.auth
        .updateUser({ data: { aparencia: limpa } })
        .then(({ error }) => {
          if (error) {
            subido.current = 0; // tenta de novo na próxima vez
            return;
          }
          /* só confirma a própria gravação: se a pessoa já mudou de novo, a escolha nova fica (e sobe na vez dela) */
          setEscolha(atual => {
            if (atual.quando !== limpa.quando) return atual;
            AsyncStorage.setItem(CHAVE, JSON.stringify(limpa)).catch(() => {});
            return limpa;
          });
        })
        .catch(() => {});
    }
  }, [usuario, daConta?.quando, escolha]); // eslint-disable-line react-hooks/exhaustive-deps

  const r = resolver(escolha, celularEscuro);

  /* na web, as variáveis CSS vão para o <html> (valem também fora do #root) e o html ganha a classe tema-seda (letra Hanken) */
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const h = document.documentElement;
    for (const [k, v] of Object.entries(r.cores)) h.style.setProperty(`--cor-${k}`, v);
    h.style.colorScheme = r.escuro ? 'dark' : 'light';
    h.style.backgroundColor = r.cores.fundo;
    document.body.style.backgroundColor = r.cores.fundo;
    h.classList.toggle('tema-seda', r.seda && !r.linho);
    h.classList.toggle('tema-linho', r.linho);
    document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('content', r.cores.fundo));
  }, [r.cores, r.escuro, r.seda, r.linho]);

  const api = useMemo<Api>(
    () => ({
      ...r,
      escolha,
      definir: patch => {
        const e = { ...escolha, ...patch, quando: Date.now(), subir: true };
        setEscolha(e);
        AsyncStorage.setItem(CHAVE, JSON.stringify(e)).catch(() => {});
      },
    }),
    [r.cores, r.seda, r.linho, r.escuro, escolha], // eslint-disable-line react-hooks/exhaustive-deps
  );

  /* no celular, as variáveis valem para tudo o que está dentro desta View (nativewind) */
  return (
    <Ctx.Provider value={api}>
      {Platform.OS === 'web' ? children : <View style={[{ flex: 1 }, vars(Object.fromEntries(Object.entries(r.cores).map(([k, v]) => [`--cor-${k}`, v])))]}>{children}</View>}
    </Ctx.Provider>
  );
}

/* fora do provider (testes, telas soltas): o Caderno pelo celular, como era antes da frente 06 */
export function useAparencia(): Api {
  const c = useContext(Ctx);
  const celularEscuro = useColorScheme() === 'dark';
  if (c) return c;
  const r = resolver({ ...PADRAO, estilo: 'celular' }, celularEscuro);
  return { ...r, escolha: PADRAO, definir: () => {} };
}

/* a barra de cima do celular (hora, bateria) clara ou escura pelo tema escolhido, não só pelo celular */
export function BarraDoCelular() {
  const { escuro } = useAparencia();
  return <StatusBar style={escuro ? 'light' : 'dark'} />;
}
