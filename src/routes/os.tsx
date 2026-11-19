import {createFileRoute} from '@tanstack/react-router';
import {OrdersPage} from '@/components/ricardo/Management';
import {routeHead} from '@/lib/ricardo/model';
export const Route=createFileRoute('/os')({head:()=>routeHead('Ordens de serviço','Atendimentos e ordens de serviço da Ricardo Rodas e Pneus.'),component:Page});
function Page(){return <OrdersPage/>;}
