/* "Atualize o Nivo" (frente 01). A versão fica num arquivo só, public/versao.json: { versao, minima }. O app leva a cópia da hora em que
   foi montado e, ao abrir e ao voltar para a frente (no máximo a cada 30 min, para gastar pouco), lê a do site:
   - versão nova no site: uma linha no alto, "Versão nova do Nivo · Atualizar";
   - a deste app abaixo da mínima: a tela inteira "Atualize o Nivo" (quando uma mudança no banco não funciona com o app velho).
   Publicar: suba versao (e app.json/package.json juntos); suba minima só quando o app velho não pode mais ser usado.
   No celular instalado pela loja, o site é EXPO_PUBLIC_SITE (sem ele, não confere). */
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { CAMINHO } from './endereco';
import local from '../../public/versao.json';

export const VERSAO = local.versao;

/* compara "0.10.2" com "0.9.0" por partes: menor que zero quando a < b */
export function comparar(a: string, b: string) {
  const x = a.split('.').map(Number);
  const y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

export type EstadoVersao = 'em-dia' | 'nova' | 'obrigatoria';
export function estadoDe(app: string, site: { versao: string; minima: string }): EstadoVersao {
  if (comparar(app, site.minima) < 0) return 'obrigatoria';
  if (comparar(app, site.versao) < 0) return 'nova';
  return 'em-dia';
}

const SITE = Platform.OS === 'web' ? CAMINHO : (process.env.EXPO_PUBLIC_SITE ?? '');
const INTERVALO = 30 * 60_000;
let ultima = 0;

export function useVersao() {
  const [estado, setEstado] = useState<EstadoVersao>('em-dia');
  useEffect(() => {
    if (Platform.OS !== 'web' && !SITE) return;
    const conferir = async () => {
      if (Date.now() - ultima < INTERVALO) return;
      ultima = Date.now();
      try {
        const r = await fetch(`${SITE}/versao.json`, { cache: 'no-store' });
        const site = (await r.json()) as { versao?: string; minima?: string };
        if (typeof site.versao === 'string' && typeof site.minima === 'string') setEstado(estadoDe(VERSAO, { versao: site.versao, minima: site.minima }));
      } catch {
        /* sem internet ou o arquivo não veio: fica como está */
      }
    };
    conferir();
    const s = AppState.addEventListener('change', e => e === 'active' && conferir());
    return () => s.remove();
  }, []);
  return estado;
}

/* atualizar: na web, recarrega (a página vem da rede primeiro, sw.js); no celular, a loja (frente 09) */
export function atualizar() {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.reload();
}
