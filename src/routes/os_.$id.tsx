import {createFileRoute} from '@tanstack/react-router';
import {OrderDetail} from '@/components/ricardo/OrderDetail';
import {routeHead} from '@/lib/ricardo/model';
export const Route=createFileRoute('/os_/$id')({head:()=>routeHead('Documento e OS','Documento, checklist e serviços da ordem de serviço.'),component:Page});
function Page(){const {id}=Route.useParams();return <OrderDetail key={id} id={id}/>;}
