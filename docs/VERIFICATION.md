# Verificação
- 12 testes passaram: regras financeiras, retirada em 30 dias, usuários adicionais, permissões inválidas/inativas, estoque e rota inicial.
- Navegador: produto criado, quantidade editada, valor lido após recarregar e produto excluído.
- Finalização de OS no preview atualizou pneus de 24 para 22 unidades.
- Documento renderizado e PDF gerado pelo modo impressão do navegador.
- Todas as telas principais renderizaram sem exceção de página.
- Navegação e menu em 390 × 844 sem rolagem horizontal da página.
- GET anônimo da API retornou 403. Firestore direto permanece deny-all.
- Compilação automática mais recente: build OK.

Verificações usam dados fictícios locais. Firebase autenticado, transações reais, R2, configuração Auth e publicação Vercel não foram verificados sem credenciais novas. Não considerar aprovado para produção.