import {createFileRoute} from '@tanstack/react-router';
import {ReportsPage} from '@/components/ricardo/Management';
import {routeHead} from '@/lib/ricardo/model';
export const Route=createFileRoute('/relatorios')({head:()=>routeHead('Relatórios','Resultados de estoque e financeiro.'),component:Page});
function Page(){return <ReportsPage/>;}
