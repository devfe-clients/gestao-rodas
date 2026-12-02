import { useState } from 'react';
import { Package, Plus, Trash2, Wrench } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { lineSchema, moneyBR, type RecordData } from '@/lib/ricardo/model';
import { useStore } from '@/lib/ricardo/store';
import { useAcessoCusto, useCategorias } from './Page';

type Line = ReturnType<typeof lineSchema.parse>;
type Kind = 'servico' | 'produto';
type Opcao = {
  id: string;
  titulo: string;
  detalhe?: string | undefined;
  destaque?: string | undefined;
  alerta?: boolean | undefined;
  busca: string;
};

const SERVICO_VAZIO = 'Novo serviço';
const PRODUTO_VAZIO = 'Selecione o produto';
const COLUNAS = 'md:grid-cols-[minmax(0,1fr)_84px_132px_120px_40px]';

const tipoDe = (i: Line): Kind => (i.produtoId ? 'produto' : (i.tipo ?? 'servico'));
const totalLinha = (i: Line) => (Math.round(i.valor * 100) * i.quantidade) / 100;
const porNome = (a: RecordData, b: RecordData) =>
  String(a['nome'] ?? '').localeCompare(String(b['nome'] ?? ''), 'pt-BR');

function ValorInput({
  valor,
  desabilitado,
  onChange,
}: {
  valor: number;
  desabilitado: boolean;
  onChange: (v: number) => void;
}) {
  const [texto, setTexto] = useState<string | null>(null);
  const formatado = valor.toFixed(2).replace('.', ',');
  return (
    <input
      inputMode="decimal"
      className="text-right"
      aria-label="Valor unitário"
      disabled={desabilitado}
      value={texto ?? formatado}
      onFocus={(e) => {
        setTexto(valor ? formatado : '');
        e.target.select();
      }}
      onChange={(e) => setTexto(e.target.value)}
      onBlur={() => {
        const bruto = (texto ?? '').trim();
        const limpo = bruto.includes(',') ? bruto.replace(/\./g, '').replace(',', '.') : bruto;
        const n = Number.parseFloat(limpo);
        onChange(Number.isFinite(n) && n >= 0 ? Math.min(1_000_000, Math.round(n * 100) / 100) : 0);
        setTexto(null);
      }}
    />
  );
}

