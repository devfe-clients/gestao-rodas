import { useState, type FormEvent } from 'react';
import { Plus, Pencil, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { useStore } from '@/lib/ricardo/store';
import type { RecordData } from '@/lib/ricardo/model';
import { PageHeading } from './Page';
import { AuditPanel, DataPanel, PermissionsPanel } from './UsersPanels';

const perfis: Record<string, string> = {
  admin: 'Administrador',
  administrativo: 'Administrativo',
  tecnico: 'Técnico',
  mecanico: 'Mecânico',
};

type Form = {
  id: string;
  nome: string;
  email: string;
  perfil: string;
  ativo: boolean;
  senha: string;
  novo: boolean;
};

const novoForm = (): Form => ({
  id: crypto.randomUUID(),
  nome: '',
  email: '',
  perfil: 'administrativo',
  ativo: true,
  senha: '',
  novo: true,
});

export function UsersPage() {
  const store = useStore();
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);
  const [aba, setAba] = useState('Usuários');
  const usuarios = [...store.data.usuarios].sort((a, b) =>
    String(a['nome'] ?? '').localeCompare(String(b['nome'] ?? '')),
  );

  function editar(u: RecordData) {
    setForm({
      id: u.id,
      nome: String(u['nome'] ?? ''),
      email: String(u['email'] ?? ''),
      perfil: String(u['perfil'] ?? 'administrativo'),
      ativo: u['ativo'] === true,
      senha: '',
      novo: false,
    });
  }

  function mudar(campo: Partial<Form>) {
    setForm((f) => (f ? { ...f, ...campo } : f));
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    if (form.novo && !form.senha) {
      toast.error('Defina uma senha para o novo usuário.');
      return;
    }
    if (form.senha && form.senha.length < 8) {
      toast.error('A senha precisa ter ao menos 8 caracteres.');
      return;
    }
    setSaving(true);
    try {
      const registro: RecordData = {
        id: form.id,
        nome: form.nome.trim(),
        email: form.email.trim().toLowerCase(),
        perfil: form.perfil,
        ativo: form.ativo,
        ...(form.senha ? { senha: form.senha } : {}),
      };
      await store.save('usuarios', registro);
      toast.success(
        form.novo
          ? 'Usuário cadastrado. Passe a senha para a pessoa e peça para trocá-la no cadeado do menu.'
          : 'Usuário atualizado.',
      );
      setForm(null);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (usuarios.length === 0)
    return (
      <div className="empty-state">
        <h1>Acesso restrito</h1>
        <p>Somente o administrador pode ver esta tela.</p>
      </div>
    );

  return (
    <>
      <PageHeading
        eyebrow="ADMINISTRAÇÃO"
        title="Usuários"
        subtitle="Quem pode entrar no sistema e o que cada pessoa pode fazer."
        actions={
          <Button onClick={() => setForm(novoForm())}>
            <Plus />
            Adicionar usuário
          </Button>
        }
      />
      <div className="section-tabs">
        {['Usuários', 'Permissões', 'Histórico', 'Dados e backup'].map((nome) => (
          <Button
            key={nome}
            variant="ghost"
            className={aba === nome ? 'selected' : ''}
            onClick={() => setAba(nome)}
          >
            {nome}
          </Button>
        ))}
      </div>
      {aba === 'Permissões' && <PermissionsPanel />}
      {aba === 'Histórico' && <AuditPanel />}
      {aba === 'Dados e backup' && <DataPanel />}
      {aba === 'Usuários' && (
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>NOME</th>
              <th>E-MAIL</th>
              <th>PERFIL</th>
              <th>SITUAÇÃO</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {usuarios.map((u) => (
              <tr key={u.id}>
                <td>
                  <strong>{String(u['nome'] ?? '')}</strong>
                </td>
                <td>{String(u['email'] ?? '')}</td>
                <td>{perfis[String(u['perfil'])] ?? String(u['perfil'] ?? '')}</td>
                <td>{u['ativo'] === true ? 'Ativo' : 'Inativo'}</td>
                <td className="row-actions">
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Editar ${String(u['nome'] ?? '')}`}
                    onClick={() => editar(u)}
                  >
                    <Pencil />
                  </Button>
                  {!u['ativo'] && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      aria-label={`Excluir usuário ${String(u['nome'] ?? '')}`}
                      onClick={async () => {
                        if (confirm(`Deseja remover o usuário ${String(u['nome'] ?? '')}?`)) {
                          try {
                            await store.action('usuarios', u.id, 'delete');
                            toast.success('Usuário removido.');
                          } catch (err) {
                            toast.error((err as Error).message);
                          }
                        }
                      }}
                    >
                      <Trash2 />
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}

      <Dialog
        open={form !== null}
        onOpenChange={(aberto) => {
          if (!aberto) setForm(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{form?.novo ? 'Novo usuário' : 'Editar usuário'}</DialogTitle>
          </DialogHeader>
          {form && (
            <form className="form-stack" onSubmit={enviar}>
              <label>
                Nome
                <input
                  required
                  minLength={3}
                  value={form.nome}
                  onChange={(e) => mudar({ nome: e.target.value })}
                />
              </label>
              <label>
                E-mail
                <input
                  type="email"
                  required
                  readOnly={!form.novo}
                  value={form.email}
                  onChange={(e) => mudar({ email: e.target.value })}
                />
              </label>
              <label>
                Perfil
                <select value={form.perfil} onChange={(e) => mudar({ perfil: e.target.value })}>
                  {Object.entries(perfis).map(([valor, nome]) => (
                    <option key={valor} value={valor}>
                      {nome}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {form.novo ? 'Senha' : 'Nova senha (deixe em branco para manter a atual)'}
                <input
                  type="text"
                  autoComplete="off"
                  required={form.novo}
                  minLength={8}
                  value={form.senha}
                  onChange={(e) => mudar({ senha: e.target.value })}
                />
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.ativo}
                  onChange={(e) => mudar({ ativo: e.target.checked })}
                />
                Usuário ativo
              </label>
              <div className="flex justify-between items-center gap-2">
                {!form.novo && !form.ativo && (
                  <Button
                    type="button"
                    variant="outline"
                    className="text-destructive hover:text-destructive"
                    onClick={async () => {
                      if (confirm(`Deseja remover o usuário ${form.nome}?`)) {
                        try {
                          await store.action('usuarios', form.id, 'delete');
                          toast.success('Usuário removido.');
                          setForm(null);
                        } catch (err) {
                          toast.error((err as Error).message);
                        }
                      }
                    }}
                  >
                    <Trash2 />
                    Excluir
                  </Button>
                )}
                <Button type="submit" disabled={saving} className="ml-auto">
                  <Save />
                  {saving ? 'Salvando...' : 'Salvar'}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}