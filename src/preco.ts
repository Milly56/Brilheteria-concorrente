import type { Ingresso, Pessoa, TipoIngresso } from "./tipos.ts";

export function valorDoIngresso(precoBase: number): (tipo: TipoIngresso) => number {
  return (tipo) =>
    tipo === "meia"
      ? Math.round((precoBase / 2) * 100) / 100
      : precoBase;
}

export function aplicarTaxa(percentual: number): (valor: number) => number {
  return (valor) =>
    Math.round((valor + valor * percentual) * 100) / 100;
}

export function montarIngressos(
  precoBase: number,
  pessoas: readonly Pessoa[],
  temDireitoAMeia: (pessoa: Pessoa) => boolean,
): Ingresso[] {
  const calcularValor = valorDoIngresso(precoBase);

  return pessoas.map((pessoa) => {
    const tipo: TipoIngresso = temDireitoAMeia(pessoa) ? "meia" : "inteira";

    return {
      nome: pessoa.nome,
      poltrona: pessoa.poltrona,
      tipo,
      valor: calcularValor(tipo),
    };
  });
}

export function calcularTotal(ingressos: readonly Ingresso[]): number {
  const subtotal = ingressos.reduce(
    (total, ingresso) => total + ingresso.valor,
    0,
  );

  return ingressos.length === 0
    ? 0
    : aplicarTaxa(0.1)(subtotal);
}