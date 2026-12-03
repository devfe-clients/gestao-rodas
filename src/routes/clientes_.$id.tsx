import { createFileRoute } from '@tanstack/react-router';
import { ClientFile } from '@/components/ricardo/ClientFile';
import { routeHead } from '@/lib/ricardo/model';

export const Route = createFileRoute('/clientes_/$id')({
  head: () => routeHead('Ficha do cliente', 'Dados, veículos e histórico de atendimentos do cliente.'),
  component: Page,
});

function Page() {
  const { id } = Route.useParams();
  return <ClientFile id={id} />;
}
