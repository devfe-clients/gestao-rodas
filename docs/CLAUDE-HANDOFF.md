# Ricardo Rodas e Pneus — continuação com Claude

## Estado real
Aplicação independente adaptada a pneus e rodas, não uma cópia dos registros do Ideal Jairo. Telas abertas no preview; dados fictícios persistem somente no navegador. Nenhum .env, chave, logo ou cliente real do Jairo foi copiado. A foto HEIC e o contrato não estão mais acessíveis no mount atual: conferir novamente os anexos para aprovação visual e contratual. Textos jurídicos são rascunhos para revisão, não parecer jurídico.

Não ativar Lovable Cloud ou Supabase. Firebase próprio, hospedagem Vercel. Não gerar imagens. Contas iniciais serão cadastradas pelo responsável.

## Arquivos para enviar
Preferência: repositório inteiro, excluindo `.git`, `.env*` (exceto `.env.example` vazio), `node_modules`, `.oj-cache`, `.output`, `.vercel` e demais builds.
Se dividir: envie `src/`, `docs/`, `package.json`, `bun.lock`, `vite.config.ts`, `vercel.json`, `firebase.json`, `firestore.rules`, `firestore.indexes.json`, `.env.example`, `tsconfig.json`, `vitest.config.ts`, `AGENTS.md`, `roadmap.md`, e `.lovable/migrate-external-project/ledger.json`. Envie também contrato e foto modelo da OS diretamente ao Claude, sem credenciais.

## Backend implementado
- `/api/public/data` não significa dados públicos: GET/POST verificam JWT Firebase RS256, emissor, audiência, expiração e email_verified; consultam `usuarios/{uid}` no servidor em cada requisição e recusam cadastro ausente/inativo.
- Permissões derivam do documento protegido, nunca de role/token fornecido como JSON pelo frontend. Firestore direto é deny-all. Conta de serviço usa OAuth para Firestore REST.
- Schemas Zod, numeração OS em transação, relações cliente/veículo, preços de estoque consultados no servidor, totais em centavos, sinal/desconto limitados.
- Finalização: baixa agregada de estoque (inclusive produto repetido), conta a receber e auditoria em uma transação, idempotente. Recebimento de compra: estoque + conta a pagar + auditoria. Conversão orçamento/OS idempotente.
- Ajuste de quantidade apenas administrador, eventos de movimentação, proteção contra edição de OS finalizada e compra recebida.
- Dados demo jamais enviados ao Firebase automaticamente. Servidor sem credenciais falha fechado.

## Antes de produção (não verificado)
1. Criar Firebase **novo**. Ativar Auth email/senha e Firestore. Definir credenciais públicas e de serviço na Vercel; publicar regras deny-all. A conta de serviço precisa somente das permissões de Firestore necessárias. Não guardar chave no Git.
2. Criar dono/filha no Firebase Authentication e documentos `usuarios/{uid}` correspondentes: `{ nome, email, perfil: 'admin' | 'administrativo' | 'tecnico' | 'mecanico', ativo: true }`. Verificar email pelo fluxo Firebase. Implementar cadastro de nova identidade administrativo no servidor (formulário de usuários atual cria demo ou edita cadastro existente; não cria Firebase Auth).
3. Implementar reset de senha, troca de senha, revalidação/revogação de sessões e proteção completa de administração. JWT valida assinatura/expiração; ainda falta consultar usuário Auth para disabled/revocation e revalidar membership dentro de cada transação.
4. Testar Firestore real: criar/ler/editar cliente e veículo, salvar OS, finalizar duas vezes, estoque insuficiente, compras, colisão de numeração e concorrência, contas/auditoria, usuário desativado e perfis cruzados. Add Emulator Suite tests and transaction retries for ABORTED conflicts.
5. Implementar RBAC de campo: ocultação de custo/margem em respostas, impedir técnico/mecânico de alterar campos financeiros; fluxos de aprovação, status/entrega e contabilização de sinal como recebimento separado. Impedir arquivamento de clientes/veículos referenciados. Fiscal/garantias devem ser revisados.
6. Completar agenda pública `/agendar`: não pode listar agenda privada; disponibilidade pública mínima, criação transacional sem sessão interna, App Check, limitação persistente por IP/horário e antispam. A tela atual é demonstração de agenda interna. Não habilitar uma escrita pública irrestrita.
7. R2 preservado como provider planejado, sem credenciais antigas. Falta upload privado autenticado, limites MIME/tamanho, URLs assinadas curtas para leitura, metadados vinculados à OS e exclusão auditada. Fotos não estão implementadas.
8. Documento HTML e impressão/Salvar como PDF funcionam via navegador. Export PDF dedicado `/api/gerar-pdf` não migrado: implementar com dados persistidos e autorização, nunca HTML arbitrário do navegador. Verificar limites do Chromium na Vercel. Comparar a OS com a foto original.
9. Backup/restore, exportação LGPD e anonimização segura precisam de endpoints administrativos; CSV local atual não é backup completo. Consulta automática de placa não tinha provider implementado na origem: escolher só se necessário.
10. Revisar todos os itens do contrato, reaplicar catálogo/configuração/dados reais da Ricardo (não importar Jairo). Concluir UX avançada de cliente/histórico, orçamento com edição, configuração de horários/exceções, agendamento convertido em OS, checklist de entrada/saída e fotos.
11. Vercel: importar repo, framework Other, install `bun install --frozen-lockfile`, build `bun run build`, output `.vercel/output`. Nitro `vercel` configurado; sandbox Lovable sobrescreve apenas seu próprio preview. Adicionar domínio Vercel em Auth authorized domains. Deployment real NÃO foi executado/verificado.
12. Desligar/limpar demonstração antes do lançamento; ativar proteção visual quando o dono aprovar. Rotas abertas hoje por pedido explícito, nunca desligar validação server-side.

## Verificação deste turno
Consultar resultado dos testes e `docs/VERIFICATION.md`. Integrações autenticadas e hospedagem real continuam bloqueadas por credenciais novas. Não chamar migração completa enquanto ledger e roadmap tiverem pendências.
