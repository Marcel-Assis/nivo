/* A área da empresa. Com o login desligado, mostra só o "em breve". Sem conta, manda entrar. Sem empresa, cadastra. */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { Botao, Tela, Titulo } from './ui';
import { useConta } from '../dados/conta';
import { minhaEmpresa, type Empresa } from '../dados/empresa';
import { configurado } from '../dados/supabase';

const Ctx = createContext<{ empresa: Empresa | null; recarregar: () => Promise<void> } | null>(null);
export const useEmpresa = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useEmpresa fora da área da empresa');
  return c;
};

export function Porta({ children }: { children: ReactNode }) {
  const { usuario, carregando } = useConta();
  const [empresa, setEmpresa] = useState<Empresa | null | undefined>(undefined);
  const recarregar = useCallback(async () => {
    if (!usuario) return;
    setEmpresa(await minhaEmpresa(usuario).catch(() => null));
  }, [usuario]);
  useEffect(() => {
    recarregar();
  }, [recarregar]);

  if (!configurado)
    return (
      <Tela estreito>
        <Titulo sub="Publique vagas com salário à vista, escolha as competências e receba candidatos já testados.">Para empresas</Titulo>
        <Text className="text-base text-apagado">Em breve.</Text>
      </Tela>
    );
  if (carregando || (usuario && empresa === undefined))
    return (
      <Tela estreito>
        <Text className="text-base text-apagado">Carregando…</Text>
      </Tela>
    );
  if (!usuario)
    return (
      <Tela estreito>
        <Titulo sub="Entre com a sua conta. Depois você cadastra a empresa com o CNPJ.">Para empresas</Titulo>
        <View className="flex-row">
          <Botao href="/entrar">Entrar ou criar conta</Botao>
        </View>
      </Tela>
    );
  return <Ctx.Provider value={{ empresa: empresa ?? null, recarregar }}>{children}</Ctx.Provider>;
}

