/* Falar em vez de escrever (frente 05): o reconhecimento de fala do próprio celular (expo-speech-recognition; no site, o do
   navegador). Não passa pela IA nem custa nada por uso: a fala vira texto no campo, e a pessoa confere antes de enviar.
   Sem o reconhecimento (navegador sem suporte, celular sem o serviço), o microfone não aparece. */
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useState } from 'react';

const disponivel = () => {
  try {
    return ExpoSpeechRecognitionModule.isRecognitionAvailable();
  } catch {
    return false;
  }
};

/* onTexto recebe o que a pessoa disse até agora (vai mudando enquanto ela fala) */
export function useVoz(onTexto: (t: string) => void) {
  const [ouvindo, setOuvindo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pode] = useState(disponivel);

  useSpeechRecognitionEvent('start', () => setOuvindo(true));
  useSpeechRecognitionEvent('end', () => setOuvindo(false));
  useSpeechRecognitionEvent('result', e => {
    const t = e.results[0]?.transcript;
    if (t) onTexto(t);
  });
  useSpeechRecognitionEvent('error', e => {
    setOuvindo(false);
    if (e.error === 'aborted' || e.error === 'no-speech') return;
    setErro(e.error === 'not-allowed' ? 'Para falar com o Nivo, libere o microfone nos ajustes do celular.' : 'Não consegui ouvir agora. Tente de novo ou escreva.');
  });

  const ouvir = async () => {
    setErro(null);
    const r = await ExpoSpeechRecognitionModule.requestPermissionsAsync().catch(() => null);
    if (!r?.granted) return setErro('Para falar com o Nivo, libere o microfone nos ajustes do celular.');
    ExpoSpeechRecognitionModule.start({ lang: 'pt-BR', interimResults: true, continuous: false });
  };
  const parar = () => ExpoSpeechRecognitionModule.stop();

  return { pode, ouvindo, erro, ouvir, parar };
}
