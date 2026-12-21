/* Painel da empresa: cadastro (CNPJ e endereço), situação da verificação, vagas publicadas e busca de candidatos. */
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { Aviso, Botao, Campo, Cartao, Grade, Secao, Selo, Tela, Titulo, faixa } from '../../components/ui';
import { cadastrarEmpresa, cnpjValido, vagasDaEmpresa, NOMES_MODELO, type LinhaVaga } from '../../dados/empresa';
import { useEmpresa } from '../../components/AreaEmpresa';

export default function PainelEmpresa() {
  const { empresa } = useEmpresa();
  return empresa ? <Painel /> : <Cadastro />;
}

function Cadastro() {
  const { recarregar } = useEmpresa();
  const [f, setF] = useState({ nome: '', cnpj: '', endereco: '', cidade: '' });
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const mudar = (k: keyof typeof f) => (t: string) => setF(x => ({ ...x, [k]: t }));

  const enviar = async () => {
    setErro(null);
    if (f.nome.trim().length < 2) return setErro('Digite o nome da empresa.');
    if (!cnpjValido(f.cnpj)) return setErro('Confira o CNPJ: os números não batem.');
    if (f.endereco.trim().length < 5) return setErro('Digite o endereço completo, com número.');
    if (f.cidade.trim().length < 2) return setErro('Digite a cidade.');
    setEnviando(true);
    const r = await cadastrarEmpresa({ nome: f.nome.trim(), cnpj: f.cnpj, endereco: f.endereco.trim(), cidade: f.cidade.trim() });
    setEnviando(false);
    if (r.erro) return setErro(r.erro);
    await recarregar();
  };

  return (
    <Tela estreito>
      <Titulo sub="A equipe do Nivo confere o CNPJ e o endereço antes de as vagas aparecerem para os candidatos. Aqui o endereço fica sempre à vista.">
        Cadastrar a empresa
      </Titulo>
      <View className="max-w-md">
        {erro ? <Aviso>{erro}</Aviso> : null}
        <Campo rotulo="Nome da empresa" value={f.nome} onChangeText={mudar('nome')} autoComplete="organization" />
        <Campo rotulo="CNPJ" value={f.cnpj} onChangeText={mudar('cnpj')} inputMode="numeric" placeholder="00.000.000/0000-00" />
        <Campo rotulo="Endereço" value={f.endereco} onChangeText={mudar('endereco')} placeholder="Rua, número, bairro" />
        <Campo rotulo="Cidade" value={f.cidade} onChangeText={mudar('cidade')} placeholder="Ex.: São Paulo, SP" />
        <View className="flex-row">
          <Botao onPress={enviar} desligado={enviando}>
            {enviando ? 'Enviando…' : 'Cadastrar empresa'}
          </Botao>
        </View>
      </View>
    </Tela>
  );
}

function Painel() {
  const { empresa } = useEmpresa();
  const [vagas, setVagas] = useState<LinhaVaga[] | null>(null);
  useFocusEffect(
    useCallback(() => {
      vagasDaEmpresa(empresa!.id).then(setVagas, () => setVagas([]));
    }, [empresa]),
  );
  if (!empresa) return null;

  return (
    <Tela>
      <Titulo sub={`${empresa.endereco} · ${empresa.cidade}`}>{empresa.nome}</Titulo>
      {empresa.verificada ? null : (
        <Aviso tipo="ok">
          Recebemos o cadastro. A equipe do Nivo confere o CNPJ e o endereço, e só depois disso as suas vagas aparecem para os
          candidatos. Você já pode publicar: elas ficam guardadas até a verificação.
        </Aviso>
      )}

      <View className="flex-row flex-wrap gap-3">
        <Botao href="/empresa/vaga/nova">Publicar vaga</Botao>
        <Botao tipo="secundario" href="/empresa/buscar" desligado={!empresa.verificada}>
          Buscar candidatos
        </Botao>
        <Botao tipo="secundario" href="/empresa/mensagens">
          Mensagens
        </Botao>
      </View>

      <Secao>Suas vagas</Secao>
      {vagas === null ? (
        <Text className="text-base text-apagado">Carregando…</Text>
      ) : vagas.length === 0 ? (
        <Text className="text-base text-apagado">Nenhuma vaga ainda. Publique a primeira: você escolhe as competências e os candidatos chegam já testados.</Text>
      ) : (
        <Grade>
          {vagas.map(v => (
            <Cartao key={v.id} href={`/empresa/vaga/${v.id}`}>
              <View className="mb-2 flex-row flex-wrap gap-2">
                <Selo cor={v.aberta ? 'nivel' : 'neutro'}>{v.aberta ? 'Aberta' : 'Fechada'}</Selo>
                <Selo>{v.contrato}</Selo>
                <Selo>{NOMES_MODELO[v.modelo]}</Selo>
              </View>
              <Text className="text-lg font-semibold text-texto">{v.titulo}</Text>
              <Text className="text-base text-apagado">{v.cidade}</Text>
              <Text className="mt-1 text-base font-semibold text-texto">{faixa([v.salario_min, v.salario_max])}</Text>
            </Cartao>
          ))}
        </Grade>
      )}
    </Tela>
  );
}
