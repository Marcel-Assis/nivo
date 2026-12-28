/* Mandar o cartão para fora: tira a imagem do cartão (1080 × 1920, react-native-view-shot) e abre o compartilhar do celular, onde a
   pessoa escolhe o story do Instagram, do Facebook, o status do WhatsApp ou o Snapchat. Na web, usa o compartilhar do navegador
   com o arquivo; sem ele, baixa a imagem.
   Abrir direto no story (sem passar pela escolha) pede a chave de cada empresa: o App ID da Meta (Instagram e Facebook Stories) e o
   client ID do Creative Kit (Snapchat). Quando o Marcel ou o Gus criarem, entram em DESTINOS e no app.json; até lá, os botões abrem
   a mesma escolha do sistema. O WhatsApp não tem caminho direto para o status: é sempre pela escolha. */
import * as Sharing from 'expo-sharing';
import { Platform, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import type { ComponentRef, RefObject } from 'react';

export type RefCartao = RefObject<ComponentRef<typeof View> | null>;

export type Destino = 'instagram' | 'facebook' | 'whatsapp' | 'snapchat' | 'mais';
export const DESTINOS: { id: Destino; nome: string }[] = [
  { id: 'instagram', nome: 'Instagram' },
  { id: 'facebook', nome: 'Facebook' },
  { id: 'whatsapp', nome: 'WhatsApp' },
  { id: 'snapchat', nome: 'Snapchat' },
  { id: 'mais', nome: 'Mais' },
];

async function imagem(ref: RefCartao) {
  return captureRef(ref, { format: 'png', width: 1080, height: 1920, result: Platform.OS === 'web' ? 'data-uri' : 'tmpfile' });
}

/* devolve um erro em uma frase, ou nada; desistir na escolha do sistema não é erro */
export async function enviar(ref: RefCartao, _destino: Destino, nome: string): Promise<string | null> {
  try {
    const uri = await imagem(ref);
    if (Platform.OS === 'web') {
      const blob = await (await fetch(uri)).blob();
      const arquivo = new File([blob], `${nome}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [arquivo] })) {
        await navigator.share({ files: [arquivo] }).catch(() => {});
        return null;
      }
      baixar(uri, nome);
      return null;
    }
    if (!(await Sharing.isAvailableAsync())) return 'Este celular não deixa compartilhar imagens por aqui.';
    await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Compartilhar' });
    return null;
  } catch {
    return 'Não deu para montar a imagem. Tente de novo.';
  }
}

/* salvar: na web baixa o arquivo; no celular, a escolha do sistema tem "Salvar imagem" */
export async function salvar(ref: RefCartao, nome: string): Promise<string | null> {
  if (Platform.OS !== 'web') return enviar(ref, 'mais', nome);
  try {
    baixar(await imagem(ref), nome);
    return null;
  } catch {
    return 'Não deu para montar a imagem. Tente de novo.';
  }
}

function baixar(uri: string, nome: string) {
  const a = document.createElement('a');
  a.href = uri;
  a.download = `${nome}.png`;
  a.click();
}
