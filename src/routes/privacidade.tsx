import {createFileRoute} from '@tanstack/react-router';
import {routeHead,business} from '@/lib/ricardo/model';
import {PageHeading} from '@/components/ricardo/Page';
export const Route=createFileRoute('/privacidade')({head:()=>routeHead('Privacidade','Privacidade da Ricardo Rodas e Pneus.'),component:Page});
function Page(){return <><PageHeading eyebrow="RICARDO RODAS E PNEUS" title="Privacidade" subtitle="Informações do atendimento"/><section className="legal-content"><p>Os dados dos clientes e veículos são utilizados para atendimento, execução dos serviços e obrigações legais. O acesso aos dados reais depende de conta autorizada. Para solicitações relacionadas aos seus dados, entre em contato com a loja.</p><p>{business.nome} · {business.cnpj}</p><p>{business.telefone} · {business.endereco}</p></section></>;}
