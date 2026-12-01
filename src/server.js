const app = require("./app");

const porta = Number(process.env.PORT) || 3000;

app.listen(porta, function () {
  console.log("API do BookHub em http://localhost:" + porta);
});
