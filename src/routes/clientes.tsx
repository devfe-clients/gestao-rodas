import {createFileRoute} from '@tanstack/react-router';
import {ManagementPage} from '@/components/ricardo/Management';
import {routeHead} from '@/lib/ricardo/model';
export const Route=createFileRoute('/clientes')({head:()=>routeHead('Clientes','Gestão de clientes da Ricardo Rodas e Pneus.'),component:Page});
function Page(){return <ManagementPage collection="clientes"/>;}
