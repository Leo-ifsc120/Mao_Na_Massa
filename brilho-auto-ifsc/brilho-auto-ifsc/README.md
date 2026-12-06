# Brilho Auto — projeto didático IFSC

Sistema de gestão de lavação, reformulado a partir de **Programação para Dispositivos Móveis**, de Bruno Panerai Velloso e Glauco Cardozo (IFSC, 2025, ISBN 978-65-83787-34-7). Os números de página abaixo são os impressos no ebook (a página física do PDF tem acréscimo de 3). O código é uma adaptação ao domínio de lavação; não é uma reprodução literal de todos os exemplos.

## Executar no VS Code

1. Extraia o ZIP e abra a pasta `brilho-auto-ifsc` no VS Code.
2. Instale o Node.js 18 ou superior, se necessário.
3. Abra o terminal integrado e execute:

```bash
npm install
npm start
```

4. Abra **http://127.0.0.1:5500/** no Chrome ou Edge.
5. Entre com uma das contas de teste abaixo. Para instalar como PWA, use o botão Instalar aplicativo (ou o menu de instalação do navegador). Aguarde a ativação do service worker antes de testar offline.

O `npm install` baixa o Axios. Bootstrap 5.3.6 está incluído localmente. Se estiver sem internet, execute `npm start` diretamente; os métodos que usariam Axios passam a usar Fetch. Nesse caso, o exemplo Axios não será executado até instalar a dependência. O servidor local não usa framework.

Alternativa: Live Server no VS Code (ou `python -m http.server 5500`). Essa alternativa permite os módulos operacionais e PWA, mas não executa a API de backup REST nem carrega o Axios do servidor. Use sempre a mesma origem (protocolo, host e porta) para preservar os dados locais. Não abra pelo protocolo `file://`.

## Contas de teste

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | admin@brilhoauto.com | Admin@123 |
| Usuário comum | usuario@brilhoauto.com | Usuario@123 |

A coleção `usuarios` está em `data/lavacao-full.json`, com id, nome, email, senha (hash PBKDF2-SHA256), salt, iterações e perfil. O login é local e a sessão fica em memória. Usuários comuns podem concluir ordens, mas apenas administradores podem alterar uma ordem fechada. Canceladas continuam bloqueadas. Pontos já concedidos não são duplicados.

## Estrutura

- `index.html`: documento HTML5 único, formulário de login, navegação, seções `.collapse` e scripts.
- `css/style.css`: identidade visual, Flexbox, estilos Mobile First e media queries `min-width`.
- `vendor/`: Bootstrap 5.3.6 (CSS e bundle JS, que inclui Popper), licença MIT.
- `js/script.js`: estado e regras de negócio, cadastros, ordens, tamanho, agenda, fidelidade.
- `js/views.js`: renderização das telas e formulários pelo DOM, componentes Bootstrap.
- `js/spa.js`: rotas hash e visibilidade das seções com `.collapse`/`.show`.
- `js/api.js`: Fetch com Promises, async/await, tratamento de HTTP, Axios GET/POST.
- `js/storage.js`: importação relacional do JSON e persistência LocalStorage.
- `js/auth.js`: login, logout, autenticação demonstrativa e perfil.
- `js/backup.js`: tela didática que consome a API REST para gerenciar cópias.
- `js/pwa.js`: registro do service worker e fluxo de instalação.
- `manifest.json`, `sw.js`, `icons/`: manifesto, cache e ícones da PWA.
- `server.cjs`: servidor local HTTP e API REST de backups, implementação complementar ao capítulo 8.
- `data/lavacao-full.json`: dados fornecidos, usuários e agendamentos demonstrativos.
- `tests/`: testes de regras e API.

## Relação com os nove capítulos

| Capítulo e páginas impressas | Aplicação concreta |
|---|---|
| 1 — HTML/CSS, pp. 4–30 | Semântica HTML5, formulários e labels, tabelas, seletores, box model e CSS externo. |
| 2 — JavaScript DOM, pp. 31–45 | getElementById, querySelector(All), classList, createElement, innerHTML, textContent, addEventListener, eventos submit/change/click. |
| 3 — Mobile First, pp. 46–48 | Estilos efetivos para celular primeiro; expansão progressiva a partir dos breakpoints. |
| 4 — Responsividade, pp. 49–55 | Viewport, dimensões flexíveis, media queries e tabelas com rolagem horizontal. |
| 5 — Flexbox, pp. 56–75 | display:flex, flex-direction, flex-wrap, justify-content, align-items, gap; cabeçalho, menu e ações. |
| 6 — Bootstrap, pp. 76–97 | Bootstrap 5.3.6 local (o material exemplifica 5.3.3), container-fluid, row, col, row-cols, navbar, accordion, collapse, cards, botões, tabelas responsivas, alertas e formulários. |
| 7 — SPA, pp. 98–107 | Abordagem por ocultação de seções `.collapse` e criação dinâmica de conteúdo. Rotas hash, atualização do DOM, estado em memória e requisições assíncronas. |
| 8 — REST Fetch/Axios, pp. 108–121 | Fetch lê JSON, funções com .then e async/await, GET/POST via Axios quando instalado e PUT/DELETE via Fetch. API REST real de backups com respostas JSON e códigos HTTP. |
| 9 — PWA, pp. 122–129 | manifest.json, ícones 192/512, start_url, standalone, service worker com install/activate/fetch, cache local e solicitação de instalação. |

