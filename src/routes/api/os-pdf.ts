import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/os-pdf')({
  server: { handlers: { GET: async ({ request }) => {
    const { handleOrderPdf } = await import('@/lib/ricardo/pdf-handler.server');
    return handleOrderPdf(request);
  } } },
});