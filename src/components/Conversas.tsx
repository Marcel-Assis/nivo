/* A lista de conversas e a conversa aberta, iguais para o candidato e para a empresa (muda só o lado). */
import type { Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useConta } from '../dados/conta';
import { bloquear, lerConversa, lerMensagens, mandar, marcarLidas, minhasConversas, type Conversa as TConversa, type Mensagem } from '../dados/mensagens';
import { Aviso, Botao, Campo, Cartao, Secao, Selo, Tela, Titulo } from './ui';

type Lado = 'candidato' | { empresa: string };
const quando = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export function ListaConversas({ lado, base, voltar }: { lado: Lado; base: '/mensagens' | '/empresa/mensagens'; voltar?: Href }) {
  const { usuario } = useConta();
  const [lista, setLista] = useState<TConversa[] | null>(null);
  const [falha, setFalha] = useState('');
  const chave = lado === 'candidato' ? 'c' : lado.empresa;
  useEffect(() => {
    if (!usuario) return;
    minhasConversas(usuario, lado).then(setLista, e => (setFalha(String(e.message ?? e)), setLista([])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usuario, chave]);
  const daEmpresa = lado !== 'candidato';
  return (
    <Tela voltar={voltar} estreito>
      <Titulo
        sub={
          daEmpresa
            ? 'Conversas com candidatos. O e-mail e o telefone deles não aparecem: a pessoa passa um contato se quiser.'
            : 'Empresas que chamaram você. O seu e-mail e o seu telefone não aparecem para elas: passe um contato só se quiser.'
        }
      >
        Mensagens
      </Titulo>
      {falha ? <Aviso>{falha}</Aviso> : null}
      <Secao>{lista === null ? 'Carregando…' : lista.length ? `${lista.length} ${lista.length === 1 ? 'conversa' : 'conversas'}` : 'Nenhuma conversa ainda'}</Secao>
      {lista?.length === 0 ? (
        <Text className="text-base text-apagado">
          {daEmpresa
            ? 'Para começar, abra um candidato numa vaga sua ou na busca e toque em "Mandar mensagem".'
            : 'Quando uma empresa quiser falar com você, a conversa aparece aqui.'}
        </Text>
      ) : null}
      {(lista ?? []).map(c => (
        <Cartao key={c.id} href={`${base}/${c.id}` as Href}>
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1">
              <Text className="text-lg font-semibold text-texto">{daEmpresa ? c.nomeCandidato : c.nomeEmpresa}</Text>
              {c.tituloVaga ? <Text className="text-sm text-apagado">{`Sobre a vaga: ${c.tituloVaga}`}</Text> : null}
              {c.ultima ? (
                <Text className="mt-1 text-base text-apagado" numberOfLines={1}>
                  {c.ultima}
                </Text>
              ) : null}
            </View>
            <View className="items-end gap-1">
              {c.naoLidas ? <Selo cor="nivel">{`${c.naoLidas} ${c.naoLidas === 1 ? 'nova' : 'novas'}`}</Selo> : null}
              {c.bloqueada ? <Selo cor="alerta">Bloqueada</Selo> : null}
            </View>
          </View>
        </Cartao>
      ))}
    </Tela>
  );
}

export function ConversaAberta({ id, lado, voltar }: { id: string; lado: Lado; voltar: Href }) {
  const { usuario } = useConta();
  const [conversa, setConversa] = useState<TConversa | null | undefined>(undefined);
  const [msgs, setMsgs] = useState<Mensagem[]>([]);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [falha, setFalha] = useState('');
  const rolagem = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const daEmpresa = lado !== 'candidato';

  const carregar = useCallback(async () => {
    if (!usuario) return;
    try {
      const [c, m] = await Promise.all([lerConversa(usuario, id, lado), lerMensagens(id)]);
      setConversa(c);
      setMsgs(m);
      if (m.some(x => x.autor !== usuario && !x.lida_em)) marcarLidas(usuario, id);
    } catch (e) {
      setFalha(e instanceof Error ? e.message : String(e));
      setConversa(c => c ?? null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usuario, id]);
  useEffect(() => {
    carregar();
    const t = setInterval(carregar, 15000); // confere mensagens novas enquanto a conversa está aberta
    return () => clearInterval(t);
  }, [carregar]);

  const enviar = async () => {
    setEnviando(true);
    setFalha('');
    const r = await mandar(id, texto, daEmpresa);
    setEnviando(false);
    if (r.erro) return setFalha(daEmpresa && conversa?.bloqueada ? 'Esta pessoa bloqueou a sua empresa.' : r.erro);
    setTexto('');
    await carregar();
    rolagem.current?.scrollToEnd({ animated: true });
  };
  const trocarBloqueio = async () => {
    if (!conversa) return;
    const r = await bloquear(id, !conversa.bloqueada);
    if (r.erro) return setFalha(r.erro);
    carregar();
  };

  if (conversa === undefined)
    return (
      <Tela voltar={voltar} estreito>
        <Text className="text-base text-apagado">Carregando…</Text>
      </Tela>
    );
  if (conversa === null)
    return (
      <Tela voltar={voltar} estreito>
        <Titulo>Conversa não encontrada</Titulo>
        {falha ? <Aviso>{falha}</Aviso> : null}
      </Tela>
    );

  const outro = daEmpresa ? conversa.nomeCandidato : conversa.nomeEmpresa;
  const podeEscrever = !(daEmpresa && conversa.bloqueada);
  return (
    <Tela voltar={voltar} estreito>
      <Titulo sub={conversa.tituloVaga ? `Sobre a vaga: ${conversa.tituloVaga}` : daEmpresa ? 'Contato pela busca de candidatos' : 'A empresa encontrou o seu perfil'}>
        {outro}
      </Titulo>
      {!daEmpresa ? (
        <Text className="mb-3 text-sm text-apagado">
          A empresa não vê o seu e-mail nem o seu telefone. Combine entrevista e passe um contato só se quiser.
        </Text>
      ) : null}
      {conversa.bloqueada ? (
        <Aviso>{daEmpresa ? 'Esta pessoa bloqueou a sua empresa. Não dá para mandar novas mensagens.' : 'Você bloqueou esta empresa. Ela não consegue mais mandar mensagens.'}</Aviso>
      ) : null}

      <ScrollView ref={rolagem} className="mb-4 max-h-[60vh] rounded-2xl border border-borda bg-cartao p-4" onContentSizeChange={() => rolagem.current?.scrollToEnd({ animated: false })}>
        {msgs.length === 0 ? <Text className="text-base text-apagado">Nenhuma mensagem ainda.</Text> : null}
        {msgs.map(m => {
          const minha = m.autor === usuario;
          return (
            <View key={m.id} className={`mb-3 max-w-[85%] rounded-2xl px-4 py-3 ${minha ? 'self-end bg-nivel-suave' : 'self-start border border-borda bg-fundo'}`}>
              <Text className="text-base text-texto">{m.texto}</Text>
              <Text className="mt-1 text-xs text-apagado">{`${quando(m.criada_em)}${minha && m.lida_em ? ' · lida' : ''}`}</Text>
            </View>
          );
        })}
      </ScrollView>

      {falha ? <Aviso>{falha}</Aviso> : null}
      {podeEscrever ? (
        <>
          <Campo rotulo="Sua mensagem" multilinha value={texto} onChangeText={setTexto} maxLength={2000} placeholder="Escreva aqui" />
          <View className="mt-3 flex-row flex-wrap gap-3">
            <Botao onPress={enviar} desligado={enviando || !texto.trim()}>
              {enviando ? 'Enviando…' : 'Enviar'}
            </Botao>
            {!daEmpresa ? (
              <Botao tipo="secundario" onPress={trocarBloqueio}>
                {conversa.bloqueada ? 'Desbloquear empresa' : 'Bloquear empresa'}
              </Botao>
            ) : null}
          </View>
        </>
      ) : null}
    </Tela>
  );
}
