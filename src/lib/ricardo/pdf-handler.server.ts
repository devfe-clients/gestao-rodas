import { PdfRequestError, validateOrderId } from './order-document';

export async function handleOrderPdf(request: Request): Promise<Response> {
  const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
  try {
    if (!/^Bearer \S+$/.test(request.headers.get('Authorization') ?? '')) {
      throw new PdfRequestError('Entre na sua conta para baixar a OS.', 401);
    }
    const id = validateOrderId(new URL(request.url).searchParams.get('id'));
    const { readOrderDocument } = await import('./firebase.server');
    let data;
    try { data = await readOrderDocument(request, id); }
    catch (error) {
      if (error instanceof PdfRequestError) throw error;
      // Never expose token validation details, service credentials or Firestore responses.
      throw new PdfRequestError('Não foi possível acessar a OS. Confira seu acesso e a configuração do Firebase.', 403);
    }
    const { generateOrderPdf } = await import('./pdf.server');
    const bytes = await generateOrderPdf(data);
    const number = String(data.order['numero'] ?? id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 100) || id;
    return new Response(new Uint8Array(bytes).buffer, {
      headers: { ...headers, 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="OS-${number}.pdf"` },
    });
  } catch (error) {
    const known = error instanceof PdfRequestError;
    return Response.json({ error: known ? error.message : 'Não foi possível gerar o PDF. Tente novamente.' }, { status: known ? error.status : 500, headers });
  }
}