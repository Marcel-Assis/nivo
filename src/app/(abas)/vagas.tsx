import { CartaoVaga } from '../../components/CartaoVaga';
import { Grade, Tela, Titulo } from '../../components/ui';
import { COLETADO_EM, VAGAS } from '../../dados/exemplos';

export default function Vagas() {
  const sub = COLETADO_EM
    ? `${VAGAS.length} vagas reais com salário, atualizadas em ${new Date(COLETADO_EM).toLocaleDateString('pt-BR')}. A candidatura termina na vaga original.`
    : 'Vagas de exemplo, até o bot de vagas rodar. Aqui ninguém paga para aparecer primeiro.';
  return (
    <Tela>
      <Titulo sub={sub}>Vagas</Titulo>
      <Grade>
        {VAGAS.map(v => (
          <CartaoVaga key={v.id} v={v} />
        ))}
      </Grade>
    </Tela>
  );
}
