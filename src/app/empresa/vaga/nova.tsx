/* Publicar vaga do Nivo: salário e endereço obrigatórios (transparência) e as competências que a vaga exige.
   Cada competência já vem ligada aos cursos gratuitos e à prova do Nivo: o candidato só se candidata depois de passar. */
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { useEmpresa } from '../../../components/AreaEmpresa';
import { Aviso, Botao, Campo, Ficha, Secao, Tela, Titulo, useLargo } from '../../../components/ui';
import { publicarVaga, type Modelo } from '../../../dados/empresa';
import { COMPETENCIAS, cursosDe, type Contrato } from '../../../dados/exemplos';

const MODELOS: [Modelo, string][] = [['presencial', 'Presencial'], ['hibrido', 'Híbrido'], ['remoto', 'Remoto']];
const CONTRATOS: Contrato[] = ['CLT', 'PJ', 'Estágio', 'Aprendiz', 'Temporário'];
const numero = (s: string) => Number(s.replace(/\D/g, '')) || 0;

export default function NovaVaga() {
  const { empresa } = useEmpresa();
  const largo = useLargo();
  const [f, setF] = useState({ titulo: '', descricao: '', endereco: empresa?.endereco ?? '', bairro: '', cidade: empresa?.cidade ?? '', min: '', max: '' });
  const [modelo, setModelo] = useState<Modelo>('presencial');
  const [contrato, setContrato] = useState<Contrato>('CLT');
  const [exige, setExige] = useState<string[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const mudar = (k: keyof typeof f) => (t: string) => setF(x => ({ ...x, [k]: t }));
  const alternar = (id: string) => setExige(e => (e.includes(id) ? e.filter(x => x !== id) : [...e, id]));
  if (!empresa) return null;

  const enviar = async () => {
    setErro(null);
    const min = numero(f.min);
    const max = numero(f.max) || min;
    if (f.titulo.trim().length < 3) return setErro('Digite o cargo.');
    if (f.descricao.trim().length < 20) return setErro('Descreva a vaga em pelo menos uma frase: o que a pessoa vai fazer.');
    if (!f.endereco.trim() || !f.cidade.trim()) return setErro('O endereço e a cidade são obrigatórios: no Nivo eles ficam à vista.');
    if (!min) return setErro('O salário é obrigatório: no Nivo ele fica à vista.');
    if (max < min) return setErro('O salário máximo não pode ser menor que o mínimo.');
    if (!exige.length) return setErro('Escolha pelo menos uma competência. É ela que libera a candidatura.');
    setEnviando(true);
    const r = await publicarVaga({
      empresa: empresa.id,
      titulo: f.titulo.trim(),
      descricao: f.descricao.trim(),
      endereco: f.endereco.trim(),
      bairro: f.bairro.trim() || null,
      cidade: f.cidade.trim(),
      modelo,
      contrato,
      salario_min: min,
      salario_max: max,
      exige,
    });
    setEnviando(false);
    if (r.erro) return setErro(r.erro);
    router.replace(`/empresa/vaga/${r.id}`);
  };

  return (
    <Tela voltar="/empresa">
      <Titulo sub="Salário e endereço sempre à vista. Os candidatos chegam depois de passar nas provas das competências que você escolher.">Publicar vaga</Titulo>
      {erro ? <Aviso>{erro}</Aviso> : null}
      <View className={largo ? 'flex-row items-start gap-10' : ''}>
        <View className={largo ? 'flex-1' : ''}>
          <Campo rotulo="Cargo" value={f.titulo} onChangeText={mudar('titulo')} placeholder="Ex.: Desenvolvedor(a) front-end júnior" />
          <Campo rotulo="O que a pessoa vai fazer" multilinha value={f.descricao} onChangeText={mudar('descricao')} maxLength={5000} />
          <Campo rotulo="Endereço de trabalho" value={f.endereco} onChangeText={mudar('endereco')} />
          <Campo rotulo="Bairro" value={f.bairro} onChangeText={mudar('bairro')} />
          <Campo rotulo="Cidade" value={f.cidade} onChangeText={mudar('cidade')} />
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Campo rotulo="Salário de (R$)" value={f.min} onChangeText={mudar('min')} inputMode="numeric" placeholder="3000" />
            </View>
            <View className="flex-1">
              <Campo rotulo="até (R$)" value={f.max} onChangeText={mudar('max')} inputMode="numeric" placeholder="4000" />
            </View>
          </View>
          <Text className="mb-2 text-base text-apagado">Modelo</Text>
          <View className="mb-4 flex-row flex-wrap gap-2">
            {MODELOS.map(([id, nome]) => (
              <Ficha key={id} ativa={modelo === id} onPress={() => setModelo(id)}>
                {nome}
              </Ficha>
            ))}
          </View>
          <Text className="mb-2 text-base text-apagado">Contrato</Text>
          <View className="mb-4 flex-row flex-wrap gap-2">
            {CONTRATOS.map(c => (
              <Ficha key={c} ativa={contrato === c} onPress={() => setContrato(c)}>
                {c}
              </Ficha>
            ))}
          </View>
        </View>

        <View className={largo ? 'flex-1' : ''}>
          <Secao>Competências que a vaga exige</Secao>
          <Text className="mb-3 text-base text-apagado">Cada uma já vem com cursos gratuitos e uma prova do Nivo.</Text>
          {COMPETENCIAS.map(c => {
            const ativa = exige.includes(c.id);
            return (
              <View key={c.id} className={`mb-2 rounded-2xl border p-4 ${ativa ? 'border-nivel-forte bg-nivel-suave' : 'border-borda bg-cartao'}`}>
                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex-1">
                    <Text className="text-base font-semibold text-texto">{c.nome}</Text>
                    <Text className="text-sm text-apagado">{cursosDe(c.id).map(k => k.titulo).join(' · ')}</Text>
                  </View>
                  <Ficha ativa={ativa} onPress={() => alternar(c.id)}>
                    {ativa ? 'Exigida' : 'Exigir'}
                  </Ficha>
                </View>
              </View>
            );
          })}
          <View className="mt-4 flex-row">
            <Botao onPress={enviar} desligado={enviando}>
              {enviando ? 'Publicando…' : 'Publicar vaga'}
            </Botao>
          </View>
        </View>
      </View>
    </Tela>
  );
}
