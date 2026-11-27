import {
  DadosInvalidosErro,
  Evento,
  NaoEncontradoErro,
  PagamentoErro,
} from "./dominio.ts";
import { calcularTotal, montarIngressos } from "./preco.ts";
import { direitoAMeia } from "./regras.ts";
import type {
  Comprovante,
  ConfigBilheteria,
  EventoInfo,
  Pedido,
} from "./tipos.ts";

export interface Bilheteria {
  listarEventos(): EventoInfo[];
  reservar(pedido: Pedido): Promise<Comprovante>;
}

function validarPedido(pedido: Pedido): void {
  if (
    !pedido ||
    typeof pedido !== "object" ||
    !Number.isInteger(pedido.eventoId) ||
    pedido.eventoId <= 0 ||
    !Array.isArray(pedido.ingressos)
  ) {
    throw new DadosInvalidosErro();
  }

  if (pedido.ingressos.length === 0) {
    throw new DadosInvalidosErro("Informe ao menos um ingresso.");
  }

  if (
    pedido.ingressos.some(
      (pessoa) =>
        !pessoa ||
        typeof pessoa !== "object" ||
        typeof pessoa.nome !== "string" ||
        pessoa.nome.trim().length === 0 ||
        !Number.isFinite(pessoa.idade) ||
        pessoa.idade < 0 ||
        typeof pessoa.estudante !== "boolean" ||
        typeof pessoa.pcd !== "boolean",
    )
  ) {
    throw new DadosInvalidosErro();
  }
}

async function pagarComLimite(
  pagar: ConfigBilheteria["pagar"],
  valor: number,
  limiteMs: number,
): Promise<void> {
  let temporizador: ReturnType<typeof setTimeout> | undefined;

  try {
    await Promise.race([
      pagar(valor),
      new Promise<never>((_, reject) => {
        temporizador = setTimeout(
          () => reject(new Error("Tempo limite de pagamento excedido.")),
          limiteMs,
        );
      }),
    ]);
  } finally {
    if (temporizador !== undefined) {
      clearTimeout(temporizador);
    }
  }
}

export function criarBilheteria(config: ConfigBilheteria): Bilheteria {
  let proximaReservaId = 1;

  return {
    listarEventos(): EventoInfo[] {
      return config.eventos.map((evento) => evento.info());
    },

    async reservar(pedido: Pedido): Promise<Comprovante> {
      validarPedido(pedido);

      const evento = config.eventos.find(({ id }) => id === pedido.eventoId);
      if (!evento) {
        throw new NaoEncontradoErro();
      }

      const poltronas = pedido.ingressos.map(({ poltrona }) => poltrona);
      const ingressos = montarIngressos(
        evento.preco,
        pedido.ingressos,
        direitoAMeia,
      );
      const total = calcularTotal(ingressos);

      evento.reservar(poltronas);

      try {
        await pagarComLimite(config.pagar, total, config.limitePagamentoMs);
      } catch {
        evento.liberar(poltronas);
        throw new PagamentoErro();
      }

      const comprovante: Comprovante = {
        reservaId: proximaReservaId,
        eventoId: evento.id,
        ingressos,
        total,
      };
      proximaReservaId += 1;

      return comprovante;
    },
  };
}