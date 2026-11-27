import type { EventoInfo } from "./tipos.ts";

export class ErroDominio extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = new.target.name;
    Object.setPrototypeOf(this, new.target.prototype);

    if (typeof Error.captureStackTrace === "function") {
      Error.captureStackTrace(this, new.target);
    }
  }
}

export abstract class ErroDeNegocio extends ErroDominio {
  readonly status: number;

  protected constructor(mensagem: string, status: number) {
    super(mensagem);
    this.status = status;
  }
}

export class DadosInvalidosErro extends ErroDeNegocio {
  constructor(mensagem = "Os dados informados são inválidos.") {
    super(mensagem, 400);
  }
}

export class NaoEncontradoErro extends ErroDeNegocio {
  constructor(mensagem = "O evento solicitado não foi encontrado.") {
    super(mensagem, 404);
  }
}

export class PoltronaOcupadaErro extends ErroDeNegocio {
  constructor(mensagem = "Uma ou mais poltronas já estão ocupadas.") {
    super(mensagem, 409);
  }
}

export class PagamentoErro extends ErroDeNegocio {
  constructor(mensagem = "Não foi possível concluir o pagamento.") {
    super(mensagem, 502);
  }
}

export class Evento {
  private readonly _id: number;
  private readonly _nome: string;
  private readonly _preco: number;
  private readonly _capacidade: number;
  private readonly poltronasReservadas = new Set<number>();

  constructor(id: number, nome: string, preco: number, capacidade: number) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new DadosInvalidosErro("O identificador do evento deve ser um inteiro positivo.");
    }
    if (typeof nome !== "string" || nome.trim().length === 0) {
      throw new DadosInvalidosErro("O nome do evento não pode estar vazio.");
    }
    if (!Number.isFinite(preco) || preco <= 0) {
      throw new DadosInvalidosErro("O preço do evento deve ser um número positivo.");
    }
    if (!Number.isInteger(capacidade) || capacidade <= 0) {
      throw new DadosInvalidosErro("A capacidade do evento deve ser um inteiro positivo.");
    }

    this._id = id;
    this._nome = nome;
    this._preco = preco;
    this._capacidade = capacidade;
  }

  get id(): number {
    return this._id;
  }

  get nome(): string {
    return this._nome;
  }

  get preco(): number {
    return this._preco;
  }

  get capacidade(): number {
    return this._capacidade;
  }

  get disponivel(): number {
    return this._capacidade - this.poltronasReservadas.size;
  }

  info(): EventoInfo {
    return {
      id: this.id,
      nome: this.nome,
      preco: this.preco,
      capacidade: this.capacidade,
      disponivel: this.disponivel,
    };
  }

  reservar(poltronas: readonly number[]): void {
    this.validarPoltronas(poltronas);

    if (poltronas.some((poltrona) => this.poltronasReservadas.has(poltrona))) {
      throw new PoltronaOcupadaErro();
    }

    poltronas.forEach((poltrona) => this.poltronasReservadas.add(poltrona));
  }

  liberar(poltronas: readonly number[]): void {
    this.validarPoltronas(poltronas);

    if (poltronas.some((poltrona) => !this.poltronasReservadas.has(poltrona))) {
      throw new DadosInvalidosErro("Não é possível liberar uma poltrona que não está reservada.");
    }

    poltronas.forEach((poltrona) => this.poltronasReservadas.delete(poltrona));
  }

  private validarPoltronas(poltronas: readonly number[]): void {
    if (!Array.isArray(poltronas) || poltronas.length === 0) {
      throw new DadosInvalidosErro("Informe ao menos uma poltrona.");
    }

    const unicas = new Set<number>();
    for (const poltrona of poltronas) {
      if (!Number.isInteger(poltrona) || poltrona < 1 || poltrona > this.capacidade) {
        throw new DadosInvalidosErro(`A poltrona deve ser um inteiro entre 1 e ${this.capacidade}.`);
      }
      if (unicas.has(poltrona)) {
        throw new DadosInvalidosErro("O pedido não pode repetir poltronas.");
      }
      unicas.add(poltrona);
    }
  }
}