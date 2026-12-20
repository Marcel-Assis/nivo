/* As vagas que empresas publicaram no Nivo (Supabase). Entram na frente das de exemplo, nas mesmas listas de
   src/dados/exemplos.ts, para o resto do app (vaga(id), provas, candidatura) funcionar igual. Com o login desligado, não busca nada. */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { paraVaga, vagasPublicas } from './empresa';
import { VAGAS, VAGAS_NIVO } from './exemplos';
import { configurado } from './supabase';

const Ctx = createContext(0);

export function juntarVagas(linhas: Awaited<ReturnType<typeof vagasPublicas>>) {
  const novas = linhas.map(paraVaga).filter(v => !VAGAS.some(x => x.id === v.id));
  VAGAS.unshift(...novas);
  VAGAS_NIVO.unshift(...novas);
  return novas.length;
}

export function VagasDoBancoProvider({ children }: { children: ReactNode }) {
  const [versao, setVersao] = useState(0);
  useEffect(() => {
    if (!configurado) return;
    vagasPublicas()
      .then(l => juntarVagas(l) && setVersao(v => v + 1))
      .catch(() => {});
  }, []);
  return <Ctx.Provider value={versao}>{children}</Ctx.Provider>;
}

/* Chame nas telas que listam vagas: elas redesenham quando as vagas do banco chegam. */
export const useVagasDoBanco = () => useContext(Ctx);
