/* A resposta do Nivo aparecendo aos poucos, como quem escreve (Marcel, 27/12/2026: "assim como aparece no ChatGPT").
   Com conta, o texto chega do servidor em partes (nivo-ia, fase 'texto'); aqui ele é revelado num ritmo constante, mais rápido
   quando há muito para mostrar, para não andar aos trancos. Sem conta (a demonstração), a resposta pronta é revelada do mesmo jeito.
   Com "reduzir movimento" ligado no aparelho, o texto aparece de uma vez a cada parte que chega. */
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "react-native-reanimated";

const PASSO_MS = 30;
const ESPERA_MAX_MS = 2500; // no fim, o resto aparece de uma vez se ainda faltar muito

export function useEscrita() {
  const reduzir = useReducedMotion();
  const alvo = useRef("");
  const atual = useRef("");
  const [mostra, setMostra] = useState("");
  const mostrar = (t: string) => {
    atual.current = t;
    setMostra(t);
  };
  useEffect(() => {
    const id = setInterval(() => {
      const a = alvo.current;
      const m = atual.current;
      if (m === a) return;
      /* o servidor voltou atrás (uma parte descartada) ou o movimento está reduzido: mostra o alvo como está */
      if (reduzir || !a.startsWith(m)) return mostrar(a);
      const passo = Math.max(2, Math.ceil((a.length - m.length) / 10));
      mostrar(a.slice(0, m.length + passo));
    }, PASSO_MS);
    return () => clearInterval(id);
  }, [reduzir]);
  return {
    mostra,
    /* o que já está na tela (ao tocar em Parar, fica o que a pessoa já leu) */
    atual: () => atual.current,
    por: (t: string) => {
      alvo.current = t;
    },
    limpar: () => {
      alvo.current = "";
      mostrar("");
    },
    /* o texto final: espera a revelação chegar ao fim (no máximo ESPERA_MAX_MS) */
    terminar: (t: string) =>
      new Promise<void>((fim) => {
        alvo.current = t;
        const comeco = Date.now();
        const ver = setInterval(() => {
          if (atual.current === t || Date.now() - comeco > ESPERA_MAX_MS) {
            clearInterval(ver);
            mostrar(t);
            fim();
          }
        }, PASSO_MS);
      }),
  };
}
