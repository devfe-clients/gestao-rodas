import { authorize, schemas, type RecordData } from './model';

export type OrderDocumentData = {
  order: RecordData;
  customer?: RecordData | undefined;
  vehicle?: RecordData | undefined;
  config?: RecordData | undefined;
};

export class PdfRequestError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export function validateOrderId(value: string | null) {
  if (!value || !/^[a-zA-Z0-9_-]{1,100}$/.test(value)) {
    throw new PdfRequestError('Identificação da OS inválida.', 400);
  }
  return value;
}

export function checkDocumentAccess(member: RecordData) {
  try {
    for (const collection of ['ordens', 'clientes', 'veiculos', 'configuracoes'] as const) {
      authorize(member, collection, 'read');
    }
  } catch { throw new PdfRequestError('Sem permissão para baixar esta OS.', 403); }
}

export function validateDocumentRecords(data: OrderDocumentData) {
  if (data.order['arquivado'] === true) throw new PdfRequestError('OS não encontrada.', 404);
  const order = schemas.ordens.parse(data.order);
  if (!data.customer || !data.vehicle || data.customer['arquivado'] === true || data.vehicle['arquivado'] === true || data.vehicle['clienteId'] !== order.clienteId || data.customer.id !== order.clienteId || data.vehicle.id !== order.veiculoId) {
    throw new PdfRequestError('Os dados do cliente e do veículo precisam ser conferidos antes de gerar o PDF.', 409);
  }
  return data;
}