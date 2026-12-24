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

  /* ---- Pasos de una categoría: título, finalistas y, por cada posición, cifras y frases ---- */
  const niveles = c => datos.categorias[c.id];
  const pasos = c => {
    const p = [{ tipo: "titulo" }, { tipo: "finalistas" }];
    for (let i = niveles(c).length - 1; i >= 0; i--) p.push({ tipo: "cifras", i }, { tipo: "frases", i });
    return p;
  };
  const cosa = (c, n) => c.personas ? (n === 1 ? "persona" : "personas") : c.id === "duendes" ? (n === 1 ? "imagen" : "imágenes") : c.id === "inventada" ? (n === 1 ? "palabra" : "palabras") : (n === 1 ? "frase" : "frases");
  const votos = n => `${n} ${n === 1 ? "voto" : "votos"}`;
  const tarjeta = (c, v) => `<article class="papeleta">${c.personas ? dentroPersona(c.personas.find(p => p.n === v)) : dentroFrase(c, c.f.find(r => r.split(":")[0] === v))}</article>`;
  /* En el orden de la votación, para no dar pistas de quién gana */
  const finalistas = c => {
    const s = new Set(niveles(c).flatMap(n => n.frases));
    return (c.personas ? c.personas.map(p => p.n) : c.f.map(r => r.split(":")[0])).filter(k => s.has(k));
  };
  const etiqueta = (c, sig) => {
    if (!sig) return cat === CATEGORIAS.length - 1 ? "Terminar la gala" : "Siguiente categoría";
    if (sig.tipo === "finalistas") return "Ver finalistas";
    if (sig.tipo === "cifras") return POSICION[sig.i];
    return sig.i ? "Descubrir" : "Y el premio es para…";
  };

  function escena(c) {
    const p = pasos(c)[paso], n = niveles(c)[p.i];
    if (p.tipo === "titulo") return `<div class="g-titulo"><div><h1 tabindex="-1">${esc(c.t)}</h1><p>${descripcion(c)}</p></div>${jurado(c)}</div>`;
    if (p.tipo === "finalistas") { const f = finalistas(c); return `<h1 class="g-cabeza" tabindex="-1">${f.length} ${cosa(c, f.length)} en el podio</h1><div class="g-hueco"><div class="g-podio">${f.map(v => tarjeta(c, v)).join("")}</div></div>`; }
    const varias = n.frases.length > 1;
    if (p.tipo === "cifras") return `<div class="g-cifras"><h1 tabindex="-1">${POSICION[p.i]}</h1><div><p><b>${n.votos}</b>${n.votos === 1 ? "voto" : "votos"}${varias ? " cada una" : ""}</p><p><b>${n.frases.length}</b>${cosa(c, n.frases.length)}</p></div>${!p.i && varias ? "<p>Hay empate. El premio es compartido.</p>" : ""}</div>`;
    return `<h1 class="g-cabeza" tabindex="-1">${p.i ? POSICION[p.i] : varias ? "Premio compartido" : "Primera posición"}, ${votos(n.votos)}${varias ? " cada una" : ""}</h1><div class="g-hueco"><div class="g-podio g-sale">${n.frases.map(v => tarjeta(c, v)).join("")}</div></div>${p.i ? "" : papelillos()}`;
  }

  function pinta() {
    memoria.guarda();
    const c = CATEGORIAS[cat]; let dentro, sigue, premio = false;
    if (cat < 0) {
      fondo("--amarillo"); sigue = "Empezar la gala";
      dentro = `<div class="g-titulo"><div><h1 tabindex="-1">Gala de las Frases Míticas 2026</h1><p>${CATEGORIAS.length} premios, ${datos.votantes} votantes y ninguna devolución.</p></div>${besugo}</div>`;
    } else if (!c) {
      fondo("--rosa"); sigue = "";
      dentro = `<div class="g-titulo"><div><h1 tabindex="-1">Fin de la gala</h1><p>Gracias por votar, y por decir estas cosas en voz alta. Nos vemos en 2027.</p></div>${besugo}</div>${papelillos()}`;
    } else {
      const p = pasos(c); paso = Math.min(paso, p.length - 1);
      fondo(FONDOS[cat % 4]); sigue = etiqueta(c, p[paso + 1]); premio = p[paso].tipo === "frases" && p[paso].i === 0;
      dentro = escena(c);
    }
    app.innerHTML = `<main class="gala${premio ? " g-premio" : ""}"><section class="g-escena">${dentro}</section>
      <footer class="g-mandos"><button type="button" class="boton flojo" data-g="atras"${cat < 0 ? " disabled" : ""}>Atrás</button>
      <select data-g-cat aria-label="Ir a una categoría"><option value="-1">Portada</option>${CATEGORIAS.map((x, i) => `<option value="${i}"${i === cat ? " selected" : ""}>${i + 1} de ${CATEGORIAS.length}: ${esc(x.t)}</option>`).join("")}<option value="${CATEGORIAS.length}"${cat === CATEGORIAS.length ? " selected" : ""}>Final</option></select>
      <button type="button" class="enlace" data-g="pantalla">Pantalla completa</button><button type="button" class="enlace" data-g="salir">Salir</button>
      ${sigue ? `<button type="button" class="boton" data-g="sigue">${esc(sigue)}</button>` : ""}</footer></main>`;
    scrollTo(0, 0);
    ($('[data-g="sigue"]', app) || $("h1", app)).focus({ preventScroll: true });
    encaja();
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
    if (d > 0) {
      if (cat >= CATEGORIAS.length) return;
      if (cat < 0 || paso >= pasos(CATEGORIAS[cat]).length - 1) { cat++; paso = 0; } else paso++;
    } else {
      if (cat < 0) return;
      if (paso > 0 && CATEGORIAS[cat]) paso--; else { cat--; paso = cat >= 0 ? pasos(CATEGORIAS[cat]).length - 1 : 0; }
    }
    pinta();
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
    try { datos = await descifra($("#g-nombre").value, $("#g-clave").value.trim()); if (!activa()) return; cat = -1; paso = 0; pinta(); }
    catch { b.disabled = false; b.textContent = "Entrar a la Gala"; err.textContent = "El nombre o la contraseña no coinciden. Revísalos y prueba otra vez."; $("#g-clave").select(); }
  });
  document.addEventListener("click", ev => {
    const d = ev.target.closest("[data-g]")?.dataset.g; if (!d) return;
    if (d === "sigue") avanza(1);
    else if (d === "atras") avanza(-1);
    else if (d === "pantalla") document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
    else if (d === "salir") { datos = null; memoria.borra(); if (document.fullscreenElement) document.exitFullscreen(); location.hash = ""; }
  });
  document.addEventListener("change", ev => { if (ev.target.matches("[data-g-cat]")) { cat = +ev.target.value; paso = 0; pinta(); } });
  document.addEventListener("keydown", ev => {
    if (!activa() || !datos || ev.repeat || ev.ctrlKey || ev.altKey || ev.metaKey || $("#visor").open || ev.target.matches("select,input")) return;
    if (ev.key === "ArrowRight" || ev.key === "PageDown") { ev.preventDefault(); avanza(1); }
    if (ev.key === "ArrowLeft" || ev.key === "PageUp") { ev.preventDefault(); avanza(-1); }
  });
  let espera; addEventListener("resize", () => { clearTimeout(espera); espera = setTimeout(() => activa() && datos && encaja(), 150); });

  return { abre() { const m = memoria.lee(); if (!datos && m?.datos) ({ datos, cat, paso } = m); datos ? pinta() : puerta(); } };
};