Os exemplos do ebook (como JSONPlaceholder) foram substituídos por operações do Brilho Auto. React, Angular e Vue são mencionados conceitualmente pelo ebook, mas não foram usados porque a implementação didática de SPA utiliza JavaScript e Bootstrap. Recursos opcionais de PWA como câmera, GPS, notificações push e microfone não são necessários às funcionalidades solicitadas e não foram implementados. O servidor Node.js, LocalStorage e hash PBKDF2 são complementos para manter as funcionalidades existentes; não são apresentados como modelos exigidos no ebook.

## Dados e funcionamento

A primeira sessão carrega o JSON original por Fetch e normaliza as referências de cliente, marca, modelo, cor, tamanho, pontuação e itens de OS. São usadas as 14 ordens históricas, com datas e valores originais; inconsistências de categoria nos registros históricos são preservadas, e apenas novas ordens/agendamentos passam pela regra de compatibilidade. Serviços Padrão são válidos para os três tamanhos de carro, mas não para motocicletas. Os registros históricos podem ter vários serviços; o formulário de nova ordem mantém a seleção de um serviço da versão anterior. O dashboard calcula indicadores a partir da base; as barras representam ordens fechadas cuja data de agenda está nos últimos sete dias, não datas de conclusão efetiva (o JSON não fornece essas datas).

As alterações diárias são gravadas no LocalStorage, não no arquivo JSON inicial. A chave anterior de armazenamento foi mantida: se você executar na mesma origem e os dados antigos forem válidos, eles serão reaproveitados. O sistema é um protótipo local, sem sincronização entre computadores.

## API REST

A tela **Backup REST** é a aplicação prática dos métodos HTTP do capítulo 8. Ela não é necessária aos cadastros diários. Com o servidor local ativo, execute POST para criar uma cópia, GET para consultar, PUT para atualizar e DELETE para excluir apenas a cópia. A restauração exige confirmação e perfil de administrador na interface.

Endpoint: `/api/backups/{id}` (id aleatório por navegador). O servidor grava em `.backups/` e devolve JSON. POST retorna 201; GET e PUT retornam 200; DELETE retorna 204; erros usam 400, 404, 409, entre outros. GET e POST usam Axios quando disponível; PUT/DELETE usam Fetch. Sem o servidor não há backup REST, mas a PWA mantém os cadastros offline após o cache inicial.

## Limitações e segurança

O login e as regras de perfil são demonstrativos, validados no frontend. O JSON de usuários e hashes é público para o navegador; alguém que controle o computador pode alterar os arquivos ou o LocalStorage e burlar as permissões. A API de backup não implementa autenticação de servidor; destina-se apenas ao computador local, com endereço de escuta 127.0.0.1. Não use este protótipo em produção nem exponha o servidor à internet. Para isso, implemente autenticação/autorização no backend, armazenamento protegido e HTTPS. Não há cadastro de usuários pela interface, nem sincronização automática. Ao limpar os dados do site, pode perder o armazenamento local e o identificador de backup.

O cache da PWA inclui HTML, CSS, JavaScript, Bootstrap, JSON e ícones. Axios é opcional. A API REST não é armazenada em cache. Para publicar em outro ambiente, use HTTPS; localhost é um contexto seguro para testes. Se atualizar a aplicação, altere a versão do cache em `sw.js` e feche as janelas antigas.

## Testes

Execute `npm test` (não requer instalar dependências). Testes simulados de login, permissão comum/admin, cancelamento, fechamento, pontos, filtros e cache passaram. Os testes HTTP reais do servidor Node.js verificaram GET, POST, PUT, DELETE, códigos de erro e isolamento de arquivos privados. A sintaxe de todos os arquivos JS foi validada. A navegação Chromium por HTTP local foi bloqueada por política do ambiente; portanto instalação PWA, layout visual, modo offline real e fluxo Axios (dependência indisponível no ambiente) precisam ser conferidos no navegador do estudante.

Teste manual sugerido: entre como usuário comum, abra as ordens e veja a Choice Box desabilitada para uma ordem fechada. Saia, entre como administrador, reabra a mesma ordem, feche-a novamente e verifique os pontos. Crie uma OS para um Onix e confira que não aparecem serviços de tamanho médio/grande. Na tela de backup, execute POST, GET, PUT e DELETE. Instale a PWA e, depois de carregar o cache, desative a conexão e verifique login e cadastro local.

## CPF e CNPJ dos clientes

- A tabela Clientes exibe uma coluna CPF/CNPJ e permite pesquisar pelo documento com ou sem pontuação.
- O cadastro e a edição exibem CPF para pessoa física (11 dígitos) ou CNPJ para pessoa jurídica (14 dígitos), com formatação ao sair do campo e ao salvar.
- A gravação usa a propriedade `cpf` ou `cnpj`, conforme o tipo, e remove a outra ao alterar o tipo. Os documentos originais do JSON são preservados; registros antigos sem documento exibem “Não informado” até serem editados.
- A validação verifica formato numérico e comprimento, não verifica dígitos verificadores nem consulta a Receita Federal. O documento permanece nos dados locais e nas cópias de backup. Use somente dados fictícios no protótipo.
- A versão do cache PWA foi atualizada. Feche todas as abas/janelas antigas e abra novamente para ativar a atualização após o novo service worker ser instalado.
