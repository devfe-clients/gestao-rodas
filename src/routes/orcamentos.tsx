import {createFileRoute} from '@tanstack/react-router';
import {OrdersPage} from '@/components/ricardo/Management';
import {routeHead} from '@/lib/ricardo/model';
export const Route=createFileRoute('/orcamentos')({head:()=>routeHead('Orçamentos','Orçamentos de pneus, rodas e serviços.'),component:Page});
function Page(){return <OrdersPage quotes/>;}
