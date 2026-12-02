import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { checkDocumentAccess, validateDocumentRecords, validateOrderId, type OrderDocumentData } from '@/lib/ricardo/order-document';
import { generateOrderPdf } from '@/lib/ricardo/pdf.server';
import { handleOrderPdf } from '@/lib/ricardo/pdf-handler.server';

const { readOrderDocument } = vi.hoisted(() => ({ readOrderDocument: vi.fn() }));
vi.mock('@/lib/ricardo/firebase.server', () => ({ readOrderDocument }));
const fixture: OrderDocumentData = {
  order: { id: 'o1', numero: '0001', emissao: '2026-12-02', clienteId: 'c1', veiculoId: 'v1', previsao: '2026-12-09', itens: [{ descricao: 'Pneu e balanceamento', quantidade: 2, valor: 329.9 }], sinal: 200, desconto: 0, checklist: { Pneus: true }, total: 1 },
  customer: { id: 'c1', nome: 'Cliente de teste', telefone: '(13) 99999-9999' },
  vehicle: { id: 'v1', clienteId: 'c1', modelo: 'Veículo de teste', placa: 'ABC1D23' },
};
beforeEach(() => { readOrderDocument.mockReset(); readOrderDocument.mockResolvedValue(fixture); });
describe('Authenticated OS PDF', () => {
  it('denies anonymous download before reading any private record', async () => {
    const response = await handleOrderPdf(new Request('https://example.test/api/os-pdf?id=o1'));
    expect(response.status).toBe(401);
    expect(readOrderDocument).not.toHaveBeenCalled();
  });
  it('rejects invalid credentials without leaking authentication details', async () => {
    readOrderDocument.mockRejectedValue(new Error('private token details'));
    const response = await handleOrderPdf(new Request('https://example.test/api/os-pdf?id=o1', { headers: { Authorization: 'Bearer invalid' } }));
    expect(response.status).toBe(403);
    expect(await response.text()).not.toContain('private token details');
  });
  it('rejects inactive server-owned membership', () => {
    expect(() => checkDocumentAccess({ id: 'u1', ativo: false, perfil: 'admin' })).toThrow('Sem permissão');
  });
  it('allows administrative document reads without exposing stock costs', () => {
    expect(() => checkDocumentAccess({ id: 'u1', ativo: true, perfil: 'administrativo' })).not.toThrow();
  });
  it('rejects unknown membership roles', () => {
    expect(() => checkDocumentAccess({ id: 'u1', ativo: true, perfil: 'inventado' })).toThrow();
  });
  it('rejects path traversal identifiers', () => expect(() => validateOrderId('../usuarios/u1')).toThrow());
  it('rejects a customer/vehicle mismatch', () => {
    expect(() => validateDocumentRecords({ ...fixture, vehicle: { id: 'v1', clienteId: 'outro' } })).toThrow('cliente e do veículo');
  });
  it('returns a real downloadable PDF from authenticated persisted records', async () => {
    const response = await handleOrderPdf(new Request('https://example.test/api/os-pdf?id=o1&total=1', { headers: { Authorization: 'Bearer test-token' } }));
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('application/pdf');
    expect(response.headers.get('Content-Disposition')).toBe('attachment; filename="OS-0001.pdf"');
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    const bytes = new Uint8Array(await response.arrayBuffer());
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-');
    const document = await PDFDocument.load(bytes);
    expect(document.getPageCount()).toBeGreaterThan(0);
    expect(readOrderDocument).toHaveBeenCalledWith(expect.any(Request), 'o1');
  });
  it('paginates the supported maximum of 100 items and long notes', async () => {
    const bytes = await generateOrderPdf({ ...fixture, order: { ...fixture.order, itens: Array.from({ length: 100 }, () => ({ descricao: 'Serviço de teste detalhado '.repeat(6), quantidade: 1, valor: 10 })), observacoes: 'Conferência '.repeat(160) } });
    expect((await PDFDocument.load(bytes)).getPageCount()).toBeGreaterThan(1);
  });
});