import {createFileRoute} from '@tanstack/react-router';
import {UsersPage} from '@/components/ricardo/UsersPage';
import {routeHead} from '@/lib/ricardo/model';
export const Route=createFileRoute('/usuarios')({head:()=>routeHead('Usuarios','Gestão de usuarios da Ricardo Rodas e Pneus.'),component:Page});
function Page(){return <UsersPage/>;}
