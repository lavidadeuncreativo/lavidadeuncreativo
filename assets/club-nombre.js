/* Nombre del Club en un solo lugar. Para cambiarlo, edita estas líneas: lo leen la página /club y el servidor
   (las etiquetas de los cobros en Mercado Pago). */
(function (g) {
  var CLUB = {
    nombre: "Los Inquietos",
    lema: "Para los que no se quedan quietos.",
    mensual: "Inquieto",
    vida: "Inquieto de por vida"
  };
  if (typeof module !== "undefined" && module.exports) module.exports = CLUB; else g.CLUB_NOMBRE = CLUB;
})(this);
