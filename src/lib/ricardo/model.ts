import { z } from 'zod';
export const collections = ['clientes','veiculos','estoque','ordens','orcamentos','compras','lancamentos','agendamentos','usuarios','servicos','categorias','configuracoes'] as const;
export type Collection = typeof collections[number];
export type RecordData = { id: string; [key: string]: unknown };
const text = z.string().trim().max(200);
const money = z.coerce.number().finite().min(0).max(1000000);
const id = z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const base = { id: id.optional() };
export const productSchema = z.object({ ...base, nome: text.min(2), categoria: text.min(1), codigo: text.default(''), marca: text.default(''), medida: text.default(''), aro: text.default(''), furacao: text.default(''), tala: text.default(''), acabamento: text.default(''), condicao: z.enum(['Novo','Usado','Remold','Reformado']).default('Novo'), dot: z.string().transform(v => v.replace(/\D/g, '')).refine(v => !v || v.length === 4, 'DOT deve conter 4 dígitos (ex: 3224 para sem. 32 de 2024)').refine(v => !v || (Number(v.slice(0,2)) >= 1 && Number(v.slice(0,2)) <= 53), 'Semana do DOT deve ser entre 01 e 53').default(''),
 quantidade: z.coerce.number().int().min(0).max(100000), minimo: z.coerce.number().int().min(0).max(100000).default(4), custo: money, preco: money, localizacao: text.default(''), fornecedor: text.default('') });
export const lineSchema = z.object({ produtoId: id.optional().or(z.literal('')), descricao: text.min(2), quantidade: z.coerce.number().int().min(1).max(999), valor: money });
export const orderSchema = z.object({ ...base, clienteId: id, veiculoId: id, status: z.enum(['Aguardando','Em serviço','Pronta','Entregue']).default('Aguardando'), previsao: date, itens: z.array(lineSchema).min(1).max(100), sinal: money.default(0), desconto: money.default(0), observacoes: z.string().max(2000).default(''), checklist: z.record(z.boolean()).default({}), pagamento: z.enum(['PIX','Mercado Pago','Dinheiro','Cartão de Crédito']).default('PIX') });
export const schemas = {
 clientes: z.object({ ...base, nome: text.min(3), telefone: z.string().regex(/^\(?\d{2}\)?\s?\d{4,5}[- ]?\d{4}$/, 'Telefone inválido'), email: z.string().email().or(z.literal('')).default(''), documento: text.default(''), endereco: text.default(''), observacoes: text.default('') }),
 veiculos: z.object({ ...base, clienteId: id, placa: z.string().transform(v=>v.toUpperCase().replace(/[^A-Z0-9]/g,'')).refine(v=>/^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(v),'Placa inválida'), modelo: text.min(2), cor: text.default(''), ano: z.coerce.number().int().min(1900).max(2100), km: z.coerce.number().min(0).max(3000000).default(0) }),
 estoque: productSchema, ordens: orderSchema, orcamentos: orderSchema,
 compras: z.object({ ...base, descricao: text.min(2), fornecedor: text.min(2), produtoId: id, quantidade: z.coerce.number().int().min(1).max(9999), valor: money, previsao: date, status: z.enum(['Pedido','Recebida','Cancelada']).default('Pedido') }),
 lancamentos: z.object({ ...base, descricao: text.min(2), tipo: z.enum(['Receber','Pagar']), valor: money.refine(v=>v>0), vencimento: date, status: z.enum(['Pendente','Pago']).default('Pendente'), pagamento: text.default('PIX') }),
 agendamentos: z.object({ ...base, nome: text.min(3), telefone: text.min(10), placa: text.min(7), servico: text.min(2), data: date, hora: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), status: z.enum(['Pendente','Confirmado','Cancelado']).default('Pendente') }),
 usuarios: z.object({ ...base, nome: text.min(3), email: z.string().email(), perfil: z.enum(['admin','administrativo','tecnico','mecanico']), ativo: z.boolean().default(true) }),
 servicos: z.object({ ...base, nome: text.min(2), valor: money }),
 categorias: z.object({ ...base, nome: text.min(2) }),
 configuracoes: z.object({ ...base, nome: text.min(3), telefone: text, endereco: text, cnpj: text, avisoRetirada: z.coerce.number().int().min(1).max(365).default(30) })
} satisfies Record<Collection,z.ZodTypeAny>;
export function totals(items: z.infer<typeof lineSchema>[], discount=0, deposit=0) {
 const subtotal = items.reduce((sum,i)=>sum+Math.round(i.valor*100)*i.quantidade,0);
 const total = subtotal-Math.round(discount*100);
 if(total<0 || Math.round(deposit*100)>total) throw new Error('Desconto ou sinal maior que o total.');
 return { subtotal: subtotal/100, total: total/100, restante: (total-Math.round(deposit*100))/100 };
}
export const permissions: Record<string, readonly string[]> = {
 admin: collections,
 administrativo: ['clientes','veiculos','ordens','orcamentos','lancamentos','agendamentos','servicos'],
 tecnico: ['clientes','veiculos','estoque','ordens','orcamentos','compras','agendamentos','servicos'],
 mecanico: ['veiculos','ordens','agendamentos']
};
export const readOnlyAccess: Record<string, readonly string[]> = {
 administrativo: ['estoque','categorias','configuracoes'],
 tecnico: ['categorias','configuracoes'],
 mecanico: ['clientes','estoque','categorias','configuracoes']
};
export function authorize(member: Record<string,unknown>, collection: Collection, action: string) {
 const perfil = typeof member['perfil'] === 'string' ? member['perfil'] : '';
 const write = permissions[perfil]?.includes(collection) === true;
 const allowed = action === 'read' ? write || readOnlyAccess[perfil]?.includes(collection) === true : write;
 if(member['ativo'] !== true || !allowed) throw new Error('Sem permissão para esta ação.');
 if(['delete','adjust'].includes(action) && member['perfil'] !== 'admin') throw new Error('Somente o administrador pode realizar esta ação.');
}
export const business = { nome: 'Ricardo Rodas e Pneus', cnpj: '48.545.210/0001-91', endereco: 'Av. Roberto de Almeida Vinhas, 5353 · Tupi · Praia Grande/SP', telefone: '(13) 99176-3273', telefone2: '(13) 97824-9141', avisoRetirada: 30 };
export function moneyBR(v: unknown) { return Number(v || 0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}); }

export function dataBR(iso?: unknown): string {
  if (!iso || typeof iso !== 'string') return '—';
  const clean = iso.split('T')[0] ?? '';
  const [year, month, day] = clean.split('-');
  if (year && month && day && year.length === 4) {
    return `${day}/${month}/${year}`;
  }
  return clean;
}
export function routeHead(title: string, description: string) { return { meta: [{title: `${title} | Ricardo Rodas e Pneus`},{name:'description',content:description},{property:'og:title',content:`${title} | Ricardo Rodas e Pneus`},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}] }; }
