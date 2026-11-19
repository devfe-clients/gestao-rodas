import { createFileRoute } from '@tanstack/react-router';
import { Dashboard } from '@/components/ricardo/Management';
import { routeHead } from '@/lib/ricardo/model';
export const Route=createFileRoute('/')({head:()=>routeHead('Visão geral','Gestão da Ricardo Rodas e Pneus: estoque, ordens de serviço e financeiro.'),component:Dashboard});
