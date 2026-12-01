import {createFileRoute} from '@tanstack/react-router';
import {routeHead,business} from '@/lib/ricardo/model';
import {PageHeading} from '@/components/ricardo/Page';
export const Route=createFileRoute('/termos')({head:()=>routeHead('Termos de atendimento','Termos de atendimento da Ricardo Rodas e Pneus.'),component:Page});
function Page(){
  return (
    <>
      <PageHeading eyebrow="RICARDO RODAS E PNEUS" title="Termos de Atendimento e Garantia" subtitle="Condições gerais de prestação de serviços e venda de produtos"/>
      <section className="legal-content space-y-4">
        <p><strong>1. Da Aprovação dos Serviços:</strong> Todos os serviços de desempeno, solda, pintura, usinagem, montagem e balanceamento, bem como a venda de pneus e rodas, são iniciados mediante aprovação expressa do orçamento ou assinatura da Ordem de Serviço.</p>
        <p><strong>2. Do Prazo para Retirada (30 dias):</strong> As rodas, pneus ou veículos deixados no estabelecimento devem ser retirados pelo cliente no prazo máximo de <strong>30 (trinta) dias</strong> corridos a contar da notificação de conclusão do serviço. Decorrido este prazo sem retirada nem manifestação do cliente, o estabelecimento reserva-se o direito de cobrar taxa diária de guarda e custódia.</p>
        <p><strong>3. Da Garantia:</strong> Nos termos do Código de Defesa do Consumidor (art. 26, II), os serviços prestados possuem garantia legal de <strong>90 (noventa) dias</strong> contra vícios de execução. A garantia não cobre impactos, buracos, acidentes, uso inadequado de pressão de ar ou desgaste natural do pneu/roda.</p>
        <p><strong>4. Do Pagamento e Sinal:</strong> O sinal recebido no início dos trabalhos é abatido do valor total. O saldo restante deve ser quitado integralmente no momento da retirada dos produtos ou liberação do veículo.</p>
        <div className="pt-4 border-t text-sm text-muted-foreground">
          <p><strong>{business.nome}</strong> · CNPJ: {business.cnpj}</p>
          <p>{business.endereco} · Tel: {business.telefone} / {business.telefone2}</p>
        </div>
      </section>
    </>
  );
}
