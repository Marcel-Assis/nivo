/* Você: a constância (dias com algum passo nas últimas 5 semanas; nada zera, um dia vazio não apaga nada), como cada plano
   foi nos últimos 7 dias, a conta e as coisas raras (trazer do Homya, começar uma conversa nova). Era a Evolução + Você. */
import { ChevronRight, House, LogOut, MessageSquare, User } from 'lucide-react-native';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Botao, CampoIA, Secao, Tela } from '../../components/ui';
import { diasComFeito, placar, semanas } from '../../dados/constancia';
import { hoje, SEMANA_CURTA, somarDias } from '../../dados/datas';
import { useConta } from '../../dados/conta';
import { useLoja, visivel } from '../../dados/loja';
import { configurado } from '../../dados/supabase';
import { COR } from '../../tema/cores';
import { corDoPlano } from '../../tema/useCores';

export default function Voce() {
  const { email, sair } = useConta();
  const { limparConversa, conversa, planos, feitos } = useLoja();
  const dia = hoje();
  const grade = semanas(dia, 5);
  const comFeito = diasComFeito(feitos);
  const nesta = grade[4].filter(d => comFeito.has(d)).length;
  const total = grade.flat().filter(d => comFeito.has(d)).length;
  const ativos = planos.filter(p => p.status === 'ativo' && visivel(p));

  return (
    <Tela estreito>
      <CampoIA texto="Como foi meu mês?" />
      <View className="mb-5 flex-row items-center gap-3">
        <View className="h-14 w-14 items-center justify-center rounded-full bg-sup2">
          <User size={26} color={COR.texto} strokeWidth={2} />
        </View>
        <View className="flex-1">
          <Text className="font-titulo text-[34px] font-bold leading-[38px] text-texto">Você</Text>
          {email ? (
            <Text className="text-sm text-apagado" numberOfLines={1}>
              {email}
            </Text>
          ) : null}
        </View>
      </View>

      <View className="rounded-3xl border border-linha bg-cartao p-5">
        <Text className="font-titulo text-[28px] font-bold leading-8 text-texto">{nesta} de 7</Text>
        <Text className="text-[15px] text-apagado">dias com algum passo nesta semana · {total} nas últimas 5</Text>
        <View className="mt-4 flex-row justify-between">
          {SEMANA_CURTA.map(s => (
            <Text key={s} className="w-9 text-center text-xs text-apagado">
              {s}
            </Text>
          ))}
        </View>
        {grade.map((sem, i) => (
          <View key={i} className="mt-1.5 flex-row justify-between">
            {sem.map(d => {
              const feito = comFeito.has(d);
              const futuro = d > dia;
              return (
                <View
                  key={d}
                  accessibilityLabel={`${d}: ${feito ? 'com passo' : 'sem passo'}`}
                  className={`h-9 w-9 rounded-xl ${feito ? 'bg-lima' : futuro ? 'border border-linha' : 'bg-sup2'} ${d === dia ? 'border-2 border-texto' : ''}`}
                />
              );
            })}
          </View>
        ))}
        <Text className="mt-4 text-sm text-apagado">Um dia sem nada não zera nada. O que conta é voltar.</Text>
      </View>

      {ativos.length ? (
        <>
          <Secao>Planos nos últimos 7 dias</Secao>
          <View className="rounded-3xl border border-linha bg-cartao px-4 py-1">
            {ativos.map((p, n) => {
              const { previstos, feitos: f } = placar(p, somarDias(dia, -6), dia, feitos);
              return (
                <View key={p.id} className={`py-3 ${n ? 'border-t border-linha' : ''}`}>
                  <View className="flex-row items-center gap-3">
                    <View className={`h-3 w-3 rounded-full ${corDoPlano(planos, p.id).bg}`} />
                    <Text className="flex-1 text-base font-semibold text-texto" numberOfLines={1}>
                      {p.nome}
                    </Text>
                    <Text className="text-base text-texto">{previstos ? `${f} de ${previstos}` : '—'}</Text>
                  </View>
                  {previstos ? (
                    <View className="ml-6 mt-2 h-2 overflow-hidden rounded-full bg-sup2">
                      <View className="h-full rounded-full bg-texto" style={{ width: `${(f / previstos) * 100}%` }} />
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
          <Text className="mt-2 text-sm text-apagado">Fazer o previsto não é o mesmo que chegar lá: quando o plano tiver uma medida (km, peso, nota), ela aparece aqui.</Text>
        </>
      ) : null}

      <Secao>Conta e mais</Secao>
      <View className="rounded-3xl border border-linha bg-cartao px-4 py-1">
        {!email && configurado ? <Linha Icone={User} texto="Entrar ou criar conta" href="/entrar" /> : null}
        <Linha Icone={House} texto="Trazer do Homya" valor="em breve" borda={!email && configurado} />
        {conversa.length ? <Linha Icone={MessageSquare} texto="Começar uma conversa nova" onPress={limparConversa} borda /> : null}
        {email ? <Linha Icone={LogOut} texto="Sair deste aparelho" onPress={sair} borda /> : null}
      </View>
      {!email ? (
        <Text className="mt-2 text-sm text-apagado">
          {configurado ? 'Com a conta, seus planos ficam em qualquer aparelho e a conversa usa a IA de verdade.' : 'Por enquanto tudo fica neste aparelho.'}
        </Text>
      ) : null}
      {!email && configurado ? (
        <View className="mt-4 self-start">
          <Botao href="/entrar">Entrar ou criar conta</Botao>
        </View>
      ) : null}
    </Tela>
  );
}

function Linha({ Icone, texto, valor, href, onPress, borda }: { Icone: typeof User; texto: string; valor?: string; href?: '/entrar'; onPress?: () => void; borda?: boolean }) {
  const conteudo = (
    <>
      <View className="h-9 w-9 items-center justify-center rounded-xl bg-sup2">
        <Icone size={18} color={COR.texto} strokeWidth={2} />
      </View>
      <Text className="flex-1 text-base text-texto">{texto}</Text>
      {valor ? <Text className="text-sm text-apagado">{valor}</Text> : null}
      {href || onPress ? <ChevronRight size={18} color={COR.apagado} /> : null}
    </>
  );
  const cls = `min-h-[56px] flex-row items-center gap-3 py-2 ${borda ? 'border-t border-linha' : ''}`;
  if (href)
    return (
      <Pressable accessibilityRole="link" onPress={() => router.push(href)} className={cls}>
        {conteudo}
      </Pressable>
    );
  if (onPress)
    return (
      <Pressable accessibilityRole="button" onPress={onPress} className={cls}>
        {conteudo}
      </Pressable>
    );
  return <View className={cls}>{conteudo}</View>;
}
