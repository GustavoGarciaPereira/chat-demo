# chat-demo

[English](README.md) | [简体中文](README.zh-CN.md) | Português (Brasil)

Um demo de chat estático com a API DeepSeek. Nenhum backend de aplicação é necessário: o navegador se conecta diretamente ao serviço de API configurado.

![Interface do demo com uma conversa e as ações da mensagem](docs/chat-demo-pt.png)

Você pode [experimentar o app online](https://deepseek-ai.github.io/chat-demo/) ou baixar o arquivo em [Releases](https://github.com/deepseek-ai/deepseek-chat-demo/releases), extrair e clicar duas vezes em `index.html` para usar localmente sem instalação ou build. Insira sua chave de API nas Configurações antes da primeira conversa.

## Começando

Instale Node.js 22.12+ e pnpm, depois execute:

```sh
git clone https://github.com/deepseek-ai/chat-demo.git
cd chat-demo
pnpm install
pnpm dev
```

Abra http://localhost:8090.

Para gerar o site estático:

```sh
pnpm build
```

O resultado vai para `dist/`. Publique em um servidor estático ou abra `dist/index.html` diretamente. Abrir o arquivo direto exige suporte do navegador a armazenamento em páginas `file://` e um serviço de API que permita requisições cross-origin dessas páginas.

Builds de produção também geram `sw.js` com uma lista de pré-cache e o registram em páginas http(s). Um novo build atualiza o service worker e limpa o cache anterior; abrir via `file://` não registra o service worker.

## Recursos

- Várias conversas com títulos automáticos, renomeação e exclusão; edite perguntas, gere respostas novamente e alterne entre versões da mensagem.
- Respostas em streaming, raciocínio profundo, busca inteligente, leitura de links e citações; interrompa a geração ou continue respostas elegíveis.
- Envie, cole ou arraste anexos; use entrada de voz e leia respostas em voz alta. Um espectro de áudio ao vivo aparece na primeira linha do campo de entrada ao gravar no celular.
- Markdown, destaque de sintaxe, fórmulas KaTeX e diagramas Mermaid.
- Chinês simplificado, inglês e português brasileiro, temas claro e escuro, layout mobile, configuração de região e importação/exportação do histórico.
- PWA instalável com shell offline; o service worker é atualizado quando um novo build é publicado.

## Dados e armazenamento

Sua chave de API e suas configurações ficam no localStorage do navegador. Conversas e anexos originais ficam no IndexedDB. Os dados locais são isolados por perfil do navegador e origem do site. Enviar mensagens, anexar arquivos e usar os recursos de voz envia o conteúdo correspondente ao serviço de API configurado.

A importação e a exportação do histórico nas Configurações usam arquivos ZIP. Após a confirmação e a validação, a importação substitui todas as conversas e anexos locais. A exportação inclui conversas e imagens originais disponíveis localmente, mas não inclui chaves de API, configurações nem anexos originais que não sejam imagens. O formato do arquivo e os detalhes de preservação estão na [documentação de importação/exportação (em chinês)](src/services/chat/history/README.md).

Configurações → Dados → Excluir todas as conversas apaga, após confirmação, todas as conversas locais, anexos originais e rascunhos não enviados. Isso interrompe respostas em andamento e volta para uma conversa nova. Sua chave de API e suas configurações são preservadas; arquivos já enviados ao serviço de API não são apagados. Para remover a chave deste navegador, use Configurações → Dados → Remover chave de API.

## Segurança

Este demo é pensado para uso local e avaliação. A chave de API fica no localStorage sem criptografia e pode ser lida por qualquer script executado na mesma origem. Não há backend para esconder a chave. Para produção ou uso compartilhado, coloque um proxy no servidor entre o navegador e a API, mantenha a chave no servidor e restrinja o proxy com autenticação e CORS.

## Desenvolvimento

| Comando         | Descrição                            |
| --------------- | ------------------------------------ |
| `pnpm dev`      | Inicia o servidor de desenvolvimento |
| `pnpm build`    | Gera o build em `dist/`              |
| `pnpm type`     | Verifica os tipos TypeScript         |
| `pnpm lint`     | Executa o oxlint                     |
| `pnpm test`     | Testes unitários com Vitest          |
| `pnpm test:e2e` | Testes E2E com Playwright            |
| `pnpm format`   | Formata com oxfmt                    |

Os testes E2E usam Playwright com o Google Chrome instalado.

Após alterar os dados de províncias ou cidades, execute `pnpm generate:locations` para atualizar os nomes em inglês e português.

[rspack.config.ts](rspack.config.ts) usa `https://api.deepseek.com` por padrão. Use `createConfig({ apiOrigin, devServer })` para personalizar a origem da API e o proxy do servidor de desenvolvimento.

O chat usa `deepseek-flash` por padrão, por meio das APIs Messages / Files compatíveis com Anthropic. Os recursos de voz usam endpoints ASR / TTS. As requisições incluem extensões para busca, leitura de links, títulos e `latest_reminder`, então o serviço configurado precisa oferecer suporte às capacidades correspondentes. Os formatos de anexo aceitos são determinados pela validação do servidor.

```text
src/
  app/                 Layout, temas e estilos globais
  components/          Chat, configurações, Markdown e outros componentes de interface
  i18n/                Textos em inglês, chinês e português
  services/
    api/               Requisições de API, SSE e tipos do protocolo
    chat/              Conversas, versões de mensagem, armazenamento e importação/exportação
    markdown/          Parsing de Markdown, destaque de sintaxe e diagramas
    speech/            Gravação de áudio e leitura em voz alta
  utils/               Utilitários compartilhados
```

## Licença

[MIT](LICENSE). O build copia a licença para `dist/LICENSE`; inclua-a ao distribuir o app. As dependências de terceiros seguem suas próprias licenças.
