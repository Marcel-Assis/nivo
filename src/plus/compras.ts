/* Compras do Nivo Plus pelo RevenueCat (frente 08), só no app instalado (iPhone e Android). Na web o PWA é só de teste: a tela
   do Plus diz para assinar pelo app. A pessoa entra no RevenueCat com o id da conta do Supabase (logIn), e o RevenueCat avisa
   a função nivo-plus, que grava no banco; o app pede meu_plano() de novo depois de comprar ou restaurar.
   Chaves públicas do SDK (podem ficar no app) no .env: EXPO_PUBLIC_REVENUECAT_IOS e EXPO_PUBLIC_REVENUECAT_ANDROID.
   Produtos (criados nas lojas e no RevenueCat só com o ok do Gus): oferta "default" com os pacotes mensal ($rc_monthly,
   R$ 19,90), anual ($rc_annual, R$ 159,90) e vitalício ($rc_lifetime, R$ 399,90 uma vez, compra única, só as 200 primeiras vagas;
   Marcel, 27/12/2026, no lugar do fundador). O produto do vitalício tem "vitalicio" no nome (o banco reconhece por ele) e dá o
   mesmo direito "plus", com os mesmos limites do mês. Passo a passo para o Gus em docs/referencias/planos-e-limites.md. */
import { Platform } from 'react-native';
import Purchases, { type PurchasesPackage } from 'react-native-purchases';
import { atualizarPlano } from './plano';

export type Opcao = 'anual' | 'mensal' | 'vitalicio';
/* os preços aprovados, para mostrar quando a loja ainda não respondeu (a loja manda o preço certo do país) */
export const PRECOS: Record<Opcao, { preco: string; detalhe: string }> = {
  anual: { preco: 'R$ 159,90 por ano', detalhe: 'dá R$ 13,33 por mês' },
  mensal: { preco: 'R$ 19,90 por mês', detalhe: 'cancele quando quiser' },
  vitalicio: { preco: 'R$ 399,90 uma vez', detalhe: 'sem renovar, com os limites do mês do Plus' },
};

const chave = Platform.select({ ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS, android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID }) ?? '';
/* as compras abrem quando há a chave do RevenueCat e o app é o instalado */
export const comprasAbertas = Platform.OS !== 'web' && !!chave;

let pronto: string | null = null;
async function preparar(usuario: string) {
  if (!comprasAbertas) return false;
  if (pronto === null) {
    Purchases.configure({ apiKey: chave, appUserID: usuario });
    pronto = usuario;
  } else if (pronto !== usuario) {
    await Purchases.logIn(usuario);
    pronto = usuario;
  }
  return true;
}

export type Pacotes = Partial<Record<Opcao, { pacote: PurchasesPackage; preco: string }>>;
export async function pacotes(usuario: string): Promise<Pacotes> {
  if (!(await preparar(usuario))) return {};
  const o = (await Purchases.getOfferings()).current;
  if (!o) return {};
  const r: Pacotes = {};
  if (o.annual) r.anual = { pacote: o.annual, preco: `${o.annual.product.priceString} por ano` };
  if (o.monthly) r.mensal = { pacote: o.monthly, preco: `${o.monthly.product.priceString} por mês` };
  if (o.lifetime) r.vitalicio = { pacote: o.lifetime, preco: `${o.lifetime.product.priceString} uma vez` };
  return r;
}

/* compra; 'ok', 'cancelou' (a pessoa fechou a janela da loja, sem aviso de erro) ou a frase do erro */
export async function comprar(usuario: string, p: PurchasesPackage): Promise<'ok' | 'cancelou' | string> {
  try {
    await preparar(usuario);
    await Purchases.purchasePackage(p);
    await esperarPlano();
    return 'ok';
  } catch (e) {
    if ((e as { userCancelled?: boolean }).userCancelled) return 'cancelou';
    return 'A compra não foi concluída. Nada foi cobrado. Tente de novo em um instante.';
  }
}

/* Restaurar compras: obrigatório nas lojas. Traz de volta o Plus comprado com a mesma conta da loja. */
export async function restaurar(usuario: string): Promise<'ok' | 'nada' | string> {
  try {
    await preparar(usuario);
    const info = await Purchases.restorePurchases();
    if (!info.entitlements.active.plus) return 'nada';
    await esperarPlano();
    return 'ok';
  } catch {
    return 'Não consegui falar com a loja agora. Confira a internet e tente de novo.';
  }
}

/* o aviso do RevenueCat chega ao banco em alguns segundos: pergunta algumas vezes */
async function esperarPlano() {
  for (const ms of [1500, 3000, 6000]) {
    await new Promise(r => setTimeout(r, ms));
    await atualizarPlano();
  }
}
