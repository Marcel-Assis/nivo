/* O que o app deixa no aparelho para o widget do Hoje (frente 02, E2). O widget não lê o banco nem a loja: só estes dados,
   que o app grava quando o dia muda (src/widget/AtualizarWidget.tsx). Tudo JSON simples, porque passa para o código nativo. */

/* um passo que ainda falta, com a cor da área (o ponto de 8 px); o nome do remédio nunca vai, só "Remédio" e a hora */
export type PassoWidget = { n: string; c: string | null };

export type DiaWidget = {
  dia: string; // AAAA-MM-DD, o dia do aparelho
  rotulo: string; // "Sábado, 27"
  feitos: number;
  total: number;
  frase: [string, string]; // a frase grande: a primeira parte em texto, a segunda com o marca-texto ("Faltam", "4 passos")
  passos: PassoWidget[]; // os próximos que faltam, até 4
  mais: number; // quantos faltam além dos que aparecem
};

/* entrar: sem login (ou acabou de sair); dia: com os dias de hoje e de amanhã, para o widget virar o dia sozinho à meia-noite */
export type WidgetHojeProps = { estado: 'entrar' } | { estado: 'dia'; dias: DiaWidget[] };

export const WIDGET_ENTRAR: WidgetHojeProps = { estado: 'entrar' };
