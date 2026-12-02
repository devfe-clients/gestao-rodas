# PDF da ordem de serviço

O botão **Gerar PDF** salva eventuais alterações e solicita o documento ao servidor. Quando pronto, **Baixar PDF** baixa o arquivo; em celulares compatíveis, abre o compartilhamento com a opção de salvar. A impressão HTML/CSS existente continua disponível.

## Implementação e segurança

- `GET /api/os-pdf?id=<id>` exige o token Firebase no cabeçalho Authorization; não aceita HTML, dados do cliente, preços nem totais enviados pelo navegador.
- Reutiliza a verificação Firebase de assinatura, emissor, audiência, validade, e-mail verificado e vínculo ativo. Revalida as permissões de leitura e carrega OS, cliente, veículo e configuração do Firestore.
- Recalcula os totais da OS salva e devolve `application/pdf`, `Content-Disposition: attachment` e `Cache-Control: private, no-store`.
- Geração com `pdf-lib`, sem Chromium/Puppeteer, serviços externos ou novas credenciais. Funciona com o mesmo código no preview e na Vercel.
- O PDF tem layout A4 próprio, logo, dados, tabela, checklist, observações, valores, aviso, assinaturas e comprovante. Não é uma captura pixel a pixel do HTML; para a aparência exata da página, mantenha **Imprimir**.
- A logo do PDF está embutida em `src/lib/ricardo/pdf-logo.ts`, derivada de `public/logo.png`. Ao substituir a logo pública, atualize também essa imagem base64 PNG para manter ambas iguais.
- Nenhum PDF é gravado em armazenamento público.

## Validação

Execute `bun run test -- src/test/order-pdf.test.ts src/test/ricardo-rules.test.ts`.

Na Vercel configurada, entre com uma conta ativa, abra uma OS, altere o sinal e gere o PDF; baixe e confira logo, datas, itens e valores. Repita como Administrativo. Teste conta desativada e acesso sem Authorization: ambos devem ser recusados. Teste também uma OS longa e o download no Safari/iPhone.

O fluxo com Firebase real depende das credenciais e contas do ambiente de produção; testes com dados simulados não substituem essa validação.