function Seletor({
  valor,
  placeholder,
  opcoes,
  desabilitado,
  vazio,
  onEscolher,
  onTextoLivre,
  onCriar,
}: {
  valor: string;
  placeholder: string;
  opcoes: Opcao[];
  desabilitado: boolean;
  vazio: string;
  onEscolher: (id: string) => void;
  onTextoLivre?: ((texto: string) => void) | undefined;
  onCriar?: ((texto: string) => void) | undefined;
}) {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState('');
  const termo = busca.trim().toLowerCase();
  const lista = opcoes.filter((o) => !termo || o.busca.includes(termo)).slice(0, 40);
  const fechar = () => {
    setAberto(false);
    setBusca('');
  };
  const botao =
    'flex w-full items-center gap-2 rounded px-3 py-2 text-left text-sm hover:bg-muted';

  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) fechar();
      }}
    >
      <input
        value={aberto ? busca : valor}
        placeholder={placeholder}
        disabled={desabilitado}
        autoComplete="off"
        maxLength={200}
        onFocus={() => {
          setAberto(true);
          setBusca('');
        }}
        onChange={(e) => setBusca(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') fechar();
        }}
      />
      {aberto && (
        <div
          className="absolute left-0 right-0 z-30 mt-1 max-h-72 overflow-y-auto rounded-md border border-border bg-background p-1 text-foreground shadow-lg"
          onMouseDown={(e) => e.preventDefault()}
        >
          {lista.length === 0 && !termo && (
            <p className="px-3 py-2 text-sm text-muted-foreground">{vazio}</p>
          )}
          {lista.length === 0 && termo && !onTextoLivre && !onCriar && (
            <p className="px-3 py-2 text-sm text-muted-foreground">Nada encontrado.</p>
          )}
          {lista.map((o) => (
            <button
              key={o.id}
              type="button"
              className={`${botao} justify-between`}
              onClick={() => {
                onEscolher(o.id);
                fechar();
              }}
            >
              <span className="min-w-0">
                <strong className="block truncate">{o.titulo}</strong>
                {o.detalhe && <small className="block truncate text-muted-foreground">{o.detalhe}</small>}
              </span>
              {o.destaque && (
                <span className={`shrink-0 text-xs ${o.alerta ? 'text-destructive' : 'text-muted-foreground'}`}>
                  {o.destaque}
                </span>
              )}
            </button>
          ))}
          {onTextoLivre && termo.length >= 2 && (
            <button
              type="button"
              className={`${botao} text-primary`}
              onClick={() => {
                onTextoLivre(busca.trim());
                fechar();
              }}
            >
              Usar “{busca.trim()}” como texto livre
            </button>
          )}
          {onCriar && (
            <button
              type="button"
              className={`${botao} text-primary`}
              onClick={() => {
                onCriar(busca.trim());
                fechar();
              }}
            >
              <Plus size={14} />
              {termo ? `Cadastrar “${busca.trim()}”` : 'Cadastrar novo'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function NovoServico({
  texto,
  onClose,
  onCriado,
}: {
  texto: string;
  onClose: () => void;
  onCriado: (r: RecordData) => void;
}) {
  const store = useStore();
  const [busy, setBusy] = useState(false);
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo serviço</DialogTitle>
        </DialogHeader>
        <form
          className="form-stack"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const nome = String(f.get('nome') ?? '').trim();
            const valor = Number(String(f.get('valor') ?? '0').replace(',', '.')) || 0;
            if (store.data.servicos.some((s) => String(s['nome']).toLowerCase() === nome.toLowerCase())) {
              toast.error('Serviço já cadastrado.');
              return;
            }
            setBusy(true);
            try {
              const registro: RecordData = { id: crypto.randomUUID(), nome, valor };
              await store.save('servicos', registro);
              toast.success(`Serviço “${nome}” cadastrado.`);
              onCriado(registro);
            } catch (err) {
              toast.error((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Nome do serviço
            <input name="nome" required minLength={2} maxLength={120} defaultValue={texto} />
          </label>
          <label>
            Valor padrão (R$)
            <input name="valor" type="number" min="0" step="0.01" defaultValue="0" />
          </label>
          <Button type="submit" disabled={busy}>
            <Plus />
            {busy ? 'Salvando...' : 'Cadastrar e usar na OS'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function NovoProduto({
  texto,
  onClose,
  onCriado,
}: {
  texto: string;
  onClose: () => void;
  onCriado: (r: RecordData) => void;
}) {
  const store = useStore();
  const categorias = useCategorias();
  const [busy, setBusy] = useState(false);
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo produto no estoque</DialogTitle>
        </DialogHeader>
        <form
          className="form-stack"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const texto = (k: string) => String(f.get(k) ?? '').trim();
            const numero = (k: string) => Number(texto(k).replace(',', '.')) || 0;
            setBusy(true);
            try {
              const registro: RecordData = {
                id: crypto.randomUUID(),
                nome: texto('nome'),
                codigo: '',
                categoria: texto('categoria'),
                marca: '',
                medida: texto('medida'),
                aro: '',
                furacao: '',
                tala: '',
                acabamento: '',
                condicao: texto('condicao'),
                dot: '',
                quantidade: 0,
                minimo: 4,
                custo: numero('custo'),
                preco: numero('preco'),
                localizacao: '',
                fornecedor: '',
              };
              await store.save('estoque', registro);
              toast.success(`Produto “${texto('nome')}” cadastrado com 0 unidade.`);
              onCriado(registro);
            } catch (err) {
              toast.error((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Nome do produto
            <input name="nome" required minLength={2} maxLength={200} defaultValue={texto} />
          </label>
          <label>
            Categoria
            <select name="categoria">
              {categorias.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Medida
            <input name="medida" maxLength={200} placeholder="Ex.: 175/70 R14" />
          </label>
          <label>
            Condição
            <select name="condicao">
              {['Novo', 'Usado', 'Remold', 'Reformado'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Custo (R$)
            <input name="custo" type="number" min="0" step="0.01" defaultValue="0" required />
          </label>
          <label>
            Preço de venda (R$)
            <input name="preco" type="number" min="0" step="0.01" defaultValue="0" required />
          </label>
          <p className="text-sm text-muted-foreground">
            O produto entra no estoque com 0 unidade. Registre a compra e dê entrada antes de finalizar a OS.
          </p>
          <Button type="submit" disabled={busy}>
            <Plus />
            {busy ? 'Salvando...' : 'Cadastrar e usar na OS'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function OrderItems({
  itens,
  locked,
  onChange,
}: {
  itens: Line[];
  locked: boolean;
  onChange: (itens: Line[]) => void;
}) {
  const store = useStore();
  const podeCriarProduto = useAcessoCusto();
  const [novo, setNovo] = useState<{ tipo: Kind; indice: number; texto: string } | null>(null);

  const servicos = [...store.data.servicos].sort(porNome);
  const produtos = [...store.data.estoque].sort(porNome);

  const mudar = (indice: number, campos: Partial<Line>) =>
    onChange(itens.map((it, i) => (i === indice ? { ...it, ...campos } : it)));
  const remover = (indice: number) => onChange(itens.filter((_, i) => i !== indice));
  const adicionar = (tipo: Kind) =>
    onChange([
      ...itens,
      {
        tipo,
        produtoId: '',
        descricao: tipo === 'servico' ? SERVICO_VAZIO : PRODUTO_VAZIO,
        quantidade: 1,
        valor: 0,
      },
    ]);

  const opcoesServico: Opcao[] = servicos.map((s) => ({
    id: s.id,
    titulo: String(s['nome']),
    destaque: Number(s['valor']) ? moneyBR(s['valor']) : undefined,
    busca: String(s['nome']).toLowerCase(),
  }));

  const opcoesProduto: Opcao[] = produtos.map((p) => {
    const qtd = Number(p['quantidade'] ?? 0);
    const detalhe = [p['medida'], p['aro'] ? `aro ${String(p['aro'])}` : '', p['condicao']]
      .map((x) => String(x ?? ''))
      .filter(Boolean)
      .join(' · ');
    return {
      id: p.id,
      titulo: String(p['nome']),
      detalhe,
      destaque: `${qtd} un.`,
      alerta: qtd <= 0,
      busca: [p['nome'], p['medida'], p['marca'], p['codigo'], p['aro']]
        .map((x) => String(x ?? ''))
        .join(' ')
        .toLowerCase(),
    };
  });

  const escolherServico = (indice: number, id: string) => {
    const s = servicos.find((x) => x.id === id);
    if (s) mudar(indice, { tipo: 'servico', produtoId: '', descricao: String(s['nome']), valor: Number(s['valor']) || 0 });
  };
  const escolherProduto = (indice: number, id: string) => {
    const p = produtos.find((x) => x.id === id);
    if (p) mudar(indice, { tipo: 'produto', produtoId: p.id, descricao: String(p['nome']), valor: Number(p['preco']) || 0 });
  };

  const linhas = (tipo: Kind) =>
    itens.map((item, indice) => ({ item, indice })).filter(({ item }) => tipoDe(item) === tipo);
  const subtotal = (tipo: Kind) => linhas(tipo).reduce((soma, { item }) => soma + totalLinha(item), 0);
  const totalGeral = itens.reduce((soma, item) => soma + totalLinha(item), 0);

  const cabecalho = `hidden gap-3 border-b border-border bg-muted/40 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground md:grid ${COLUNAS}`;
  const linhaClasse = `grid items-center gap-3 border-b border-border px-4 py-3 last:border-0 ${COLUNAS}`;
  const quantidadeInput = (indice: number, item: Line) => (
    <label className="grid gap-1">
      <span className="text-xs text-muted-foreground md:hidden">Qtd.</span>
      <input
        type="number"
        min={1}
        max={999}
        step={1}
        aria-label="Quantidade"
        className="text-center"
        disabled={locked}
        value={item.quantidade}
        onChange={(e) =>
          mudar(indice, { quantidade: Math.min(999, Math.max(1, Math.floor(Number(e.target.value)) || 1)) })
        }
      />
    </label>
  );
  const removerBotao = (indice: number) => (
    <Button
      size="icon"
      variant="ghost"
      aria-label="Remover item"
      title={itens.length === 1 ? 'A OS precisa ter ao menos um item.' : 'Remover item'}
      disabled={locked || itens.length === 1}
      onClick={() => remover(indice)}
    >
      <Trash2 />
    </Button>
  );

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border">
        <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
          <Wrench size={18} />
          <div>
            <h2 className="text-base font-semibold">Serviços</h2>
            <p className="text-xs text-muted-foreground">Mão de obra e serviços prestados nesta ordem.</p>
          </div>
        </div>
        <div className={cabecalho}>
          <span>Serviço</span>
          <span className="text-center">Qtd.</span>
          <span className="text-right">Preço unit.</span>
          <span className="text-right">Total</span>
          <span />
        </div>
        {linhas('servico').length === 0 && (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">Nenhum serviço adicionado.</p>
        )}
        {linhas('servico').map(({ item, indice }) => (
          <div key={indice} className={linhaClasse}>
            <Seletor
              valor={item.descricao === SERVICO_VAZIO ? '' : item.descricao}
              placeholder="Selecione ou descreva o serviço…"
              opcoes={opcoesServico}
              desabilitado={locked}
              vazio="Nenhum serviço cadastrado ainda."
              onEscolher={(id) => escolherServico(indice, id)}
              onTextoLivre={(t) => mudar(indice, { tipo: 'servico', produtoId: '', descricao: t.slice(0, 200) })}
              onCriar={(t) => setNovo({ tipo: 'servico', indice, texto: t })}
            />
            {quantidadeInput(indice, item)}
            <label className="grid gap-1">
              <span className="text-xs text-muted-foreground md:hidden">Preço unit.</span>
              <ValorInput valor={item.valor} desabilitado={locked} onChange={(v) => mudar(indice, { valor: v })} />
            </label>
            <strong className="md:text-right">{moneyBR(totalLinha(item))}</strong>
            {removerBotao(indice)}
          </div>
        ))}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
          <Button size="sm" variant="outline" disabled={locked} onClick={() => adicionar('servico')}>
            <Plus />
            Adicionar serviço
          </Button>
          <span className="text-sm">
            Subtotal de serviços <strong>{moneyBR(subtotal('servico'))}</strong>
          </span>
        </div>
      </section>

      <section className="rounded-xl border border-border">
        <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
          <Package size={18} />
          <div>
            <h2 className="text-base font-semibold">Produtos e peças</h2>
            <p className="text-xs text-muted-foreground">
              Pneus, rodas e acessórios do estoque. O preço vem do cadastro do produto.
            </p>
          </div>
        </div>
        <div className={cabecalho}>
          <span>Produto</span>
          <span className="text-center">Qtd.</span>
          <span className="text-right">Preço unit.</span>
          <span className="text-right">Total</span>
          <span />
        </div>
        {linhas('produto').length === 0 && (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">Nenhum produto adicionado.</p>
        )}
        {linhas('produto').map(({ item, indice }) => {
          const disponivel = Number(produtos.find((p) => p.id === item.produtoId)?.['quantidade'] ?? 0);
          return (
            <div key={indice} className={linhaClasse}>
              <div className="grid gap-1">
                <Seletor
                  valor={item.descricao === PRODUTO_VAZIO ? '' : item.descricao}
                  placeholder="Selecione do estoque…"
                  opcoes={opcoesProduto}
                  desabilitado={locked}
                  vazio="Nenhum produto no estoque ainda."
                  onEscolher={(id) => escolherProduto(indice, id)}
                  onCriar={podeCriarProduto ? (t) => setNovo({ tipo: 'produto', indice, texto: t }) : undefined}
                />
                {!item.produtoId && (
                  <small className="text-destructive">Selecione um produto do estoque.</small>
                )}
                {item.produtoId && item.quantidade > disponivel && (
                  <small className="text-destructive">Estoque disponível: {disponivel} un.</small>
                )}
              </div>
              {quantidadeInput(indice, item)}
              <div className="grid gap-1 md:text-right">
                <span className="text-xs text-muted-foreground md:hidden">Preço unit.</span>
                <span>{moneyBR(item.valor)}</span>
              </div>
              <strong className="md:text-right">{moneyBR(totalLinha(item))}</strong>
              {removerBotao(indice)}
            </div>
          );
        })}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
          <Button size="sm" variant="outline" disabled={locked} onClick={() => adicionar('produto')}>
            <Plus />
            Adicionar produto
          </Button>
          <span className="text-sm">
            Subtotal de produtos <strong>{moneyBR(subtotal('produto'))}</strong>
          </span>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <small className="text-muted-foreground">Desconto e sinal ficam na aba Resumo.</small>
        <span className="text-lg">
          Total dos itens <strong className="ml-2">{moneyBR(totalGeral)}</strong>
        </span>
      </div>

      {novo?.tipo === 'servico' && (
        <NovoServico
          texto={novo.texto}
          onClose={() => setNovo(null)}
          onCriado={(r) => {
            mudar(novo.indice, {
              tipo: 'servico',
              produtoId: '',
              descricao: String(r['nome']),
              valor: Number(r['valor']) || 0,
            });
            setNovo(null);
          }}
        />
      )}
      {novo?.tipo === 'produto' && (
        <NovoProduto
          texto={novo.texto}
          onClose={() => setNovo(null)}
          onCriado={(r) => {
            mudar(novo.indice, {
              tipo: 'produto',
              produtoId: r.id,
              descricao: String(r['nome']),
              valor: Number(r['preco']) || 0,
            });
            setNovo(null);
          }}
        />
      )}
    </div>
  );
}