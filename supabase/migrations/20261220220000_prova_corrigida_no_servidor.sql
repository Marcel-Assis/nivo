-- A prova passa a ser sorteada e corrigida no servidor: a nota que a empresa vê não pode ser inventada no navegador.
-- O banco de questões com as respostas fica no esquema privado (fora da API). Limites no servidor: até 3 provas
-- começadas por competência em 24 h e 10 minutos entre uma e outra; 30 minutos para entregar.
-- Sem login, o site continua com a prova local (src/dados/exemplos.ts), que só vale no aparelho.

create table privado.questoes (
  id text primary key,
  competencia text not null,
  enunciado text not null,
  opcoes text[] not null check (cardinality(opcoes) between 2 and 6),
  certa int not null check (certa >= 0)
);
create index questoes_competencia_idx on privado.questoes (competencia);

create table privado.provas_abertas (
  id uuid primary key default gen_random_uuid(),
  usuario uuid not null references auth.users (id) on delete cascade,
  competencia text not null,
  questoes text[] not null,
  aberta_em timestamptz not null default now(),
  entregue_em timestamptz
);
create index provas_abertas_usuario_idx on privado.provas_abertas (usuario, competencia, aberta_em);
revoke all on privado.questoes, privado.provas_abertas from public, anon, authenticated;

-- a prova gravada agora só entra pela correção do servidor
drop policy "provas: dono grava" on public.provas;

