/* La Gala: presentación de los premios, paso a paso.
   Los resultados están cifrados en gala-datos.js con el nombre y la contraseña. */
window.creaGala = ({ $, app, esc, clave, fondo, FONDOS, besugo, jurado, descripcion, papelillos, dentroFrase, dentroPersona }) => {
  const POSICION = ["Primera posición", "Segunda posición", "Tercera posición"];
  let datos = null, cat = -1, paso = 0; // cat -1 = portada, cat = nº de categorías = final

  /* La sesión dura lo que dure la pestaña: si se recarga, sigue donde estaba */
  const memoria = {
    lee() { try { return JSON.parse(sessionStorage.getItem("gala-sesion")); } catch { return null; } },
    guarda() { try { sessionStorage.setItem("gala-sesion", JSON.stringify({ datos, cat, paso })); } catch {} },
    borra() { try { sessionStorage.removeItem("gala-sesion"); } catch {} },
  };

  async function descifra(nombre, contrasena) {
    const b = t => Uint8Array.from(atob(t), c => c.charCodeAt(0)), G = GALA_CIFRADA;
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(clave(nombre) + "\n" + contrasena), "PBKDF2", false, ["deriveKey"]);
    const llave = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: b(G.sal), iterations: G.vueltas }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b(G.iv) }, llave, b(G.datos))));
  }

  /* ---- Pasos de una categoría: título y, por cada posición, cifras y frases ---- */
  const niveles = c => datos.categorias[c.id];
  const pasos = c => {
    const p = [{ tipo: "titulo" }];
    for (let i = niveles(c).length - 1; i >= 0; i--) p.push({ tipo: "cifras", i }, { tipo: "frases", i });
    return p;
  };
  const cosa = (c, n) => c.personas ? (n === 1 ? "persona" : "personas") : c.id === "duendes" ? (n === 1 ? "imagen" : "imágenes") : c.id === "inventada" ? (n === 1 ? "palabra" : "palabras") : (n === 1 ? "frase" : "frases");
  const votos = n => `${n} ${n === 1 ? "voto" : "votos"}`;
  const tarjeta = (c, v) => `<article class="papeleta">${c.personas ? dentroPersona(c.personas.find(p => p.n === v)) : dentroFrase(c, c.f.find(r => r.split(":")[0] === v))}</article>`;
  const etiqueta = (c, sig) => {
    if (!sig) return cat === CATEGORIAS.length - 1 ? "Terminar la gala" : "Siguiente categoría";
    if (sig.tipo === "cifras") return POSICION[sig.i];
    return sig.i ? "Descubrir" : "Y el premio es para…";
  };

  function escena(c) {
    const p = pasos(c)[paso], n = niveles(c)[p.i];
    if (p.tipo === "titulo") return `<div class="g-titulo"><div><h1 tabindex="-1">${esc(c.t)}</h1><p>${descripcion(c)}</p></div>${jurado(c)}</div>`;
    const varias = n.frases.length > 1;
    if (p.tipo === "cifras") return `<div class="g-cifras"><h1 tabindex="-1">${POSICION[p.i]}</h1><div><p><b data-cuenta="${n.votos}">${n.votos}</b>${n.votos === 1 ? "voto" : "votos"}${varias ? " cada una" : ""}</p><p><b data-cuenta="${n.frases.length}">${n.frases.length}</b>${cosa(c, n.frases.length)}</p></div>${!p.i && varias ? "<p>Hay empate. El premio es compartido.</p>" : ""}</div>`;
    return `<h1 class="g-cabeza" tabindex="-1">${p.i ? POSICION[p.i] : varias ? "Premio compartido" : "Primera posición"}, ${votos(n.votos)}${varias ? " cada una" : ""}</h1><div class="g-hueco"><div class="g-podio">${n.frases.map(v => tarjeta(c, v)).join("")}</div></div>`;
  }

  /* ---- Animaciones ---- */
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let anima = !quieto, turno = 0, enMarcha = false, despierta = null;
  /* Espera que se puede cortar con "Saltar" */
  let saltando = false;
  const pausa = ms => saltando || !anima ? Promise.resolve() : new Promise(ok => { const t = setTimeout(ok, ms); despierta = () => { clearTimeout(t); ok(); }; });
  function salta() { saltando = true; $(".gala", app)?.classList.add("g-ya"); despierta?.(); }

  function marco() {
    app.innerHTML = `<main class="gala"><div class="g-vista"><section class="g-escena" aria-live="polite"></section><div class="g-tapa" aria-hidden="true"></div></div>
      <footer class="g-mandos"><button type="button" class="boton flojo" data-g="atras">Atrás</button>
      <select data-g-cat aria-label="Ir a una categoría"><option value="-1">Portada</option>${CATEGORIAS.map((x, i) => `<option value="${i}">${i + 1} de ${CATEGORIAS.length}: ${esc(x.t)}</option>`).join("")}<option value="${CATEGORIAS.length}">Final</option></select>
      <button type="button" class="enlace" data-g="anima"></button><button type="button" class="enlace" data-g="pantalla">Pantalla completa</button><button type="button" class="enlace" data-g="salir">Salir</button>
      <button type="button" class="boton" data-g="sigue"></button></footer></main>`;
  }
  const esPremio = () => { const c = CATEGORIAS[cat], p = c && pasos(c)[paso]; return !!p && p.tipo === "frases" && p.i === 0; };

  /* Los mandos no se vuelven a crear en cada paso: así el botón nunca desaparece */
  function mandos() {
    const c = CATEGORIAS[cat], b = $('[data-g="sigue"]', app);
    b.textContent = enMarcha ? "Saltar animación" : cat < 0 ? "Empezar la gala" : c ? etiqueta(c, pasos(c)[paso + 1]) : "Volver a la portada";
    $('[data-g="atras"]', app).disabled = cat < 0;
    $("[data-g-cat]", app).value = cat;
    $('[data-g="anima"]', app).textContent = anima ? "Quitar animaciones" : "Poner animaciones";
    $(".gala", app).classList.toggle("g-anima", anima);
  }

  /* Pone el contenido del paso actual, sin animar */
  async function coloca() {
    const c = CATEGORIAS[cat], es = $(".g-escena", app);
    fondo(c ? FONDOS[cat % 4] : cat < 0 ? "--amarillo" : "--rosa");
    es.className = "g-escena" + (esPremio() ? " g-premio" : "");
    es.innerHTML = c ? escena(c) : cat < 0
      ? `<div class="g-titulo"><div><h1>Gala de las Frases Míticas 2026</h1><p>${CATEGORIAS.length} premios, ${datos.votantes} votantes y ninguna devolución.</p></div>${besugo}</div>`
      : `<div class="g-titulo"><div><h1>Fin de la gala</h1><p>Gracias por votar, y por decir estas cosas en voz alta. Nos vemos en 2027.</p></div>${besugo}</div>${papelillos()}`;
    await encaja();
  }
  /* Los números suben desde cero */
  function cuentaAtras() {
    app.querySelectorAll("[data-cuenta]").forEach((b, k) => {
      const n = +b.dataset.cuenta, ini = performance.now() + 350 + k * 550; b.textContent = 0;
      const f = t => { if (!b.isConnected) return; const x = saltando ? 1 : Math.min(1, Math.max(0, (t - ini) / 700)); b.textContent = Math.round(n * x); if (x < 1) requestAnimationFrame(f); };
      requestAnimationFrame(f);
    });
  }

  /* modo: "sigue" (con toda la puesta en escena), "corto" (atrás o salto de categoría) o "directo" */
  async function pinta(modo = "directo", catAntes = cat) {
    memoria.guarda();
    if (!$(".gala", app)) marco();
    const t = ++turno, sigo = () => t === turno && activa() && $(".gala", app), g = $(".gala", app), tapa = $(".g-tapa", app);
    saltando = false; g.classList.remove("g-ya"); tapa.className = "g-tapa"; tapa.innerHTML = "";
    if (modo === "directo" || !anima) { enMarcha = false; mandos(); scrollTo(0, 0); await coloca(); if (sigo()) $('[data-g="sigue"]', app).focus({ preventScroll: true }); return; }

    enMarcha = true; mandos();
    const es = $(".g-escena", app), tipo = CATEGORIAS[cat] ? pasos(CATEGORIAS[cat])[paso].tipo : "";
    if (esPremio() && modo === "sigue") {
      /* Telón: se cierra, redoble del besugo y se abre muy despacio */
      tapa.innerHTML = `<i></i><i></i><div class="g-redoble">${besugo}<p>Y el premio es para…</p></div>`;
      tapa.classList.add("g-telon", "g-cierra"); await pausa(900); if (!sigo()) return;
      await coloca(); if (!sigo()) return;
      es.classList.add("g-espera");
      await pausa(2300); if (!sigo()) return;
      tapa.classList.add("g-abre"); await pausa(1100); if (!sigo()) return;
      es.classList.remove("g-espera"); es.classList.add("g-revela");
      const partes = es.querySelectorAll(".g-podio .papeleta > *, .g-podio .charla > li");
      partes.forEach((x, k) => x.style.setProperty("--k", Math.min(k, 14)));
      await pausa(2100 + Math.min(partes.length, 14) * 380); if (!sigo()) return;
      es.insertAdjacentHTML("beforeend", papelillos());
      tapa.className = "g-tapa"; tapa.innerHTML = "";
      await pausa(500);
    } else if (cat !== catAntes) {
      /* Cambio de categoría: un barrido de color tapa la pantalla y deja la nueva */
      tapa.innerHTML = "<i></i><i></i>"; tapa.style.setProperty("--nuevo", `var(${FONDOS[Math.max(0, cat) % 4]})`);
      tapa.classList.add("g-barrido"); await pausa(620); if (!sigo()) return;
      await coloca(); if (!sigo()) return;
      es.classList.add("g-entra", "g-lento"); await pausa(1300); if (!sigo()) return;
      tapa.className = "g-tapa"; tapa.innerHTML = "";
    } else {
      /* Entre pasos: lo viejo sale por la izquierda y lo nuevo entra */
      es.classList.add(modo === "corto" ? "g-vuelve" : "g-sale"); await pausa(300); if (!sigo()) return;
      await coloca(); if (!sigo()) return;
      es.classList.add("g-entra"); if (tipo === "cifras") cuentaAtras();
      const n = es.querySelectorAll(".g-podio .papeleta"); n.forEach((x, k) => x.style.setProperty("--k", k));
      await pausa(tipo === "cifras" ? 1700 : 650 + n.length * 320);
    }
    if (!sigo()) return;
    enMarcha = false; mandos();
    if (document.activeElement === document.body) $('[data-g="sigue"]', app).focus({ preventScroll: true });
  }

  /* Busca el tamaño y las columnas con los que las tarjetas llenan la pantalla sin tener que bajar */
  async function encaja() {
    const hueco = $(".g-hueco", app), podio = $(".g-podio", app); if (!podio) return;
    const fotos = [...podio.querySelectorAll("img")]; fotos.forEach(i => i.loading = "eager");
    if (fotos.some(i => !i.complete)) {
      podio.style.visibility = "hidden";
      await Promise.race([Promise.all(fotos.map(i => i.decode().catch(() => {}))), new Promise(r => setTimeout(r, 6000))]);
    }
    await document.fonts.ready;
    if (!podio.isConnected) return;
    const n = podio.children.length, pon = (col, z) => { podio.style.columnCount = col; podio.style.maxWidth = col * 34 + "rem"; podio.style.zoom = z; };
    if (innerWidth < 820) { pon(1, 1); podio.style.visibility = ""; return; }
    let mejor = [Math.min(n, 4), .4], z = .4;
    for (let col = 1; col <= Math.min(n, 5); col++)
      for (let t = z + .05; t <= 1.9; t += .05) {
        pon(col, t);
        if (hueco.scrollHeight > hueco.clientHeight + 1 || hueco.scrollWidth > hueco.clientWidth + 1) break;
        z = t; mejor = [col, t];
      }
    pon(...mejor); podio.style.visibility = "";
  }

  function avanza(d) {
    if (enMarcha) return salta();
    const antes = cat;
    if (d > 0) {
      if (cat >= CATEGORIAS.length) { cat = -1; paso = 0; return pinta("corto", antes); }
      if (cat < 0 || paso >= pasos(CATEGORIAS[cat]).length - 1) { cat++; paso = 0; } else paso++;
    } else {
      if (cat < 0) return;
      if (paso > 0 && CATEGORIAS[cat]) paso--; else { cat--; paso = cat >= 0 ? pasos(CATEGORIAS[cat]).length - 1 : 0; }
    }
    pinta(d > 0 ? "sigue" : "corto", antes);
  }

  function puerta() {
    fondo("--cielo");
    app.innerHTML = `<main class="cartel g-puerta"><div><h1 tabindex="-1">Gala</h1><p class="lema">Aquí se dan los premios. Solo entra quien presenta.</p>
      <form class="entrada" id="g-entrada"><label for="g-nombre">Nombre</label><input id="g-nombre" autocomplete="off" required><label for="g-clave">Contraseña</label><input id="g-clave" type="password" autocomplete="off" required><button class="boton">Entrar a la Gala</button><p class="error" role="alert"></p></form>
      <a class="enlace" href="#">Volver a la votación</a></div>${besugo}</main>`;
    $("#g-nombre").focus();
  }
  const activa = () => location.hash === "#gala";

  document.addEventListener("submit", async ev => {
    if (ev.target.id !== "g-entrada") return;
    ev.preventDefault();
    const b = $("button", ev.target), err = $(".error", ev.target); err.textContent = "";
    if (!window.crypto?.subtle) { err.textContent = "Este navegador no puede abrir la Gala desde aquí. Entra con el enlace https de la web."; return; }
    b.disabled = true; b.textContent = "Comprobando…";
    try { datos = await descifra($("#g-nombre").value, $("#g-clave").value.trim()); if (!activa()) return; cat = -1; paso = 0; app.innerHTML = ""; pinta(); }
    catch { b.disabled = false; b.textContent = "Entrar a la Gala"; err.textContent = "El nombre o la contraseña no coinciden. Revísalos y prueba otra vez."; $("#g-clave").select(); }
  });
  document.addEventListener("click", ev => {
    const d = ev.target.closest("[data-g]")?.dataset.g; if (!d) return;
    if (d === "sigue") avanza(1);
    else if (d === "atras") avanza(-1);
    else if (d === "anima") { anima = !anima; if (enMarcha) salta(); mandos(); }
    else if (d === "pantalla") document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
    else if (d === "salir") { turno++; datos = null; memoria.borra(); if (document.fullscreenElement) document.exitFullscreen(); location.hash = ""; }
  });
  document.addEventListener("change", ev => { if (ev.target.matches("[data-g-cat]")) { const antes = cat; cat = +ev.target.value; paso = 0; ev.target.blur(); pinta("corto", antes); } });
  document.addEventListener("keydown", ev => {
    if (!activa() || !datos || ev.repeat || ev.ctrlKey || ev.altKey || ev.metaKey || $("#visor").open || ev.target.matches("select,input")) return;
    if (ev.key === "ArrowRight" || ev.key === "PageDown") { ev.preventDefault(); avanza(1); }
    if (ev.key === "ArrowLeft" || ev.key === "PageUp") { ev.preventDefault(); avanza(-1); }
  });
  let espera; addEventListener("resize", () => { clearTimeout(espera); espera = setTimeout(() => activa() && datos && encaja(), 150); });

  return { abre() { const m = memoria.lee(); if (!datos && m?.datos) ({ datos, cat, paso } = m); app.innerHTML = ""; datos ? pinta() : puerta(); } };
};
