import { Text } from 'react-native';
import { CartaoVaga } from '../../components/CartaoVaga';
import { Grade, Secao, Tela, Titulo } from '../../components/ui';
import { COLETADO_EM, VAGAS_EXTERNAS, VAGAS_NIVO } from '../../dados/exemplos';

/* Duas partes, para ninguém confundir (Marcel, 20/12/2026): as vagas do Nivo, em que a empresa escolhe as competências e a
   candidatura libera com as provas, e as externas, trazidas pelo bot de outros sites, com candidatura direto na original. */
export default function Vagas() {
  return (
    <Tela>
      <Titulo sub="Aqui ninguém paga para aparecer primeiro.">Vagas</Titulo>

      <Secao>Vagas do Nivo</Secao>
      <Text className="-mt-1 mb-4 max-w-3xl text-base text-apagado">
        A empresa escolheu as competências e ligou cada uma aos cursos gratuitos. Passou nas provas, a candidatura libera, e toda
        candidatura recebe resposta.
      </Text>
      <Grade>
        {VAGAS_NIVO.map(v => (
          <CartaoVaga key={v.id} v={v} />
        ))}
      </Grade>

      <Secao>Vagas de outros sites</Secao>
      <Text className="-mt-1 mb-4 max-w-3xl text-base text-apagado">
        {VAGAS_EXTERNAS.length
          ? `Trazidas de outros sites${COLETADO_EM ? `, em ${new Date(COLETADO_EM).toLocaleDateString('pt-BR')}` : ''}. Não foram publicadas no Nivo: a candidatura é feita no site original, as competências são só sugestão para você se preparar e nem toda empresa informa o salário.`
          : 'Ainda não há vagas de outros sites. Elas aparecem aqui quando o bot de vagas rodar.'}
      </Text>
      <Grade>
        {VAGAS_EXTERNAS.map(v => (
          <CartaoVaga key={v.id} v={v} />
        ))}
      </Grade>
    </Tela>
  );
}
