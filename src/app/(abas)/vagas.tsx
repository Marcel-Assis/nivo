import { CartaoVaga } from '../../components/CartaoVaga';
import { Grade, Tela, Titulo } from '../../components/ui';
import { VAGAS } from '../../dados/exemplos';

export default function Vagas() {
  return (
    <Tela>
      <Titulo sub="Ordenadas por quanto combinam com você. Aqui ninguém paga para aparecer primeiro.">Vagas</Titulo>
      <Grade>
        {VAGAS.map(v => (
          <CartaoVaga key={v.id} v={v} />
        ))}
      </Grade>
    </Tela>
  );
}
