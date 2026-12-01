import {createFileRoute} from '@tanstack/react-router';
import {routeHead,business} from '@/lib/ricardo/model';
import {PageHeading} from '@/components/ricardo/Page';
export const Route=createFileRoute('/privacidade')({head:()=>routeHead('Privacidade','Privacidade da Ricardo Rodas e Pneus.'),component:Page});
function Page(){
  return (
    <>
      <PageHeading eyebrow="RICARDO RODAS E PNEUS" title="Política de Privacidade e LGPD" subtitle="Transparência e segurança no tratamento de seus dados pessoais"/>
      <section className="legal-content space-y-4">
        <p><strong>1. Finalidade do Tratamento:</strong> Coletamos dados como nome completo, telefone, CPF/CNPJ, placa e modelo de veículo exclusivamente para a identificação do cliente, emissão de ordens de serviço, emissão de documentos fiscais, faturamento e comunicação sobre o andamento e conclusão dos serviços.</p>
        <p><strong>2. Segurança da Informação:</strong> Seus dados são armazenados de forma criptografada em banco de dados seguro na nuvem, com acesso restrito e autenticado por perfis autorizados (Administração e Técnicos da loja), sem compartilhamento ou venda para terceiros para fins publicitários.</p>
        <p><strong>3. Direitos do Titular (LGPD):</strong> O titular dos dados pode a qualquer momento solicitar a confirmação da existência de tratamento, a exportação de uma cópia dos seus dados ou a anonimização de suas informações cadastrais através do nosso canal de atendimento.</p>
        <p><strong>4. Preservação Legal:</strong> Registros financeiros e dados contidos em notas fiscais e ordens de serviço finalizadas são arquivados pelo prazo legal exigido pela legislação tributária e pelo Código Civil.</p>
        <div className="pt-4 border-t text-sm text-muted-foreground">
          <p><strong>{business.nome}</strong> · CNPJ: {business.cnpj}</p>
          <p>Canal do Titular: {business.telefone} · {business.endereco}</p>
        </div>
      </section>
    </>
  );
}
