export function whatsappUrl(telefone: unknown, mensagem: string): string {
  let digitos = String(telefone ?? '').replace(/\D/g, '');
  if (digitos.length === 10 || digitos.length === 11) digitos = `55${digitos}`;
  return `https://wa.me/${digitos}?text=${encodeURIComponent(mensagem)}`;
}

export function primeiroNome(nome: unknown): string {
  return String(nome ?? '').trim().split(/\s+/)[0] ?? '';
}

export function formatarMensagemOS(
  order: Record<string, unknown>,
  customer?: Record<string, unknown>,
  vehicle?: Record<string, unknown>,
  isQuote = false
): string {
  const saudacao = customer?.['nome'] ? `Olá, ${primeiroNome(customer['nome'])}!` : 'Olá!';
  const tipo = isQuote ? 'orçamento' : 'ordem de serviço';
  const num = order['numero'] ? `#${order['numero']}` : '';
  const carro = vehicle?.['modelo'] ? ` (${vehicle['modelo']}${vehicle['placa'] ? ` - ${vehicle['placa']}` : ''})` : '';
  return `${saudacao} Segue o documento referente ao seu ${tipo} ${num}${carro} na Ricardo Rodas e Pneus. Ficamos à disposição!`;
}
