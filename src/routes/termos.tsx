import {createFileRoute} from '@tanstack/react-router';
import {routeHead,business} from '@/lib/ricardo/model';
import {PageHeading} from '@/components/ricardo/Page';
export const Route=createFileRoute('/termos')({head:()=>routeHead('Termos de atendimento','Termos de atendimento da Ricardo Rodas e Pneus.'),component:Page});
function Page(){return <><PageHeading eyebrow="RICARDO RODAS E PNEUS" title="Termos de atendimento" subtitle="Informações do atendimento"/><section className="legal-content"><p>Valores e serviços devem ser conferidos e aprovados no atendimento. Confira os itens entregues e retire seus produtos em até 30 dias. Condições de garantia específicas serão informadas na ordem de serviço.</p><p>{business.nome} · {business.cnpj}</p><p>{business.telefone} · {business.endereco}</p></section></>;}
