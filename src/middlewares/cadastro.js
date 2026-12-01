function semSegredo(valor) {
  if (Array.isArray(valor)) {
    return valor.map(semSegredo);
  }
  if (!valor || typeof valor !== "object") {
    return valor;
  }

  const copia = {};
  Object.keys(valor).forEach(function (chave) {
    if (chave === "senha" || chave === "senha_hash") {
      copia[chave] = "***";
      return;
    }
    copia[chave] = semSegredo(valor[chave]);
  });
  return copia;
}

function registrarCadastro(req, res, next) {
  if (req.method !== "POST") {
    next();
    return;
  }

  console.log("Cadastro " + req.method + " " + req.originalUrl);
  console.log("  enviado: " + JSON.stringify(semSegredo(req.body || {})));

  const jsonOriginal = res.json.bind(res);
  res.json = function (corpo) {
    console.log("  resposta " + res.statusCode + ": " + JSON.stringify(semSegredo(corpo)));
    return jsonOriginal(corpo);
  };

  next();
}

module.exports = { registrarCadastro };
