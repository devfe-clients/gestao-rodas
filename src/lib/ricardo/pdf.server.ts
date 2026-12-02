import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { business, dataBR, moneyBR, schemas, totals } from './model';
import { type OrderDocumentData } from './order-document';
import { pdfLogo } from './pdf-logo';

// This layout is independent of HTML, scripts, remote fonts and browser state.
export async function generateOrderPdf(data: OrderDocumentData) {
  const order = schemas.ordens.parse(data.order);
  const total = totals(order.itens, order.desconto, order.sinal);
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await pdf.embedPng(pdfLogo);
  const ink = rgb(0.08, 0.08, 0.08);
  const left = 36, right = 559, width = right - left;
  let page = pdf.addPage([595.28, 841.89]);
  let y = 800;
  const number = String(data.order['numero'] ?? data.order.id);
  const clean = (value: unknown) => Array.from(String(value ?? '').replace(/\s+/g, ' ')).map(char => {
    try { regular.encodeText(char); return char; } catch { return '?'; }
  }).join('');
  const text = (value: unknown, x: number, at: number, size = 10, heavy = false) => {
    page.drawText(clean(value), { x, y: at, size, font: heavy ? bold : regular, color: ink });
  };
  const line = (at: number) => page.drawLine({ start: { x: left, y: at }, end: { x: right, y: at }, thickness: 0.6, color: ink });
  const space = (height: number) => {
    if (y - height < 40) {
      page = pdf.addPage([595.28, 841.89]); y = 800;
      text(`RICARDO RODAS E PNEUS · OS Nº ${number} · Continuação`, left, y, 11, true);
      y -= 24; line(y); y -= 18;
    }
  };
  const wrap = (value: unknown, max: number, size = 10) => {
    const rows: string[] = []; let row = '';
    // Character wrapping also handles uninterrupted long identifiers and notes.
    for (const char of clean(value)) {
      if (regular.widthOfTextAtSize(row + char, size) > max && row) { rows.push(row.trim()); row = ''; }
      row += char;
    }
    if (row || !rows.length) rows.push(row.trim());
    return rows;
  };
  const paragraph = (value: unknown, heavy = false, size = 10) => {
    for (const row of wrap(value, width, size)) { space(16); text(row, left, y, size, heavy); y -= 15; }
  };
  const label = (name: string, value: unknown) => paragraph(`${name}: ${clean(value) || '—'}`);
  const name = data.config?.['nome'] ?? business.nome;
  page.drawImage(logo, { x: left, y: y - 44, width: 50, height: 50 });
  text('RICARDO', left + 62, y, 23, true);
  text('RODAS E PNEUS', left + 62, y - 18, 12, true);
  text('Reforma de rodas · Pneus · Alinhamento', left + 62, y - 33, 8);
  text('ORDEM DE SERVIÇO', 422, y, 10, true);
  text(`Nº ${number}`, 422, y - 19, 14, true);
  text(dataBR(data.order['emissao'] ?? data.order['criadoEm']), 422, y - 34, 10);
  y -= 65; line(y); y -= 18;
  paragraph(name, true);
  paragraph(`CNPJ ${data.config?.['cnpj'] ?? business.cnpj}`);
  paragraph(data.config?.['endereco'] ?? business.endereco);
  paragraph(`${data.config?.['telefone'] ?? business.telefone} / ${business.telefone2}`);
  y -= 5; line(y); y -= 18;
  label('CLIENTE', data.customer?.['nome']); label('TELEFONE', data.customer?.['telefone']);
  label('ENDEREÇO', data.customer?.['endereco']); label('VEÍCULO', data.vehicle?.['modelo']);
  label('PLACA', data.vehicle?.['placa']); label('PREVISÃO', dataBR(order.previsao));
  y -= 8;
  const tableHeader = () => {
    space(40); line(y); y -= 16;
    text('QTD.', left + 3, y, 9, true); text('DESCRIÇÃO DO SERVIÇO / PRODUTO', left + 43, y, 9, true);
    text('UNITÁRIO', 400, y, 9, true); text('VALOR', 492, y, 9, true);
    y -= 8; line(y); y -= 16;
  };
  tableHeader();
  for (const item of order.itens) {
    const rows = wrap(item.descricao, 310, 9);
    const height = Math.max(25, rows.length * 13 + 12);
    if (y - height < 40) { space(height); tableHeader(); }
    text(item.quantidade, left + 3, y, 9);
    rows.forEach((row, index) => text(row, left + 43, y - index * 13, 9));
    text(moneyBR(item.valor), 400, y, 9); text(moneyBR(item.quantidade * item.valor), 492, y, 9);
    y -= height; line(y + 10);
  }
  for (let n = order.itens.length; n < 7; n++) { space(12); y -= 12; line(y + 5); }
  y -= 5;
  paragraph(['Tampas', 'Anéis', 'Parafusos', 'Estepe', 'Pneus', 'Balanceamento'].map(key => `[${order.checklist[key] ? 'X' : ' '}] ${key}`).join('   '), false, 9);
  paragraph('OBSERVAÇÕES', true); paragraph(order.observacoes || '—');
  space(78); y -= 10; line(y); y -= 18;
  text('SINAL', left, y, 10, true); text('RESTANTE', left + 180, y, 10, true); text('TOTAL', left + 360, y, 10, true);
  y -= 20;
  text(moneyBR(order.sinal), left, y, 13, true); text(moneyBR(total.restante), left + 180, y, 13, true); text(moneyBR(total.total), left + 360, y, 13, true);
  y -= 20; line(y); y -= 20;
  paragraph('ATENÇÃO', true);
  paragraph(`Os produtos e serviços deverão ser retirados em até ${data.config?.['avisoRetirada'] ?? business.avisoRetirada} dias. Confira os itens e as condições no momento da retirada.`, false, 9);
  space(130); y -= 25;
  page.drawLine({ start: { x: left, y }, end: { x: left + 215, y }, thickness: 0.5, color: ink });
  page.drawLine({ start: { x: left + 300, y }, end: { x: right, y }, thickness: 0.5, color: ink });
  y -= 14; text('Assinatura do cliente', left + 45, y, 9); text('Responsável pela entrega', left + 340, y, 9);
  y -= 28; line(y); y -= 20;
  paragraph(`COMPROVANTE DO CLIENTE · OS Nº ${number}`, true);
  paragraph(`${data.customer?.['nome'] ?? ''} · ${data.vehicle?.['placa'] ?? ''} · Previsão: ${dataBR(order.previsao)}`);
  paragraph(`Sinal: ${moneyBR(order.sinal)}   Restante: ${moneyBR(total.restante)}   Total: ${moneyBR(total.total)}`);
  paragraph(`${business.telefone} · ${business.telefone2}`, false, 9);
  const pages = pdf.getPages();
  pages.forEach((sheet, index) => sheet.drawText(`${index + 1} / ${pages.length}`, { x: 530, y: 22, size: 8, font: regular, color: ink }));
  pdf.setTitle(`OS ${number} · Ricardo Rodas e Pneus`);
  pdf.setAuthor(String(name));
  return pdf.save();
}