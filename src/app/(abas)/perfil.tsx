/* O perfil do candidato. Sem conta: o progresso do aparelho e um convite para criar a conta. Com conta: dados, currículo
   em PDF, certificados, provas com nota, cursos feitos e candidaturas, guardados no Supabase.
   Marcel 20/12/2026: a empresa vê o perfil de quem se candidatou às vagas dela; e a empresa também pode buscar
   candidatos, só os que marcaram "Aceito ser encontrado" (a área da empresa ainda não existe). */
import { FileText, LogOut, Trash2 } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, Switch, Text, View } from 'react-native';
import { Aviso, Botao, Campo, Cartao, Secao, Selo, Tela, Titulo, useLargo } from '../../components/ui';
import { useConta } from '../../dados/conta';
import {
  abrirArquivo,
  adicionarCertificado,
  enviarCurriculo,
  lerCertificados,
  lerPerfil,
  removerCertificado,
  removerCurriculo,
  salvarPerfil,
  type Certificado,
  type Perfil as DadosPerfil,
} from '../../dados/documentos';
import { COMPETENCIAS, CURSOS, vaga } from '../../dados/exemplos';
import { aprovado, melhorNota, useProgresso } from '../../dados/progresso';
import { configurado } from '../../dados/supabase';
import { COR } from '../../tema/cores';

export default function Perfil() {
  const { usuario, email, sair, recuperando } = useConta();
  const largo = useLargo();

  return (
    <Tela>
      <View className={largo ? 'flex-row items-start justify-between gap-6' : ''}>
        <Titulo sub={usuario ? `Conta: ${email}` : configurado ? 'Sem conta, tudo fica guardado só neste aparelho.' : 'Por enquanto, tudo fica guardado neste aparelho.'}>Perfil</Titulo>
        {usuario ? (
          <Pressable onPress={sair} accessibilityRole="button" className="min-h-toque flex-row items-center gap-2 self-start rounded-full border border-borda bg-cartao px-4">
            <LogOut size={18} color={COR.apagado} />
            <Text className="text-base text-apagado">Sair</Text>
          </Pressable>
        ) : null}
      </View>

      {recuperando ? <NovaSenha /> : null}
      {usuario ? <ComConta usuario={usuario} /> : <SemConta />}
    </Tela>
  );
}

function NovaSenha() {
  const { novaSenha } = useConta();
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  return (
    <Cartao destaque>
      <Text className="mb-3 text-lg font-semibold text-texto">Crie a sua senha nova</Text>
      {erro ? <Aviso>{erro}</Aviso> : null}
      <Campo rotulo="Senha nova" value={senha} onChangeText={setSenha} secureTextEntry autoComplete="new-password" />
      <View className="flex-row">
        <Botao onPress={async () => setErro((await novaSenha(senha)).erro ?? null)}>Salvar senha</Botao>
      </View>
    </Cartao>
  );
}

function SemConta() {
  const { nome, setNome, apagarTudo } = useProgresso();
  const [texto, setTexto] = useState(nome);
  const largo = useLargo();
  return (
    <>
      {configurado ? (
      <Cartao destaque>
        <Text className="text-lg font-semibold text-texto">Crie a sua conta grátis</Text>
        <Text className="mb-4 mt-1 text-base text-apagado">
          Com a conta você envia o currículo em PDF, anexa certificados e guarda as provas com nota e os cursos feitos. As
          empresas veem esse perfil quando você se candidata às vagas delas. O que você já fez neste aparelho vai junto.
        </Text>
        <View className="flex-row">
          <Botao href="/entrar" desligado={!configurado}>
            Entrar ou criar conta
          </Botao>
        </View>
      </Cartao>
      ) : null}

      <View className="max-w-md">
        <Campo rotulo="Como quer ser chamado?" value={texto} onChangeText={setTexto} onBlur={() => setNome(texto.trim())} placeholder="Seu nome" />
      </View>
      <View className={largo ? 'flex-row items-start gap-10' : ''}>
        <View className={largo ? 'flex-1' : ''}>
          <Provas />
          <Cursos />
        </View>
        <View className={largo ? 'flex-1' : ''}>
          <Candidaturas />
        </View>
      </View>
      <View className="mt-10 flex-row">
        <Botao tipo="secundario" onPress={apagarTudo}>
          Apagar meu progresso neste aparelho
        </Botao>
      </View>
    </>
  );
}

