/* Frente 02 · o serviço de avisos que as frentes usam (hábitos, tarefas, remédios, compromissos).
   Uso: definirAvisos('tarefas', [{ id, titulo, hora: '09:00', dias: [1,3,5] }]) troca todos os avisos daquela origem.
   No celular: agenda no aparelho (expo-notifications), tocando com o app fechado. No navegador: o aviso do navegador, que só
   toca com o Nivo aberto (sem servidor de push por enquanto). Preferências (ligado, silêncio, limite por dia) em Você › Avisos. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as N from 'expo-notifications';
import { useEffect, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { entre, escolher, PREFERENCIAS, type Aviso, type Preferencias } from './regras';

export type { Aviso, Preferencias } from './regras';
const CHAVE = 'nivo-avisos-v1';
type Estado = { prefs: Preferencias; porOrigem: Record<string, Aviso[]> };
let estado: Estado = { prefs: PREFERENCIAS, porOrigem: {} };
let leitura: Promise<void> | null = null;
const ouvintes = new Set<() => void>();
const web = Platform.OS === 'web';

const ler = () => (leitura ??= AsyncStorage.getItem(CHAVE).then(t => { if (t) { const o = JSON.parse(t); estado = { prefs: { ...PREFERENCIAS, ...o.prefs }, porOrigem: o.porOrigem ?? {} }; } }).catch(() => {}).then(() => ouvintes.forEach(f => f())));
let agendando = Promise.resolve();
function trocar(novo: Estado) {
  estado = novo;
  ouvintes.forEach(f => f());
  AsyncStorage.setItem(CHAVE, JSON.stringify(novo)).catch(() => {});
  agendando = agendando.then(reagendar).catch(() => {});
}

if (!web) N.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });

/* no celular: apaga os agendados do Nivo e agenda de novo o que vale (uma notificação semanal por dia, ou uma data) */
async function reagendar() {
  if (web) return;
  await N.cancelAllScheduledNotificationsAsync();
  const { vale } = escolher(estado.porOrigem, estado.prefs);
  for (const a of vale) {
    const [hour, minute] = a.hora.split(':').map(Number);
    const content = { title: a.titulo, body: a.texto ?? '', data: { origem: a.origem, id: a.id } };
    if (a.data) {
      const [y, m, d] = a.data.split('-').map(Number);
      const quando = new Date(y, m - 1, d, hour, minute);
      if (quando.getTime() > Date.now()) await N.scheduleNotificationAsync({ content, trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: quando } });
    } else if (!a.dias?.length || a.dias.length === 7) {
      await N.scheduleNotificationAsync({ content, trigger: { type: N.SchedulableTriggerInputTypes.DAILY, hour, minute } });
    } else {
      for (const dia of a.dias) await N.scheduleNotificationAsync({ content, trigger: { type: N.SchedulableTriggerInputTypes.WEEKLY, weekday: dia + 1, hour, minute } });
    }
  }
}

/* pede a permissão do aparelho ou do navegador; devolve se pode avisar */
export async function pedirPermissao(): Promise<boolean> {
  if (web) {
    if (typeof Notification === 'undefined') return false;
    if (Notification.permission === 'granted') return true;
    return (await Notification.requestPermission()) === 'granted';
  }
  const atual = await N.getPermissionsAsync();
  if (atual.granted) return true;
  return (await N.requestPermissionsAsync()).granted;
}

/* a frente troca todos os avisos dela de uma vez (lista vazia = sem avisos daquela origem) */
export async function definirAvisos(origem: string, avisos: Aviso[]) {
  await ler();
  const antes = JSON.stringify(estado.porOrigem[origem] ?? []);
  if (antes === JSON.stringify(avisos)) return;
  trocar({ ...estado, porOrigem: { ...estado.porOrigem, [origem]: avisos } });
}

export async function mudarPreferencias(p: Partial<Preferencias>) {
  await ler();
  trocar({ ...estado, prefs: { ...estado.prefs, ...p } });
}

export function useAvisos() {
  useEffect(() => { ler(); }, []);
  const e = useSyncExternalStore(f => (ouvintes.add(f), () => { ouvintes.delete(f); }), () => estado, () => estado);
  return { ...e, ...escolher(e.porOrigem, e.prefs) };
}

/* no navegador: confere a cada 30 s, com o Nivo aberto, se passou a hora de algum aviso */
export function vigiarNoNavegador() {
  if (!web || typeof window === 'undefined') return () => {};
  let ultima = new Date();
  const t = setInterval(() => {
    const agora = new Date();
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      for (const a of entre(escolher(estado.porOrigem, estado.prefs).vale, ultima, agora)) new Notification(a.titulo, { body: a.texto ?? '', tag: a.id });
    }
    ultima = agora;
  }, 30_000);
  ler();
  return () => clearInterval(t);
}
