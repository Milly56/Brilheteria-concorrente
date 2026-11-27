import { criarBilheteria } from "./bilheteria.ts";
import { Evento } from "./dominio.ts";
import { criarPagamentoFalso } from "./pagamento.ts";
import { criarServidor } from "./servidor.ts";

const eventos = [
  new Evento(1, "Show Principal", 100, 100),
  new Evento(2, "Noite de Teatro", 80, 50),
  new Evento(3, "Festival Cultural", 60, 80),
];

const pagar = criarPagamentoFalso({
  latenciaMs: 80,
  taxaDeFalha: 0.1,
});

const bilheteria = criarBilheteria({
  eventos,
  pagar,
  limitePagamentoMs: 500,
});

const servidor = criarServidor(bilheteria);

servidor.listen(3000, () => {
  console.log("Servidor iniciado em http://localhost:3000");
});