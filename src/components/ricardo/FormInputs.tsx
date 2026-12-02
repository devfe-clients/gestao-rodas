import { useEffect, useRef, useState } from 'react';
import {
  formatDocumento,
  formatPlaca,
  isValidDocumento,
  normalizePlaca,
  type RecordData,
} from '@/lib/ricardo/model';
import { useStore } from '@/lib/ricardo/store';

export function DocumentoInput({ name, defaultValue }: { name: string; defaultValue: string }) {
  const [valor, setValor] = useState(formatDocumento(defaultValue));
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const digitos = valor.replace(/\D/g, '');
    ref.current?.setCustomValidity(isValidDocumento(digitos) ? '' : 'CPF ou CNPJ inválido');
  }, [valor]);

  return (
    <input
      ref={ref}
      name={name}
      value={valor}
      inputMode="numeric"
      autoComplete="off"
      maxLength={18}
      placeholder="CPF ou CNPJ"
      onChange={(e) => setValor(formatDocumento(e.target.value))}
    />
  );
}

export function PlacaInput({
  name,
  defaultValue,
  required,
}: {
  name: string;
  defaultValue: string;
  required?: boolean | undefined;
}) {
  const [valor, setValor] = useState(normalizePlaca(defaultValue));
  return (
    <input
      name={name}
      value={valor}
      required={required}
      maxLength={7}
      autoCapitalize="characters"
      autoComplete="off"
      placeholder="ABC1D23"
      pattern="[A-Za-z]{3}[0-9][A-Za-z0-9][0-9]{2}"
      title="Placa no padrão ABC1234 ou ABC1D23"
      onChange={(e) => setValor(normalizePlaca(e.target.value))}
    />
  );
}

export function VeiculoInicial() {
  return (
    <details className="vehicle-section">
      <summary>Veículo inicial do cliente (opcional)</summary>
      <div className="form-grid">
        <label>
          Placa
          <PlacaInput name="v_placa" defaultValue="" />
        </label>
        <label>
          Marca
          <input name="v_marca" maxLength={40} autoComplete="off" />
        </label>
        <label>
          Modelo
          <input name="v_modelo" maxLength={60} autoComplete="off" />
        </label>
        <label>
          Ano
          <input name="v_ano" type="number" min={1900} max={2100} step={1} />
        </label>
        <label>
          Cor
          <input name="v_cor" maxLength={30} autoComplete="off" />
        </label>
        <label>
          Quilometragem
          <input name="v_km" type="number" min={0} step={1} />
        </label>
      </div>
    </details>
  );
}

export function opcoes(tipo: string, linhas: RecordData[]) {
  const ordenadas =
    tipo === 'clientes'
      ? [...linhas].sort((a, b) => String(a['nome']).localeCompare(String(b['nome']), 'pt-BR'))
      : linhas;
  return ordenadas.map((r) => ({
    id: r.id,
    label:
      tipo === 'clientes'
        ? `${String(r['nome'])} - ${formatDocumento(r['documento']) || String(r['telefone'] ?? '')}`
        : String(r['nome']),
  }));
}

export function VeiculosDoCliente({ clienteId }: { clienteId: string }) {
  const store = useStore();
  const lista = store.data.veiculos.filter((v) => v['clienteId'] === clienteId);
  if (!lista.length) return <span className="text-muted-foreground">—</span>;
  return (
    <>
      {lista.map((v) => (
        <span key={v.id} className="block text-sm">
          {formatPlaca(v['placa'])} · {String(v['modelo'] ?? '')}
        </span>
      ))}
    </>
  );
}