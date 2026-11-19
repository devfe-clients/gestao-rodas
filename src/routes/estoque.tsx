import {createFileRoute} from '@tanstack/react-router';
import {StockPage} from '@/components/ricardo/Page';
import {routeHead} from '@/lib/ricardo/model';
export const Route=createFileRoute('/estoque')({head:()=>routeHead('Estoque','Controle de pneus, rodas e acessórios.'),component:Page});
function Page(){return <StockPage/>;}
