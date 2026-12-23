/* Nombre del Club en un solo lugar. Para cambiarlo, edita estas líneas: lo leen la página /backstage y el servidor
   (las etiquetas de los cobros en Mercado Pago). */
(function (g) {
  var CLUB = {
    nombre: "Backstage",
    lema: "Entra a donde se hacen las herramientas.",
    mensual: "Backstage",
    vida: "Backstage de por vida"
  };
  if (typeof module !== "undefined" && module.exports) module.exports = CLUB; else g.CLUB_NOMBRE = CLUB;
})(this);
