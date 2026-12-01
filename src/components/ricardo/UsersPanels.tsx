import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { authHeaders } from '@/lib/ricardo/firebase-browser';
import { permissions, readOnlyAccess, type RecordData } from '@/lib/ricardo/model';
import { useStore } from '@/lib/ricardo/store';

const perfis = ['admin', 'administrativo', 'tecnico', 'mecanico'] as const;

const nomePerfil: Record<string, string> = {
  admin: 'Administrador',
  administrativo: 'Administrativo',
  tecnico: 'Técnico',
  mecanico: 'Mecânico',
};

const nomeArea: Record<string, string> = {
  clientes: 'Clientes',
  veiculos: 'Veículos',
  estoque: 'Estoque',
  ordens: 'Ordens de serviço',
  orcamentos: 'Orçamentos',
  compras: 'Compras',
  lancamentos: 'Financeiro',
  agendamentos: 'Agenda',
  servicos: 'Serviços',
  usuarios: 'Usuários',
  configuracoes: 'Configurações',
};

const nomeAcao: Record<string, string> = {
  save: 'Salvou',
  delete: 'Excluiu',
  finalize: 'Finalizou',
  receive: 'Recebeu',
  convert: 'Converteu em OS',
};

function nivel(perfil: string, area: string): string {
  if (permissions[perfil]?.includes(area)) return 'Ver e alterar';
  if (readOnlyAccess[perfil]?.includes(area)) return 'Só ver';
  return '—';
}

export function PermissionsPanel() {
  return (
    <>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>ÁREA</th>
              {perfis.map((p) => (
                <th key={p}>{(nomePerfil[p] ?? p).toUpperCase()}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(nomeArea).map(([area, nome]) => (
              <tr key={area}>
                <td>
                  <strong>{nome}</strong>
                </td>
                {perfis.map((p) => (
                  <td key={p}>{nivel(p, area)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="mt-4 list-disc space-y-1 pl-5 text-sm">
        <li>Só o Administrador exclui registros e ajusta a quantidade do estoque.</li>
        <li>O custo dos produtos fica oculto para Administrativo e Mecânico.</li>
        <li>O Mecânico só lança peças do estoque; preço de serviço avulso exige outro perfil.</li>
        <li>Todas as regras são conferidas no servidor, não apenas na tela.</li>
      </ul>
    </>
  );
}

export function AuditPanel() {
  const store = useStore();
  const [eventos, setEventos] = useState<RecordData[] | null>(null);

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const resposta = await fetch('/api/public/data?recurso=auditoria', {
          headers: await authHeaders(),
        });
        if (!resposta.ok) throw new Error('falha');
        const corpo = (await resposta.json()) as { auditoria?: RecordData[] };
        if (ativo) setEventos(corpo.auditoria ?? []);
      } catch {
        if (ativo) {
          setEventos([]);
          toast.error('Não foi possível carregar o histórico.');
        }
      }
    })();
    return () => {
      ativo = false;
    };
  }, []);

  const nomes = new Map<string, string>(
    store.data.usuarios.map((u): [string, string] => [u.id, String(u['nome'] ?? u['email'] ?? '')]),
  );

  if (eventos === null) return <p>Carregando histórico...</p>;
  if (eventos.length === 0) return <p>Nenhum evento registrado ainda.</p>;

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>DATA / HORA</th>
            <th>QUEM</th>
            <th>AÇÃO</th>
            <th>ÁREA</th>
          </tr>
        </thead>
        <tbody>
          {eventos.map((e) => (
            <tr key={e.id}>
              <td>{new Date(String(e['data'])).toLocaleString('pt-BR')}</td>
              <td>{nomes.get(String(e['usuarioId'])) ?? 'Usuário removido'}</td>
              <td>{nomeAcao[String(e['acao'])] ?? String(e['acao'])}</td>
              <td>{nomeArea[String(e['colecao'])] ?? String(e['colecao'])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function baixar(nome: string, conteudo: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(conteudo, null, 2)], { type: 'application/json' }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function DataPanel() {
  const store = useStore();
  const [clienteId, setClienteId] = useState('');

  function backup() {
    const hoje = new Date().toISOString();
    baixar(`backup-ricardo-rodas-${hoje.slice(0, 10)}.json`, { geradoEm: hoje, ...store.data });
    toast.success('Backup baixado. Guarde o arquivo em um local seguro.');
  }

  function exportarCliente() {
    const cliente = store.data.clientes.find((c) => c.id === clienteId);
    if (!cliente) {
      toast.error('Selecione o cliente.');
      return;
    }
    const doCliente = (r: RecordData) => r['clienteId'] === cliente.id;
    const nome = String(cliente['nome'] ?? 'cliente').replace(/\s+/g, '-').toLowerCase();
    baixar(`dados-${nome}.json`, {
      cliente,
      veiculos: store.data.veiculos.filter(doCliente),
      ordens: store.data.ordens.filter(doCliente),
      orcamentos: store.data.orcamentos.filter(doCliente),
    });
    toast.success('Dados do cliente exportados.');
  }

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Backup dos dados</h2>
        <p className="text-sm">
          Baixa uma cópia de tudo que está cadastrado (clientes, veículos, estoque, OS, financeiro e
          demais áreas). Recomendado toda semana. Guarde o arquivo no computador ou no Google Drive.
        </p>
        <Button variant="outline" onClick={backup}>
          <Download />
          Baixar backup
        </Button>
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Dados de um cliente (LGPD)</h2>
        <p className="text-sm">
          Exporta os dados de um cliente, com veículos, OS e orçamentos, para atender um pedido do
          titular.
        </p>
        <select value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
          <option value="">Selecione o cliente</option>
          {store.data.clientes.map((c) => (
            <option key={c.id} value={c.id}>
              {String(c['nome'] ?? '')}
            </option>
          ))}
        </select>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={exportarCliente}>
            <Download />
            Exportar dados do cliente
          </Button>
          <Button
            variant="ghost"
            className="text-destructive hover:bg-destructive/10"
            onClick={async () => {
              const cliente = store.data.clientes.find((c) => c.id === clienteId);
              if (!cliente) {
                toast.error('Selecione o cliente para anonimizar.');
                return;
              }
              const confirma = confirm(
                `Atenção: Os dados de ${String(cliente['nome'])} (telefone, documento, e-mail e endereço) serão permanentemente anonimizados para atender à LGPD. As ordens de serviço e o histórico fiscal serão preservados.\n\nDeseja continuar?`
              );
              if (!confirma) return;
              try {
                await store.save('clientes', {
                  ...cliente,
                  nome: `Cliente Anonimizado #${cliente.id.slice(0, 4)}`,
                  telefone: '(00) 00000-0000',
                  email: '',
                  documento: 'ANONIMIZADO',
                  endereco: 'Dados removidos a pedido do titular (LGPD)',
                  observacoes: 'Anonimização realizada em ' + new Date().toLocaleDateString('pt-BR'),
                });
                toast.success('Dados pessoais do cliente foram anonimizados com sucesso.');
              } catch (e) {
                toast.error((e as Error).message);
              }
            }}
          >
            Anonimizar dados (LGPD)
          </Button>
        </div>
      </section>
    </div>
  );
}