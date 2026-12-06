// Remove uma pessoa da lista (só para o admin logado)
import { handler, json, log, checkJsonPost, readJson, hasSession, removeVote } from "../lib/core.js";

export const POST = handler(async (request) => {
  const bad = checkJsonPost(request); // exige JSON e bloqueia pedidos de outros sites (CSRF)
  if (bad) return bad;
  if (!(await hasSession(request))) return json(401, { error: "Inicia sessão." });

  const { body, error } = await readJson(request);
  if (error) return error;

  if (!(await removeVote(body.key))) {
    return json(404, { error: "Esta pessoa já não está na lista." });
  }
  log("Pessoa removida pelo admin");
  return json(200, { ok: true });
});