create function public.sortear_prova(p_competencia text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := auth.uid();
  n_dia int;
  ultima timestamptz;
  ids text[];
  nova uuid;
begin
  if eu is null then raise exception 'entre na conta para fazer a prova valendo'; end if;
  select count(*), max(aberta_em) into n_dia, ultima from privado.provas_abertas
    where usuario = eu and competencia = p_competencia and aberta_em > now() - interval '24 hours';
  if n_dia >= 3 then raise exception 'limite: % tentativas em 24 horas', n_dia; end if;
  if ultima > now() - interval '10 minutes' then raise exception 'espera: próxima tentativa às %', to_char((ultima + interval '10 minutes') at time zone 'America/Sao_Paulo', 'HH24:MI'); end if;
  select array_agg(id) into ids from (select id from privado.questoes where competencia = p_competencia order by random() limit 5) s;
  if ids is null or cardinality(ids) < 5 then raise exception 'prova não encontrada'; end if;
  insert into privado.provas_abertas (usuario, competencia, questoes) values (eu, p_competencia, ids) returning id into nova;
  return jsonb_build_object('id', nova, 'questoes', (
    select jsonb_agg(jsonb_build_object('id', q.id, 'enunciado', q.enunciado, 'opcoes', to_jsonb(q.opcoes)) order by array_position(ids, q.id))
    from privado.questoes q where q.id = any (ids)));
end $$;

-- p_respostas: { "id_da_questao": índice da opção escolhida (na ordem original) }
create function public.entregar_prova(p_prova uuid, p_respostas jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := auth.uid();
  p privado.provas_abertas;
  certos int;
  total int;
  passou boolean;
begin
  select * into p from privado.provas_abertas where id = p_prova and usuario = eu for update;
  if not found then raise exception 'prova não encontrada'; end if;
  if p.entregue_em is not null then raise exception 'prova já entregue'; end if;
  if p.aberta_em < now() - interval '30 minutes' then raise exception 'tempo esgotado'; end if;
  total := cardinality(p.questoes);
  select count(*) into certos from privado.questoes q
    where q.id = any (p.questoes) and (p_respostas ->> q.id) ~ '^[0-9]+$' and (p_respostas ->> q.id)::int = q.certa;
  passou := certos::numeric / total >= 0.7;
  update privado.provas_abertas set entregue_em = now() where id = p.id;
  insert into public.provas (usuario, competencia, acertos, total, aprovado) values (eu, p.competencia, certos, total, passou);
  return jsonb_build_object('acertos', certos, 'total', total, 'aprovado', passou, 'feita_em', now());
end $$;

revoke execute on function public.sortear_prova(text), public.entregar_prova(uuid, jsonb) from public, anon;
grant execute on function public.sortear_prova(text), public.entregar_prova(uuid, jsonb) to authenticated;
insert into privado.questoes (id, competencia, enunciado, opcoes, certa) values
('l1', 'logica', 'Qual estrutura repete um bloco enquanto uma condição for verdadeira?', array['if', 'while', 'return', 'const'], 1),
('l2', 'logica', 'Se x = 7, qual o resultado de x % 2?', array['3', '3,5', '1', '0'], 2),
('l3', 'logica', 'O que é uma variável?', array['Um erro do programa', 'Um nome que guarda um valor', 'Um tipo de computador', 'Uma linha em branco'], 1),
('l4', 'logica', 'A condição (idade >= 18 E tem_cnh) é verdadeira para quem tem 17 anos e CNH?', array['Sim', 'Não', 'Depende da cidade', 'Só aos domingos'], 1),
('l5', 'logica', 'Quantas vezes o laço "para i de 1 até 5" executa?', array['4', '5', '6', 'Infinitas'], 1),
('l6', 'logica', 'Para achar o maior número de uma lista, o mais simples é:', array['Ordenar ao contrário e apagar tudo', 'Percorrer guardando o maior visto até agora', 'Somar todos', 'Pegar sempre o primeiro'], 1),
('h1', 'html-css', 'Qual tag cria um link?', array['<link>', '<a>', '<href>', '<url>'], 1),
('h2', 'html-css', 'Qual propriedade do CSS muda a cor do texto?', array['font-color', 'text-color', 'color', 'background'], 2),
('h3', 'html-css', 'Para a página se ajustar ao celular, usamos:', array['Media queries', 'Tabelas', 'Imagens maiores', '<marquee>'], 0),
('h4', 'html-css', 'Qual seletor pega o elemento com id="topo"?', array['.topo', '#topo', 'topo', '*topo'], 1),
('h5', 'html-css', 'display: flex serve para:', array['Esconder o elemento', 'Organizar filhos em linha ou coluna', 'Mudar a fonte', 'Criar animação'], 1),
('h6', 'html-css', 'Qual atributo descreve uma imagem para leitores de tela?', array['title', 'src', 'alt', 'name'], 2),
('j1', 'javascript', 'Qual o resultado de "2" + 2 em JavaScript?', array['4', '"22"', 'Erro', 'undefined'], 1),
('j2', 'javascript', 'Qual declara uma variável que não pode ser reatribuída?', array['var', 'let', 'const', 'fixed'], 2),
('j3', 'javascript', 'Qual método adiciona um item ao fim de um array?', array['push', 'pop', 'shift', 'slice'], 0),
('j4', 'javascript', '[1, 2, 3].map(n => n * 2) resulta em:', array['[1, 2, 3]', '[2, 4, 6]', '12', '[3, 2, 1]'], 1),
('j5', 'javascript', 'Para reagir ao clique num botão, usamos:', array['addEventListener("click", …)', 'onLoad()', 'console.log', 'setTimeout'], 0),
('j6', 'javascript', 'O que "await" faz?', array['Para o programa inteiro', 'Espera uma Promise terminar dentro de uma função async', 'Cria um laço', 'Apaga a variável'], 1),
('s1', 'sql', 'Qual comando lê dados de uma tabela?', array['GET', 'SELECT', 'READ', 'OPEN'], 1),
('s2', 'sql', 'Qual cláusula filtra as linhas?', array['WHERE', 'ORDER BY', 'GROUP', 'FROM'], 0),
('s3', 'sql', 'COUNT(*) devolve:', array['A soma', 'O número de linhas', 'A maior linha', 'O nome das colunas'], 1),
('s4', 'sql', 'Para juntar pedidos com os clientes deles, usamos:', array['JOIN', 'UNION ALL sempre', 'DROP', 'LIMIT'], 0),
('s5', 'sql', 'ORDER BY preco DESC ordena:', array['Do mais barato ao mais caro', 'Do mais caro ao mais barato', 'Por nome', 'Aleatório'], 1),
('s6', 'sql', 'Uma chave primária:', array['Pode repetir', 'Identifica cada linha de forma única', 'É sempre texto', 'É opcional em toda linha'], 1),
('y1', 'python', 'O que print("Olá") faz em Python?', array['Lê um valor do teclado', 'Mostra Olá na tela', 'Cria uma variável', 'Apaga a tela'], 1),
('y2', 'python', 'Qual o tipo de input() em Python 3?', array['int', 'float', 'str', 'bool'], 2),
('y3', 'python', 'Qual o resultado de 7 // 2?', array['3,5', '3', '4', '1'], 1),
('y4', 'python', 'Como o Python marca o bloco de um if?', array['Com chaves { }', 'Com a indentação (recuo)', 'Com end', 'Com ponto e vírgula'], 1),
('y5', 'python', 'for i in range(3) repete com i igual a:', array['1, 2, 3', '0, 1, 2', '0, 1, 2, 3', '3 vezes o mesmo valor'], 1),
('y6', 'python', 'Qual estrutura guarda pares chave e valor?', array['list', 'tuple', 'dict', 'set'], 2),
('g1', 'git', 'Qual comando grava as mudanças preparadas no histórico?', array['git push', 'git commit', 'git add', 'git log'], 1),
('g2', 'git', 'git add serve para:', array['Preparar arquivos para o próximo commit', 'Enviar ao GitHub', 'Criar um repositório', 'Apagar arquivos'], 0),
('g3', 'git', 'Uma branch é:', array['Um servidor', 'Uma linha de trabalho separada', 'Um arquivo de senha', 'Um erro'], 1),
('g4', 'git', 'Para trazer as mudanças do repositório remoto:', array['git pull', 'git init', 'git stash', 'git tag'], 0),
('g5', 'git', 'Um conflito de merge acontece quando:', array['A internet cai', 'Duas mudanças alteram as mesmas linhas', 'O commit é grande', 'Falta README'], 1),
('g6', 'git', 'git status mostra:', array['O que mudou e o que está preparado', 'A senha', 'Os colaboradores', 'O tamanho do disco'], 0),
('p1', 'suporte', 'O computador não acessa a internet, mas outros da rede acessam. Primeiro passo:', array['Formatar', 'Conferir cabo/Wi-Fi e o IP da máquina', 'Trocar o roteador', 'Ligar para a operadora'], 1),
('p2', 'suporte', 'Qual a função do DNS?', array['Guardar arquivos', 'Traduzir nomes de sites em endereços IP', 'Proteger contra vírus', 'Aumentar a velocidade'], 1),
('p3', 'suporte', 'Memória RAM serve para:', array['Guardar arquivos para sempre', 'Guardar dados enquanto os programas rodam', 'Ligar o monitor', 'Conectar à rede'], 1),
('p4', 'suporte', 'Ao atender um usuário irritado, o melhor é:', array['Interromper', 'Ouvir, confirmar o problema e dizer o próximo passo', 'Encerrar o chamado', 'Usar termos técnicos'], 1),
('p5', 'suporte', 'Um e-mail pede sua senha "para manutenção". Isso é:', array['Normal', 'Provável phishing: não responder e avisar', 'Obrigatório', 'Um backup'], 1),
('p6', 'suporte', 'ping 8.8.8.8 responde, mas sites por nome não abrem. Provável causa:', array['DNS', 'Placa de vídeo', 'Teclado', 'Monitor'], 0),
('l7', 'logica', 'Qual o valor de x depois de: x = 3; x = x + 2; x = x * 2?', array['10', '8', '7', '5'], 0),
('l8', 'logica', 'A expressão (verdadeiro OU falso) resulta em:', array['Verdadeiro', 'Falso', 'Erro', 'Nulo'], 0),
('l9', 'logica', 'Um algoritmo é:', array['Uma sequência finita de passos para resolver um problema', 'Um tipo de computador', 'Uma linguagem só de matemática', 'Um vírus'], 0),
('l10', 'logica', 'NÃO (5 > 3) resulta em:', array['Verdadeiro', 'Falso', '2', '8'], 1),
('l11', 'logica', 'Para trocar os valores de a e b, o caminho clássico é:', array['a = b; b = a', 'Usar uma variável auxiliar', 'Apagar as duas', 'Somar e pronto'], 1),
('l12', 'logica', 'Um vetor (array) com 5 elementos, começando no índice 0, tem o último no índice:', array['5', '4', '6', '0'], 1),
('l13', 'logica', 'Uma função serve principalmente para:', array['Deixar o código mais lento', 'Agrupar passos que se repetem e dar um nome a eles', 'Desligar o programa', 'Guardar senhas'], 1),
('l14', 'logica', 'O laço "enquanto x < 10" com x começando em 0 e sem nunca mudar x:', array['Roda 10 vezes', 'Não roda', 'Roda para sempre', 'Roda 1 vez'], 2),
('l15', 'logica', 'A média de 4, 6 e 8 é:', array['18', '6', '9', '5'], 1),
('h7', 'html-css', 'Qual tag é usada para o título principal da página?', array['<head>', '<h1>', '<title1>', '<p>'], 1),
('h8', 'html-css', 'No CSS, margin é o espaço:', array['Dentro da borda', 'Fora da borda do elemento', 'Entre letras', 'Do texto ao fundo'], 1),
('h9', 'html-css', 'Qual seletor pega todos os elementos com class="botao"?', array['#botao', '.botao', 'botao', '@botao'], 1),
('h10', 'html-css', 'Qual tag cria uma lista com marcadores (sem números)?', array['<ol>', '<ul>', '<li>', '<list>'], 1),
('h11', 'html-css', 'Para um campo de formulário de e-mail, o melhor é:', array['<input type="email">', '<input type="text-email">', '<email>', '<textarea email>'], 0),
('h12', 'html-css', 'Qual tag liga um arquivo CSS externo?', array['<style src>', '<link rel="stylesheet">', '<css>', '<script>'], 1),
('h13', 'html-css', 'Se duas regras CSS conflitam com o mesmo peso, vale:', array['A primeira', 'A última', 'Nenhuma', 'A mais curta'], 1),
('h14', 'html-css', 'Qual tag é semântica para o rodapé?', array['<bottom>', '<footer>', '<end>', '<div class="fim">'], 1),
('h15', 'html-css', 'padding é o espaço:', array['Entre a borda e o conteúdo', 'Fora da borda', 'Entre duas páginas', 'Do cabeçalho'], 0),
('j7', 'javascript', 'Qual o resultado de 3 === "3"?', array['true', 'false', 'Erro', '"33"'], 1),
('j8', 'javascript', '[1, 2, 3, 4].filter(n => n > 2) resulta em:', array['[3, 4]', '[1, 2]', '2', 'true'], 0),
('j9', 'javascript', 'typeof null em JavaScript é:', array['"null"', '"object"', '"undefined"', '"number"'], 1),
('j10', 'javascript', 'Como se acessa a propriedade nome de const p = { nome: "Ana" }?', array['p->nome', 'p.nome', 'p::nome', 'nome(p)'], 1),
('j11', 'javascript', 'JSON.parse serve para:', array['Transformar texto JSON em objeto', 'Transformar objeto em texto', 'Baixar um arquivo', 'Validar senha'], 0),
('j12', 'javascript', 'fetch("/api") devolve:', array['Os dados na hora', 'Uma Promise', 'Uma string', 'Nada'], 1),
('j13', 'javascript', 'Uma template string usa:', array['Aspas simples', 'Crases, como `Olá ${nome}`', 'Colchetes', 'Parênteses'], 1),
('j14', 'javascript', 'Qual o tamanho de [5, 6, 7]?', array['[5, 6, 7].size', '[5, 6, 7].length, que é 3', '[5, 6, 7].count, que é 3', '7'], 1),
('j15', 'javascript', 'let dentro de um bloco { } fica visível:', array['Em todo o arquivo', 'Só dentro do bloco', 'Em outras abas', 'Só depois do bloco'], 1),
('s7', 'sql', 'Qual comando insere uma linha nova?', array['ADD', 'INSERT INTO', 'PUT', 'NEW'], 1),
('s8', 'sql', 'UPDATE sem WHERE:', array['Não faz nada', 'Altera todas as linhas da tabela', 'Altera só a primeira', 'Dá erro sempre'], 1),
('s9', 'sql', 'GROUP BY cidade com COUNT(*) mostra:', array['Quantas linhas há por cidade', 'As cidades em ordem', 'Só a primeira cidade', 'A soma dos IDs'], 0),
('s10', 'sql', 'Para achar nomes que começam com "Ma", usamos:', array['nome = ''Ma''', 'nome LIKE ''Ma%''', 'nome IN ''Ma''', 'nome START ''Ma'''], 1),
('s11', 'sql', 'Uma chave estrangeira:', array['Liga uma linha a outra tabela', 'É uma senha', 'Apaga dados', 'É sempre única na tabela'], 0),
('s12', 'sql', 'Para testar se um campo está vazio (nulo), usamos:', array['campo = NULL', 'campo IS NULL', 'campo = ''''', 'campo NULL()'], 1),
('s13', 'sql', 'LEFT JOIN traz:', array['Só as linhas que casam nas duas tabelas', 'Todas da tabela da esquerda, casando ou não', 'Só a tabela da direita', 'Nada'], 1),
('s14', 'sql', 'HAVING é usado para filtrar:', array['Linhas antes de agrupar', 'Grupos depois do GROUP BY', 'Colunas', 'Tabelas'], 1),
('s15', 'sql', 'SELECT DISTINCT cidade mostra:', array['Cada cidade uma vez só', 'Todas, repetidas', 'A maior cidade', 'Nenhuma'], 0),
('y7', 'python', 'Qual o resultado de len("nivo")?', array['3', '4', '5', 'Erro'], 1),
('y8', 'python', 'lista = [1, 2, 3]; lista.append(4) deixa a lista:', array['[4, 1, 2, 3]', '[1, 2, 3, 4]', '[1, 2, 3]', '[5]'], 1),
('y9', 'python', 'Como se define uma função em Python?', array['function f():', 'def f():', 'fun f():', 'f = def()'], 1),
('y10', 'python', 'int("10") + 5 resulta em:', array['"105"', '15', 'Erro', '10'], 1),
('y11', 'python', 'Qual operador testa se dois valores são iguais?', array['=', '==', '===', ':='], 1),
('y12', 'python', '"Python"[0] devolve:', array['"P"', '"y"', '"n"', 'Erro'], 0),
('y13', 'python', 'Para tratar um erro sem o programa parar, usamos:', array['if/else', 'try/except', 'for/in', 'def/return'], 1),
('y14', 'python', 'elif em Python significa:', array['Fim do if', 'Senão, se', 'Laço', 'Importar'], 1),
('y15', 'python', 'Para usar um módulo como math, escrevemos:', array['include math', 'import math', 'using math', 'require math'], 1),
('g7', 'git', 'git clone serve para:', array['Copiar um repositório remoto para o seu computador', 'Apagar o repositório', 'Criar uma branch', 'Desfazer um commit'], 0),
('g8', 'git', 'git push envia:', array['Seus commits para o repositório remoto', 'Arquivos para a lixeira', 'Um e-mail', 'O README'], 0),
('g9', 'git', 'O arquivo .gitignore serve para:', array['Listar o que o Git não deve versionar', 'Guardar senhas', 'Ignorar conflitos', 'Esconder o repositório'], 0),
('g10', 'git', 'Para criar uma branch nova e ir para ela:', array['git switch -c nome', 'git init nome', 'git push nome', 'git log nome'], 0),
('g11', 'git', 'Um pull request (PR) no GitHub é:', array['Um pedido para revisar e juntar mudanças', 'Um download', 'Um backup automático', 'Um tipo de erro'], 0),
('g12', 'git', 'git log mostra:', array['O histórico de commits', 'Os arquivos ignorados', 'As senhas', 'A velocidade da rede'], 0),
('g13', 'git', 'Uma boa mensagem de commit:', array['"mudanças"', 'Diz o que mudou e por quê, de forma curta', 'É sempre vazia', 'Repete o nome do arquivo'], 1),
('g14', 'git', 'git merge outra-branch faz:', array['Junta as mudanças da outra branch na atual', 'Apaga a outra branch', 'Envia ao GitHub', 'Renomeia a branch'], 0),
('g15', 'git', 'git diff mostra:', array['As linhas que mudaram e ainda não foram commitadas', 'Os commits de ontem', 'O dono do repositório', 'O tamanho do repositório'], 0),
('p7', 'suporte', 'O que é um endereço IP?', array['O nome do usuário', 'Um número que identifica o aparelho na rede', 'A senha do Wi-Fi', 'O modelo do computador'], 1),
('p8', 'suporte', 'Um SSD comparado a um HD comum costuma ser:', array['Mais lento', 'Mais rápido', 'Igual', 'Só para jogos'], 1),
('p9', 'suporte', 'Antes de formatar o computador de um usuário, é essencial:', array['Fazer backup dos arquivos', 'Trocar o teclado', 'Desligar o monitor', 'Nada'], 0),
('p10', 'suporte', 'O DHCP serve para:', array['Dar um IP automaticamente aos aparelhos da rede', 'Bloquear sites', 'Guardar e-mails', 'Imprimir'], 0),
('p11', 'suporte', 'Ao abrir um chamado, o mais importante a registrar é:', array['O problema, quando começou e o que já foi tentado', 'Só o nome do usuário', 'A cor do computador', 'Nada'], 0),
('p12', 'suporte', 'A impressora de rede não imprime para ninguém. Um bom primeiro teste é:', array['Reinstalar o Windows de todos', 'Ver se ela está ligada, na rede e sem papel preso', 'Comprar outra', 'Trocar o mouse'], 1),
('p13', 'suporte', 'Autenticação em dois fatores (2FA) serve para:', array['Deixar o login mais seguro com uma segunda prova', 'Deixar a internet mais rápida', 'Fazer backup', 'Trocar a senha toda hora'], 0),
('p14', 'suporte', 'Qual cabo é o mais comum numa rede local com fio?', array['HDMI', 'Cabo de rede (RJ45)', 'VGA', 'P2'], 1),
('p15', 'suporte', 'O computador está lento e o Gerenciador de Tarefas mostra 100% de memória. Provável causa:', array['Programas demais abertos ou pouca RAM', 'Monitor velho', 'Teclado sujo', 'Cabo HDMI'], 0)
on conflict (id) do update set competencia = excluded.competencia, enunciado = excluded.enunciado, opcoes = excluded.opcoes, certa = excluded.certa;
