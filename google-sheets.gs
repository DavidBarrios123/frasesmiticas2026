/* Pega todo esto en Extensiones > Apps Script de tu hoja de Google.
   Cada persona es una fila en "Votos" (si puede votar varias frases, van en líneas
   dentro de la celda); "Recuento" se rehace sola con cada voto.
   Si alguien vota dos veces con el mismo nombre, vale el último. */
function doPost(ev) {
  var cerrojo = LockService.getScriptLock();
  try {
    cerrojo.waitLock(20000);
    var d = JSON.parse(ev.postData.contents);
    var nombre = String(d.nombre || "").trim().slice(0, 40);
    if (!nombre) throw new Error("Falta el nombre");
    var libro = SpreadsheetApp.getActiveSpreadsheet();
    var hoja = libro.getSheetByName("Votos") || libro.insertSheet("Votos");
    var cats = d.categorias.slice(0, 30).map(function (c) { return String(c).slice(0, 80); });
    var cabecera = ["Nombre", "Fecha"].concat(cats);
    hoja.getRange(1, 1, 1, cabecera.length).setValues([cabecera]).setFontWeight("bold");
    hoja.setFrozenRows(1);
    var fila = [seguro(nombre), new Date()].concat(cats.map(function (c) { return seguro([].concat(d.votos[c] || []).join("\n")); }));
    var filas = hoja.getDataRange().getValues(), donde = filas.length + 1;
    for (var i = 1; i < filas.length; i++) if (clave(filas[i][0]) === clave(nombre)) donde = i + 1;
    hoja.getRange(donde, 1, 1, fila.length).setValues([fila]);
    recuento(libro, hoja);
    return responde({ ok: true });
  } catch (x) {
    return responde({ ok: false, error: String(x) });
  } finally {
    cerrojo.releaseLock();
  }
}
function recuento(libro, votos) {
  var hoja = libro.getSheetByName("Recuento") || libro.insertSheet("Recuento");
  var v = votos.getDataRange().getValues(), sal = [["Categoría", "Votos", "Candidatura", "Quién la ha votado"]];
  for (var c = 2; c < v[0].length; c++) {
    var s = {};
    for (var i = 1; i < v.length; i++) String(v[i][c]).split("\n").forEach(function (t) { if (t) (s[t] = s[t] || []).push(v[i][0]); });
    Object.keys(s).sort(function (a, b) { return s[b].length - s[a].length; }).forEach(function (t) {
      sal.push([v[0][c], s[t].length, seguro(t), seguro(s[t].join(", "))]);
    });
  }
  hoja.clearContents();
  hoja.getRange(1, 1, sal.length, 4).setValues(sal);
  hoja.getRange(1, 1, 1, 4).setFontWeight("bold");
}
function clave(n) { return String(n).trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
/* Evita que un texto que empieza por = se ejecute como fórmula */
function seguro(t) { t = String(t == null ? "" : t).slice(0, 20000); return /^[=+\-@]/.test(t) ? "'" + t : t; }
function responde(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
