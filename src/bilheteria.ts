import type { Evento } from "./dominio.ts";
import { DadosInvalidosErro, NaoEncontradoErro, PagamentoErro } from "./dominio.ts";
import type { Pagamento } from "./pagamento.ts";
import { calcularTotal, montarIngressos } from "./preco.ts";
import { direitoAMeia } from "./regras.ts";
import type { Comprovante, ConfigBilheteria, EventoInfo, Pedido } from "./tipos.ts";

// Parte C
function comTempoLimite<T>(promessa: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limite = new Promise<never>((_, rejeitar) => {
    timer = setTimeout(() => rejeitar(new Error("tempo esgotado")), ms);
  });
  return Promise.race([promessa, limite]).finally(() => clearTimeout(timer));
}

function validarPedido(pedido: Pedido): void {
  if (!pedido || typeof pedido !== "object" || !Array.isArray(pedido.ingressos) || pedido.ingressos.length === 0) {
    throw new DadosInvalidosErro("o pedido precisa de ao menos um ingresso");
  }
  const pessoaInvalida = pedido.ingressos.some(
    (pessoa) =>
      !pessoa ||
      typeof pessoa !== "object" ||
      typeof pessoa.nome !== "string" ||
      pessoa.nome.trim().length === 0 ||
      !Number.isFinite(pessoa.idade) ||
      pessoa.idade < 0 ||
      typeof pessoa.estudante !== "boolean" ||
      typeof pessoa.pcd !== "boolean",
  );
  if (pessoaInvalida) {
    throw new DadosInvalidosErro("dados de pessoa inválidos");
  }
}

export class Bilheteria {
  #eventos: Evento[];
  #pagar: Pagamento;
  #limitePagamentoMs: number;
  #proximoReservaId = 1;

  constructor(config: ConfigBilheteria) {
    this.#eventos = config.eventos;
    this.#pagar = config.pagar;
    this.#limitePagamentoMs = config.limitePagamentoMs;
  }

  listarEventos(): EventoInfo[] {
    return this.#eventos.map((evento) => evento.info());
  }

  async reservar(pedido: Pedido): Promise<Comprovante> {
    // Parte A
    validarPedido(pedido);
    const evento = this.#eventos.find((e) => e.info().id === pedido.eventoId);
    if (!evento) {
      throw new NaoEncontradoErro(`evento ${pedido.eventoId} não existe`);
    }

    const poltronas = pedido.ingressos.map((pessoa) => pessoa.poltrona);
    evento.reservar(poltronas);

    const ingressos = montarIngressos(evento.info().preco, pedido.ingressos, direitoAMeia);
    const total = calcularTotal(ingressos);

    // Parte B e Parte C
    try {
      await comTempoLimite(this.#pagar(total), this.#limitePagamentoMs);
    } catch (erro) {
      evento.liberar(poltronas);
      const motivo = erro instanceof Error ? erro.message : "erro desconhecido";
      throw new PagamentoErro(`pagamento não aprovado: ${motivo}`);
    }

    // Parte A
    const reservaId = this.#proximoReservaId++;
    return { reservaId, eventoId: evento.info().id, ingressos, total };
  }
}

export function criarBilheteria(config: ConfigBilheteria): Bilheteria {
  return new Bilheteria(config);
}