function ComConta({ usuario }: { usuario: string }) {
  const largo = useLargo();
  const { guardado, setNome } = useProgresso();
  const [perfil, setPerfil] = useState<DadosPerfil | null>(null);
  const [certs, setCerts] = useState<Certificado[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [salvo, setSalvo] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [form, setForm] = useState({ nome: '', cidade: '', resumo: '' });
  const [cert, setCert] = useState({ titulo: '', emissor: '' });

  const carregar = useCallback(async () => {
    try {
      const [p, c] = await Promise.all([lerPerfil(usuario), lerCertificados(usuario)]);
      setPerfil(p);
      setCerts(c);
      if (p) setForm({ nome: p.nome ?? '', cidade: p.cidade ?? '', resumo: p.resumo ?? '' });
    } catch {
      setErro('Não deu para carregar o seu perfil. Confira a internet e recarregue a página.');
    }
  }, [usuario]);
  useEffect(() => {
    carregar();
  }, [carregar]);

  /* roda uma ação, mostra o erro em uma frase e recarrega */
  const fazer = async (f: () => Promise<{ erro?: string }>) => {
    setErro(null);
    setOcupado(true);
    const r = await f();
    setOcupado(false);
    if (r.erro) setErro(r.erro);
    await carregar();
  };

  const abrir = async (caminho: string) => {
    const r = await abrirArquivo(caminho);
    if (r.erro) setErro(r.erro);
    else if (r.url) Linking.openURL(r.url);
  };

  const salvarDados = () =>
    fazer(async () => {
      const r = await salvarPerfil(usuario, { nome: form.nome.trim() || null, cidade: form.cidade.trim() || null, resumo: form.resumo.trim() || null });
      if (!r.erro) {
        setNome(form.nome.trim());
        setSalvo(true);
        setTimeout(() => setSalvo(false), 2500);
      }
      return r;
    });

  return (
    <>
      {erro ? <Aviso>{erro}</Aviso> : null}
      {guardado === 'erro' ? <Aviso>Parte do seu progresso não subiu para a conta. Vamos tentar de novo na próxima vez que você entrar.</Aviso> : null}

      <View className={largo ? 'flex-row items-start gap-10' : ''}>
        <View className={largo ? 'flex-1' : ''}>
          <Secao>Seus dados</Secao>
          <Campo rotulo="Nome" value={form.nome} onChangeText={nome => setForm(f => ({ ...f, nome }))} autoComplete="name" />
          <Campo rotulo="Cidade" value={form.cidade} onChangeText={cidade => setForm(f => ({ ...f, cidade }))} placeholder="Ex.: Campinas, SP" />
          <Campo
            rotulo="Sobre você"
            multilinha
            value={form.resumo}
            onChangeText={resumo => setForm(f => ({ ...f, resumo }))}
            placeholder="Em poucas linhas: o que você sabe fazer e o que procura."
            maxLength={2000}
          />
          <View className="flex-row items-center gap-4">
            <Botao onPress={salvarDados} desligado={ocupado}>
              Salvar dados
            </Botao>
            {salvo ? <Text className="text-base text-nivel-forte">Salvo</Text> : null}
          </View>

          <Secao>Currículo</Secao>
          {perfil?.curriculo_caminho ? (
            <View className="mb-3 flex-row items-center gap-3 rounded-2xl border border-borda bg-cartao p-4">
              <FileText size={22} color={COR['nivel-forte']} />
              <Pressable onPress={() => abrir(perfil.curriculo_caminho!)} accessibilityRole="link" className="min-h-toque flex-1 justify-center">
                <Text className="text-base font-semibold text-texto underline" numberOfLines={1}>
                  {perfil.curriculo_nome ?? 'curriculo.pdf'}
                </Text>
              </Pressable>
              <IconeApagar rotulo="Remover currículo" onPress={() => fazer(() => removerCurriculo(usuario, perfil.curriculo_caminho!))} />
            </View>
          ) : (
            <Text className="mb-3 text-base text-apagado">Envie o seu currículo em PDF, até 10 MB.</Text>
          )}
          <View className="flex-row">
            <Botao tipo="secundario" onPress={() => fazer(() => enviarCurriculo(usuario))} desligado={ocupado}>
              {perfil?.curriculo_caminho ? 'Trocar o PDF' : 'Enviar currículo em PDF'}
            </Botao>
          </View>

          <Secao>Certificados</Secao>
          {certs.length === 0 ? <Text className="mb-3 text-base text-apagado">Nenhum certificado ainda.</Text> : null}
          {certs.map(c => (
            <View key={c.id} className="mb-2 flex-row items-center gap-3 rounded-2xl border border-borda bg-cartao p-4">
              <View className="flex-1">
                <Text className="text-base font-semibold text-texto">{c.titulo}</Text>
                {c.emissor ? <Text className="text-sm text-apagado">{c.emissor}</Text> : null}
                {c.arquivo_caminho ? (
                  <Pressable onPress={() => abrir(c.arquivo_caminho!)} accessibilityRole="link" className="min-h-toque justify-center self-start">
                    <Text className="text-sm font-semibold text-nivel-forte underline">Ver arquivo</Text>
                  </Pressable>
                ) : (
                  <Text className="text-sm text-apagado">Sem arquivo</Text>
                )}
              </View>
              <IconeApagar rotulo={`Remover ${c.titulo}`} onPress={() => fazer(() => removerCertificado(c))} />
            </View>
          ))}
          <View className="mt-2 rounded-2xl border border-borda bg-cartao p-4">
            <Campo rotulo="Nome do certificado" value={cert.titulo} onChangeText={titulo => setCert(c => ({ ...c, titulo }))} placeholder="Ex.: Curso de Python 3, Mundo 1" />
            <Campo rotulo="Quem emitiu" value={cert.emissor} onChangeText={emissor => setCert(c => ({ ...c, emissor }))} placeholder="Ex.: Curso em Vídeo" />
            <View className="flex-row flex-wrap gap-3">
              {(
                [
                  [true, 'Anexar arquivo e salvar'],
                  [false, 'Salvar sem arquivo'],
                ] as const
              ).map(([comArquivo, texto]) => (
                <Botao
                  key={texto}
                  tipo={comArquivo ? 'principal' : 'secundario'}
                  desligado={ocupado || !cert.titulo.trim()}
                  onPress={() =>
                    fazer(async () => {
                      const r = await adicionarCertificado(usuario, cert.titulo, cert.emissor, comArquivo);
                      if (!('erro' in r) && !('cancelado' in r)) setCert({ titulo: '', emissor: '' });
                      return 'erro' in r ? { erro: r.erro } : {};
                    })
                  }
                >
                  {texto}
                </Botao>
              ))}
            </View>
          </View>
        </View>

        <View className={largo ? 'flex-1' : ''}>
          <Secao>Quem vê o seu perfil</Secao>
          <Text className="mb-3 text-base text-apagado">
            A empresa vê o seu perfil, currículo, certificados, provas com nota e cursos feitos quando você se candidata a uma vaga
            dela. Seu e-mail e seu telefone nunca aparecem: a empresa fala com você por mensagem no Nivo.
          </Text>
          <View className="mb-3 self-start">
            <Botao tipo="secundario" href="/mensagens">
              Mensagens das empresas
            </Botao>
          </View>
          <View className="flex-row items-center gap-4 rounded-2xl border border-borda bg-cartao p-4">
            <View className="flex-1">
              <Text className="text-base font-semibold text-texto">Aceito ser encontrado por empresas</Text>
              <Text className="text-sm text-apagado">Empresas verificadas poderão achar o seu perfil numa busca e mandar mensagem pelo Nivo.</Text>
            </View>
            <Switch
              value={!!perfil?.aceita_ser_encontrado}
              onValueChange={v => fazer(() => salvarPerfil(usuario, { aceita_ser_encontrado: v }))}
              trackColor={{ true: COR.nivel, false: COR.borda }}
              thumbColor={COR.cartao}
              accessibilityLabel="Aceito ser encontrado por empresas"
            />
          </View>

          <Provas />
          <Cursos />
          <Candidaturas />
        </View>
      </View>
    </>
  );
}

function IconeApagar({ rotulo, onPress }: { rotulo: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={rotulo} className="min-h-toque min-w-toque items-center justify-center rounded-full hover:bg-fundo">
      <Trash2 size={20} color={COR.perigo} />
    </Pressable>
  );
}

function Provas() {
  const { tentativas } = useProgresso();
  const { usuario } = useConta();
  const feitas = COMPETENCIAS.filter(c => tentativas[c.id]?.length);
  return (
    <>
      <Secao>Provas</Secao>
      <Text className="mb-3 text-base text-apagado">A competência aprovada vale em todas as vagas que pedem a mesma.</Text>
      {feitas.length === 0 ? (
        <Text className="text-base text-apagado">Nenhuma prova ainda. Comece por Aprender ou por uma vaga.</Text>
      ) : (
        feitas.map(c => {
          const ts = tentativas[c.id];
          const ok = aprovado(ts);
          return (
            <View key={c.id} className="mb-2 flex-row items-center justify-between gap-3 rounded-2xl border border-borda bg-cartao p-4">
              <View className="flex-1">
                <Text className="text-base font-semibold text-texto">{c.nome}</Text>
                <Text className="text-sm text-apagado">
                  {`Melhor nota ${Math.round((melhorNota(ts) ?? 0) * 100)}% · ${ts.length} ${ts.length === 1 ? 'tentativa' : 'tentativas'}`}
                </Text>
                {usuario && ts.some(t => !t.naConta) ? (
                  <Text className="text-sm text-apagado">
                    {ts.every(t => !t.naConta) ? 'Feita sem conta: refaça com a conta para valer para as empresas.' : 'Algumas feitas sem conta só valem neste aparelho.'}
                  </Text>
                ) : null}
              </View>
              <Selo cor={ok ? 'nivel' : 'neutro'}>{ok ? 'Aprovado' : 'Ainda não'}</Selo>
            </View>
          );
        })
      )}
    </>
  );
}

function Cursos() {
  const { cursosVistos } = useProgresso();
  const cursos = CURSOS.filter(c => cursosVistos.includes(c.id));
  return (
    <>
      <Secao>Cursos feitos</Secao>
      {cursos.length === 0 ? (
        <Text className="text-base text-apagado">Nenhum curso marcado ainda.</Text>
      ) : (
        cursos.map(c => (
          <Text key={c.id} className="mb-1 text-base text-texto">
            {`${c.titulo} · ${c.fonte}`}
          </Text>
        ))
      )}
    </>
  );
}

function Candidaturas() {
  const { candidaturas } = useProgresso();
  return (
    <>
      <Secao>Candidaturas</Secao>
      {candidaturas.length === 0 ? (
        <Text className="text-base text-apagado">Nenhuma candidatura ainda.</Text>
      ) : (
        candidaturas.map(c => {
          const v = vaga(c.vaga);
          return (
            <Cartao key={c.vaga} href={`/vaga/${c.vaga}`}>
              <Text className="text-lg font-semibold text-texto">{v?.titulo ?? 'Vaga encerrada'}</Text>
              <Text className="text-base text-apagado">{`${v?.empresa ?? ''} · enviada em ${new Date(c.quando).toLocaleDateString('pt-BR')}`}</Text>
              <Text className="mt-1 text-sm text-apagado">Aguardando resposta</Text>
            </Cartao>
          );
        })
      )}
    </>
  );
}
