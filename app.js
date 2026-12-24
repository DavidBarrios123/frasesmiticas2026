(() => {
  const $ = (s, d = document) => d.querySelector(s), app = $("#app");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  const clave = n => n.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const lee = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const guarda = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

  const TODAS_2026 = Object.keys(FRASES).filter(k => !FRASES[k].y);
  for (const c of CATEGORIAS) { if (c.otrosAnios) c.f = Object.keys(FRASES).filter(k => FRASES[k].y); }
  const FONDOS = ["--amarillo", "--rosa", "--verde", "--cielo"];
  const COLORES = ["#ffd21f", "#ff86ae", "#4fd3a0", "#7cc8ff", "#ffab5e", "#c5b1ff"];
  const APOSTILLAS = [
    "Apuntado. No hay devoluciones.", "Mira, yo habría votado lo mismo. Y soy un pez.",
    "Voto válido, aunque preocupante.", "Tu madre no se puede enterar de esto.",
    "El notario se ha ido a por tabaco, pero cuenta.", "Eso está hecho. Glub.",
    "Con ese criterio, normal que te hayan invitado.", "Me lo guardo en la agalla.",
    "Sellado. Huele un poco a pescado, perdona.", "Buen gusto no es, pero es gusto.",
  ];
  const SALUDOS = {
    besugos: "Esta categoría la presento yo, por alusiones.", violencia: "Aparta a los niños. Y a los peces.",
    negro: "Yo aquí no estoy. No he leído nada.", chanchullo: "Dani no ha podido hackear esta votación. Creo.",
    duendes: "Haz clic en la foto para verla en grande.", apariciones: "Nadie quiere ganar esto. Alguien lo hará.",
    externos: "Que nadie les pase el enlace.", respuesta: "Mira solo lo subrayado.",
    desubicado: "No preguntes. No hay contexto.", dislexia: "Vota con ciudado.",
    inventada: "La Academia nos ha bloqueado.", otros: "Yo por entonces era un alevín.",
  };

  let e = lee("gala-borrador", null) || { nombre: "", votos: {}, paso: 0 };
  let vista = e.nombre ? "votar" : "inicio", apostilla = 0;
  /* Con el nombre Prueba1 no se vota: se marcan todas las frases que se quedan en la gala. */
  const elige = () => clave(e.nombre) === "prueba1";
  const tope = c => elige() ? Infinity : c.max || 1;
  const marcadas = id => [].concat(e.votos[id] || []);
  const recuerda = () => { guarda("gala-borrador", e); if (elige()) guarda("gala-seleccion", e.votos); };
  function limpia() {
    for (const c of CATEGORIAS) {
      const v = marcadas(c.id).filter(k => valido(c, k));
      if (!v.length || (!elige() && v.length > tope(c))) delete e.votos[c.id]; else e.votos[c.id] = v;
    }
  }
  const textoSeleccion = () => "SELECCIÓN DE PRUEBA1\n" + CATEGORIAS.map(c => `${c.id}: ${marcadas(c.id).join(", ") || "(nada marcado)"}`).join("\n");

  /* ---- Pintar frases ---- */
  const cara = n => {
    const f = ICONOS[n];
    if (f) return `<img class="cara" src="Personas/${esc(encodeURIComponent(f))}" alt="">`;
    const c = COLORES[[...n].reduce((a, x) => a + x.codePointAt(0), 0) % COLORES.length];
    return `<span class="cara" style="--c:${c}" aria-hidden="true">${esc([...n][0] || "?")}</span>`;
  };
  const lineas = f => f.l || [];
  const esSuelta = f => lineas(f).length === 1 && !lineas(f)[0][2];
  const cuerpo = (f, juzgada) => {
    let h = f.y ? `<span class="anio">${esc(f.y)}</span>` : "";
    if (f.c) h += lineas(f).length || f.img ? `<p class="ctx">${esc(f.c)}</p>` : `<p class="suelta">${esc(f.c)}</p>`;
    if (esSuelta(f)) {
      const [q, t] = f.l[0];
      h += `<p class="suelta">"${esc(t)}"${q ? ` <span class="quien">- ${ICONOS[q] ? cara(q) + " " : ""}${esc(q)}</span>` : ""}</p>`;
    } else if (lineas(f).length) {
      h += `<ul class="charla">` + f.l.map(([q, t, a], i) => q === null ? `<li class="medio">${esc(t)}</li>`
        : `<li>${cara(q)}<div><b>${esc(q)}</b>${a ? ` (${esc(a)})` : ""}: ${i === juzgada ? "<mark>" : ""}"${esc(t)}"${i === juzgada ? "</mark>" : ""}</div></li>`).join("") + `</ul>`;
    }
    if (f.n) h += `<p class="nota">${esc(f.n)}</p>`;
    if (f.img) h += `<button type="button" class="foto" data-foto="${esc(f.img)}" aria-label="Ver la imagen en grande"><img loading="lazy" src="ImagenesFrasesMiticas/${esc(f.img)}" alt="${esc(f.alt || f.c || lineas(f)[0]?.[1] || "Captura del server")}"></button>`;
    return h;
  };
  /* Texto plano de una frase, para el repaso y para la hoja de votos */
  const plano = k => {
    const f = FRASES[k];
    if (!f) return k;
    if (esSuelta(f)) return `"${f.l[0][1]}"${f.l[0][0] ? " - " + f.l[0][0] : ""}`;
    if (!lineas(f).length) return f.c || "Imagen: " + (f.alt || f.img);
    return f.l.map(([q, t]) => q === null ? `(${t})` : `${q}: "${t}"`).join(" / ");
  };
  const textoVoto = (c, v) => {
    if (c.personas) return v;
    const [k, x] = (c.f.find(r => r.split(":")[0] === v) || v).split(":");
    if (c.id === "respuesta") { const l = FRASES[k].l[x]; return `"${l[1]}" - ${l[0]}`; }
    return c.id === "inventada" ? `${x} (${FRASES[k].l[0][0]})` : plano(k);
  };
  const valido = (c, v) => c.personas ? c.personas.some(p => p.n === v) : c.f.some(r => r.split(":")[0] === v);

  const papeleta = (c, v, dentro, busca = "") =>
    `<label class="papeleta"${busca ? ` data-busca="${esc(busca)}"` : ""}><input type="${tope(c) > 1 ? "checkbox" : "radio"}" name="voto" value="${esc(v)}"${marcadas(c.id).includes(v) ? " checked" : ""}>${dentro}<span class="sello" aria-hidden="true">${elige() ? "Se queda" : "Votado"}</span></label>`;
  const dentroFrase = (c, r) => {
    const [k, x] = r.split(":");
    return (c.id === "inventada" ? `<p class="palabra">${esc(x)}</p>` : "") + cuerpo(FRASES[k], c.id === "respuesta" ? +x : -1);
  };
  const papeletaFrase = (c, r) => {
    const k = r.split(":")[0], f = FRASES[k];
    return papeleta(c, k, dentroFrase(c, r), c.todas ? clave([f.c, ...lineas(f).flat(), f.n].join(" ")) : "");
  };
  const nombres = p => p.nombres || [p.n];
  const cuenta = p => TODAS_2026.filter(k => lineas(FRASES[k]).some(l => (l[0] || "").split(/, | y /).some(q => nombres(p).includes(q)))).length;

  const dentroPersona = p => `<div class="persona">${cara(nombres(p)[0])}<div><h3>${esc(p.n)}</h3>Sale en ${cuenta(p)} frases</div></div>` + p.f.map(k => `<p class="estrella">"${esc(FRASES[k].l.find(l => nombres(p).includes(l[0]))[1])}"</p>`).join("");

  const besugo = `<svg class="besugo" viewBox="0 0 240 340" aria-hidden="true"><use href="#besugo"/></svg>`;
  const fondo = v => document.documentElement.style.setProperty("--fondo", `var(${v})`);

  const descripcion = c => esc(c.d).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  const jurado = c => `<div class="jurado"><output${c.id === "cine" ? ' class="cine"' : ""}>${c.id === "cine" ? '<img src="ImagenesFrasesMiticas/cine-rumano.jpg" alt="Un señor en un sillón con las manos en alto y el texto: Cine Rumano">' : esc(SALUDOS[c.id] || "Elige una.")}</output>${besugo}</div>`;
  const papelillos = () => Array.from({ length: 36 }, (_, i) => `<i class="papelillo" style="left:${(i * 37) % 100}%;background:${COLORES[i % 6]};animation-delay:${(i % 9) * .13}s"></i>`).join("");

  /* ---- Vistas ---- */
  const programa = () => {
    const b = (i, t, m, act) => `<li><button type="button" data-ir="${i}"${act ? ' aria-current="true"' : ""}><span>${m ? "✓" : ""}</span>${esc(t)}${m ? '<span class="oculto">, votada</span>' : ""}</button></li>`;
    return `<nav class="programa" aria-label="Categorías"><p>${elige() ? "Eligiendo frases como" : "Vota"} <b>${esc(e.nombre)}</b></p><ol>${CATEGORIAS.map((c, i) => b(i, c.t, e.votos[c.id], vista === "votar" && i === e.paso)).join("")}</ol>
      <ul class="aparte">${b("repaso", (elige() ? "Ver mi selección" : "Repasar y enviar"), 0, vista === "repaso")}<li><a href="#gala"><span></span>Gala</a></li></ul></nav>`;
  };
  const salto = () => `<select class="salto" aria-label="Ir a otra categoría">${CATEGORIAS.map((c, i) => `<option value="${i}"${vista === "votar" && i === e.paso ? " selected" : ""}>${e.votos[c.id] ? "✓ " : ""}${esc(c.t)}</option>`).join("")}<option value="repaso"${vista === "repaso" ? " selected" : ""}>${elige() ? "Ver mi selección" : "Repasar y enviar"}</option><option value="gala">Gala</option></select>`;
  const mesa = (dentro, barra = "") => `<div class="mesa">${programa()}<main class="sala">${salto()}${dentro}</main></div>${barra ? `<div class="barra">${barra}</div>` : ""}`;

  const vistas = {
    inicio() {
      fondo("--amarillo");
      return `<main class="cartel"><div><h1 tabindex="-1"><span class="chico">Gala de las</span><span>Frases</span><span>Míticas</span><span>2026</span></h1>
        <p class="lema">Trece premios, cero dignidad y un besugo de jurado.</p>
        <form class="entrada"><label for="nombre">¿Quién vota?</label><div><input id="nombre" name="nombre" maxlength="40" autocomplete="nickname" required placeholder="Tu nombre" value="${esc(e.nombre)}"><button class="boton">Entrar a votar</button></div><p class="error" role="alert"></p></form><a class="enlace" href="#gala">Ir a la Gala</a></div>${besugo}</main>`;
    },
    votar() {
      const c = CATEGORIAS[e.paso]; fondo(FONDOS[e.paso % 4]);
      let h;
      if (c.personas) h = `<div class="papeletas">${c.personas.map(p => papeleta(c, p.n, dentroPersona(p))).join("")}</div>`;
      else {
        const grupo = l => `<div class="papeletas">${l.map(r => papeletaFrase(c, r)).join("")}</div>`;
        if (c.otrosAnios) {
          const anios = [...new Set(c.f.map(k => FRASES[k].y))].sort((a, b) => (+b || 0) - (+a || 0));
          h = anios.map(a => `<h2 class="grupo">${esc(a)}</h2>` + grupo(c.f.filter(k => FRASES[k].y === a))).join("");
        } else h = (c.todas ? `<div class="buscar"><label for="busca">Buscar entre las ${c.f.length}</label><input id="busca" type="search" placeholder="Una palabra o una persona"><span role="status"></span></div>` : "") + grupo(c.f);
      }
      return mesa(`<header class="cabecera"><div><h1 tabindex="-1">${esc(c.t)}</h1><p>${descripcion(c)}</p>${elige() ? '<p><b>Marca todas las que se quedan. Las demás se quitarán de esta categoría.</b></p>' : c.max > 1 ? `<p><b>Puedes votar hasta ${c.max} frases distintas.</b></p>` : ""}</div>${jurado(c)}</header><fieldset><legend class="oculto">${esc(c.t)}</legend>${h}</fieldset>`,
        `<button type="button" class="boton flojo" data-ir="${e.paso - 1}"${e.paso ? "" : ' style="visibility:hidden"'}>Anterior</button><b class="tope" role="status"></b><button type="button" class="boton" id="sigue" data-ir="${e.paso + 1}">${textoSigue()}</button>`);
    },
    repaso() {
      fondo("--amarillo");
      if (elige()) return mesa(`<header class="cabecera"><div><h1 tabindex="-1">Tu selección</h1><p>Copia este texto y pégaselo a Claude en el chat para dejar solo estas frases. Esto no cuenta como voto.</p></div></header>
        <ol class="repaso">${CATEGORIAS.map((c, i) => { const m = marcadas(c.id); return `<li><b>${esc(c.t)}</b><span${m.length ? "" : ' class="vacio"'}>${m.length ? `Se quedan ${m.length} de ${(c.personas || c.f).length}` : "Nada marcado"}</span><button type="button" class="enlace" data-ir="${i}">Cambiar<span class="oculto"> ${esc(c.t)}</span></button></li>`; }).join("")}</ol>
        <label class="grupo" for="texto" style="display:block">Texto para copiar</label><textarea id="texto" readonly rows="10">${esc(textoSeleccion())}</textarea>
        <div class="acciones"><button type="button" class="boton" data-copiar>Copiar mi selección</button><button type="button" class="enlace" data-salir>Entrar con otro nombre</button><span role="status"></span></div>`);
      const n = CATEGORIAS.filter(c => e.votos[c.id]).length;
      return mesa(`<header class="cabecera"><div><h1 tabindex="-1">Repasa tus votos</h1><p>${n === CATEGORIAS.length ? "Has votado en todo. Qué compromiso." : `Has votado en ${n} de ${CATEGORIAS.length}. Puedes enviarlo así o completar lo que falta.`}</p></div></header>
        <ol class="repaso">${CATEGORIAS.map((c, i) => `<li><b>${esc(c.t)}${c.max > 1 ? ` (${marcadas(c.id).length} de ${c.max})` : ""}</b><span${e.votos[c.id] ? "" : ' class="vacio"'}>${e.votos[c.id] ? marcadas(c.id).map(v => esc(textoVoto(c, v))).join("<br>") : "Sin votar"}</span><button type="button" class="enlace" data-ir="${i}">${e.votos[c.id] ? "Cambiar" : "Votar"}<span class="oculto"> ${esc(c.t)}</span></button></li>`).join("")}</ol>
        <div class="acciones"><button type="button" class="boton" data-enviar${n ? "" : " disabled"}>Enviar mis votos</button><button type="button" class="enlace" data-salir>No soy ${esc(e.nombre)}</button></div><p class="error" role="alert"></p>`);
    },
    fin() {
      fondo("--rosa");
      return `<main class="fin">${besugo}<div><h1 tabindex="-1">Votado, ${esc(e.nombre)}</h1><p>${URL_VOTOS ? "Tus votos ya están en la urna. Si cambias de opinión, vuelve a votar con el mismo nombre y se sustituyen." : "Tus votos están guardados en este navegador. Si te lo ha pedido quien organiza, descárgalos y pásale el archivo."}</p>
        <div class="acciones">${URL_VOTOS ? "" : '<button type="button" class="boton" data-bajar>Descargar mis votos</button>'}<button type="button" class="boton flojo" data-ir="repaso">Cambiar mis votos</button><button type="button" class="boton flojo" data-salir>Que vote otra persona</button></div></div>
        ${papelillos()}</main>`;
    },
    /* Página del organizador: index.html#votos */
    recuento() {
      fondo("--verde");
      const v = Object.values(lee("gala-votos", {}));
      return `<main class="recuento"><h1 tabindex="-1">Recuento</h1>${URL_VOTOS ? '<p class="aviso">Los votos de todos están en tu hoja de Google, en las pestañas Votos y Recuento. Aquí solo salen los hechos desde este navegador.</p>' : ""}
        <p class="aviso">${v.length ? `${v.length === 1 ? "Ha votado" : "Han votado"} desde este navegador: ${esc(v.map(x => x.nombre).join(", "))}` : "Todavía no ha votado nadie desde este navegador."}</p>
        ${v.length ? CATEGORIAS.map(c => { const s = {}; v.forEach(x => { for (const o of [].concat(x.votos[c.t] || [])) s[o] = (s[o] || 0) + 1; }); const r = Object.entries(s).sort((a, b) => b[1] - a[1]); return `<section><h3>${esc(c.t)}</h3><ol>${r.map(([t, n]) => `<li><b>${n}</b><span>${esc(t)}</span></li>`).join("") || "<li>Sin votos</li>"}</ol></section>`; }).join("") : ""}
        <div class="acciones">${v.length ? '<button type="button" class="boton" data-csv>Descargar todos los votos</button>' : ""}<a class="boton flojo" href="#">Volver a la gala</a></div></main>`;
    },
  };
  const textoSigue = () => { const v = e.votos[CATEGORIAS[e.paso].id], u = e.paso === CATEGORIAS.length - 1; if (elige()) return `${marcadas(CATEGORIAS[e.paso].id).length} marcadas. ${u ? "Ver mi selección" : "Siguiente"}`; const c = CATEGORIAS[e.paso]; return !v ? "Paso de esta" : c.max > 1 ? `${v.length} de ${c.max}. ${u ? "Repasar mis votos" : "Siguiente"}` : u ? "Repasar mis votos" : "Siguiente"; };

  function pinta(foco = true) {
    app.innerHTML = vistas[vista]();
    if (foco) { scrollTo(0, 0); if (vista !== "inicio") $("h1", app)?.focus({ preventScroll: true }); }
  }
  function ir(d) {
    if (d === "gala") { location.hash = "#gala"; return; }
    if (d === "repaso") vista = d;
    else { const i = +d; if (i >= CATEGORIAS.length) vista = "repaso"; else { vista = "votar"; e.paso = Math.max(0, i); } }
    recuerda(); pinta();
  }

  /* ---- Guardar ---- */
  const registro = () => ({ nombre: e.nombre, fecha: new Date().toISOString(), votos: Object.fromEntries(CATEGORIAS.filter(c => e.votos[c.id]).map(c => [c.t, marcadas(c.id).map(v => textoVoto(c, v))])) });
  async function enviar(b) {
    const r = registro(), err = $(".error", app); err.textContent = ""; b.disabled = true; b.textContent = "Enviando…";
    const todos = lee("gala-votos", {}); todos[clave(e.nombre)] = { ...r, claves: e.votos };
    const local = guarda("gala-votos", todos);
    try {
      if (URL_VOTOS) {
        const p = await fetch(URL_VOTOS, { method: "POST", body: JSON.stringify({ ...r, categorias: CATEGORIAS.map(c => c.t) }) });
        const j = await p.json(); if (!j.ok) throw Error(j.error);
      } else if (!local) throw Error("sin sitio");
      vista = "fin"; pinta();
    } catch (x) {
      console.error(x); b.disabled = false; b.textContent = "Enviar mis votos";
      err.textContent = URL_VOTOS ? "Los votos no han llegado a la urna. Comprueba la conexión y vuelve a pulsar Enviar: no se ha borrado nada." : "Este navegador no deja guardar datos. Sal del modo incógnito o prueba con otro navegador.";
    }
  }
  function baja(nombre, texto, tipo) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([texto], { type: tipo })); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function csv(v) {
    const q = s => { s = String(s ?? ""); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
    return "\ufeff" + [["Nombre", "Fecha", ...CATEGORIAS.map(c => c.t)], ...v.map(x => [x.nombre, x.fecha, ...CATEGORIAS.map(c => [].concat(x.votos[c.t] || []).join(" | "))])].map(f => f.map(q).join(";")).join("\r\n");
  }

  /* ---- Eventos ---- */
  document.addEventListener("submit", ev => {
    if (vista === "gala") return;
    ev.preventDefault(); const n = $("#nombre").value.trim();
    if (!n) { $(".error").textContent = "Escribe tu nombre para entrar."; return; }
    const antes = lee("gala-votos", {})[clave(n)];
    if (clave(n) !== clave(e.nombre)) e = { nombre: n, votos: antes?.claves || {}, paso: 0 }; else e.nombre = n;
    if (elige()) { const g = lee("gala-seleccion", null); if (g) e.votos = g; }
    limpia();
    ir(e.paso);
  });
  document.addEventListener("click", ev => {
    const b = ev.target.closest("button"); if (!b) return; const d = b.dataset;
    if (d.ir !== undefined) ir(d.ir);
    else if ("enviar" in d) enviar(b);
    else if ("copiar" in d) {
      const t = $("#texto"), listo = ok => $(".acciones [role=status]").textContent = ok ? "Copiado. Pégalo en el chat." : "No se ha podido copiar solo. El texto está seleccionado: pulsa Ctrl+C.";
      t.select(); let ok = false; try { ok = document.execCommand("copy"); } catch {}
      listo(ok);
    }
    else if ("salir" in d) { e = { nombre: "", votos: {}, paso: 0 }; recuerda(); vista = "inicio"; pinta(); }
    else if ("bajar" in d) baja(`votos ${clave(e.nombre).replace(/[^a-z0-9 _-]/g, "") || "gala"}.csv`, csv([registro()]), "text/csv");
    else if ("csv" in d) baja("votos gala 2026.csv", csv(Object.values(lee("gala-votos", {}))), "text/csv");
    else if (d.foto) { ev.preventDefault(); const v = $("#visor"); $("img", v).src = "ImagenesFrasesMiticas/" + d.foto; v.showModal(); }
    else if ("cerrar" in d) $("#visor").close();
  });
  $("#visor").addEventListener("click", ev => { if (ev.target.id === "visor") ev.target.close(); });
  document.addEventListener("change", ev => {
    if (ev.target.matches(".salto")) return ir(ev.target.value);
    if (ev.target.name !== "voto") return;
    const c = CATEGORIAS[e.paso]; 
    const j = $(".jurado"), habla = t => { $("output", j).textContent = t; $("output", j).classList.remove("cine"); j.classList.remove("habla"); void j.offsetWidth; j.classList.add("habla"); };
    $(".tope").textContent = "";
    { const m = [...app.querySelectorAll('[name="voto"]:checked')].map(x => x.value);
      if (m.length > tope(c)) { ev.target.checked = false; $(".tope").textContent = `Máximo ${c.max}. Quita una para cambiar.`; return habla(`Ya has gastado tus ${c.max} votos. Quita uno si quieres cambiar.`); }
      if (m.length) e.votos[c.id] = m; else delete e.votos[c.id]; }
    recuerda();
    ev.target.classList.add("nuevo");
    $("#sigue").textContent = textoSigue();
    $(".programa").outerHTML = programa();
    habla(ev.target.checked ? APOSTILLAS[apostilla++ % APOSTILLAS.length] : "Voto retirado. Aquí no ha pasado nada.");
  });
  document.addEventListener("input", ev => {
    if (ev.target.id !== "busca") return; const q = clave(ev.target.value); let n = 0;
    app.querySelectorAll("[data-busca]").forEach(p => { p.hidden = !p.dataset.busca.includes(q); if (!p.hidden) n++; });
    $(".buscar span").textContent = q ? (n ? `${n} ${n === 1 ? "frase" : "frases"}` : "Nada. Prueba con otra palabra.") : "";
  });
  addEventListener("hashchange", ruta);
  function ruta() {
    if (location.hash === "#gala") { vista = "gala"; return Gala.abre(); }
    vista = location.hash === "#votos" ? "recuento" : e.nombre ? "votar" : "inicio"; pinta();
  }

  const Gala = window.creaGala({ $, app, esc, clave, fondo, FONDOS, besugo, jurado, descripcion, papelillos, dentroFrase, dentroPersona });
  limpia();
  e.paso = Math.min(e.paso, CATEGORIAS.length - 1);
  ruta();
})();
