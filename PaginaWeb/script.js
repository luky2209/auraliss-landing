document.addEventListener("DOMContentLoaded", function () {
  const root = document.documentElement;
  const yearSpan = document.getElementById("year");
  const header = document.getElementById("header");
  const hero = document.querySelector(".hero");
  const heroMedia = document.querySelector(".hero__media");
  const heroInner = document.querySelector(".hero__inner");
  const heroVideo = document.getElementById("heroVideo");
  const preloader = document.getElementById("preloader");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (yearSpan) {
    yearSpan.textContent = new Date().getFullYear();
  }

  if ("scrollRestoration" in window.history) {
    window.history.scrollRestoration = "manual";
  }

  /* ============================================================
     PRELOADER · VELO DE SEDA CON ENTRADA MANUAL
     Espera la interacción: rueda hacia abajo, swipe hacia arriba,
     teclado o botón "Entrar". No se abre solo.
     ============================================================ */

  const preloaderEnter = document.getElementById("preloaderEnter");
  const introTargets = Array.prototype.slice.call(
    document.querySelectorAll("header, main, footer, .chatbot")
  );
  const introListeners = [];

  let introIsOpening = false;
  let introIsDone = !preloader;
  let introTimer = null;
  let touchStartX = 0;
  let touchStartY = 0;

  function addIntroListener(target, type, handler, options) {
    target.addEventListener(type, handler, options);
    introListeners.push({ target: target, type: type, handler: handler, options: options });
  }

  function removeIntroListeners() {
    introListeners.splice(0).forEach(function (item) {
      item.target.removeEventListener(item.type, item.handler, item.options);
    });
  }

  function setIntroInert(on) {
    introTargets.forEach(function (element) {
      if (on) {
        element.inert = true;
        element.setAttribute("inert", "");
        element.setAttribute("data-auraliss-inert", "");
      } else {
        element.inert = false;
        element.removeAttribute("inert");
        element.removeAttribute("data-auraliss-inert");
      }
    });
  }

  function focusHeroTitle() {
    const title = document.getElementById("hero-title");
    const target = title || document.getElementById("inicio");
    if (!target) return;

    window.setTimeout(function () {
      if (target !== title && !target.hasAttribute("tabindex")) {
        target.setAttribute("tabindex", "-1");
      }
      target.focus({ preventScroll: true });
    }, 380);
  }

  function scrollToInitialHash() {
    const hash = window.location.hash;
    if (!hash || hash === "#") return;

    let target = null;
    try {
      target = document.querySelector(hash);
    } catch (error) {
      target = null;
    }

    if (!target) return;

    window.setTimeout(function () {
      target.scrollIntoView({ block: "start", behavior: "auto" });
    }, 60);
  }

  function finishPreloader(focusHero) {
    if (introIsDone) return;

    introIsDone = true;
    introIsOpening = false;

    if (introTimer !== null) {
      window.clearTimeout(introTimer);
      introTimer = null;
    }

    removeIntroListeners();

    if (!preloader) {
      root.classList.remove("is-loading");
      setIntroInert(false);
      return;
    }

    preloader.classList.add("is-done");
    preloader.setAttribute("aria-hidden", "true");
    root.classList.remove("is-loading");
    setIntroInert(false);

    window.setTimeout(function () {
      if (preloader.parentNode) {
        preloader.parentNode.removeChild(preloader);
      }
    }, 350);

    if (focusHero) {
      focusHeroTitle();
    }
  }

  function openIntro() {
    if (introIsOpening || introIsDone) return;

    introIsOpening = true;

    if (!preloader) {
      introIsDone = true;
      root.classList.remove("is-loading");
      root.classList.add("hero-reveal");
      setIntroInert(false);
      focusHeroTitle();
      return;
    }

    preloader.classList.add("is-opening");
    root.classList.add("hero-reveal");

    /* El scroll sigue bloqueado durante las cortinas (~1,2 s) para
       consumir el primer gesto y no saltar de sección. */
    introTimer = window.setTimeout(function () {
      introTimer = null;
      finishPreloader(true);
    }, 1200);
  }

  function handleIntroWheel(event) {
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
    const delta = event.deltaY * unit;

    if (delta <= 8) return;

    event.preventDefault();
    openIntro();
  }

  function handleIntroTouchStart(event) {
    if (!event.touches || event.touches.length !== 1) return;

    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
  }

  function handleIntroTouchMove(event) {
    if (!event.touches || event.touches.length !== 1) return;

    const touch = event.touches[0];
    const dx = touch.clientX - touchStartX;
    const dy = touch.clientY - touchStartY;
    const isVerticalDrag = Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx);

    /* En iOS el overflow:hidden no siempre alcanza: frenamos el
       desplazamiento nativo mientras el velo está visible. */
    if (isVerticalDrag && event.cancelable) {
      event.preventDefault();
    }

    if (isVerticalDrag && dy <= -28) {
      openIntro();
    }
  }

  function handleIntroKeydown(event) {
    if (event.key === "Tab") {
      event.preventDefault();
      if (preloaderEnter) {
        preloaderEnter.focus({ preventScroll: true });
      }
      return;
    }

    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const enterKeys = ["ArrowDown", "PageDown", " ", "Spacebar", "Enter"];
    if (enterKeys.indexOf(event.key) === -1) return;

    event.preventDefault();
    openIntro();
  }

  if (preloader) {
    const hasInitialHash = window.location.hash && window.location.hash !== "#";

    if (reducedMotion.matches || hasInitialHash) {
      finishPreloader(false);
      scrollToInitialHash();
    } else {
      window.scrollTo(0, 0);

      setIntroInert(true);
      root.classList.add("is-loading");

      window.requestAnimationFrame(function () {
        preloader.classList.add("is-in");
      });

      addIntroListener(window, "wheel", handleIntroWheel, { passive: false });
      addIntroListener(window, "touchstart", handleIntroTouchStart, { passive: true });
      addIntroListener(window, "touchmove", handleIntroTouchMove, { passive: false });
      addIntroListener(document, "keydown", handleIntroKeydown);

      if (preloaderEnter) {
        addIntroListener(preloaderEnter, "click", function () {
          openIntro();
        });

        window.setTimeout(function () {
          if (!introIsDone) {
            preloaderEnter.focus({ preventScroll: true });
          }
        }, 150);
      }
    }
  } else {
    root.classList.remove("is-loading");
  }

  /* El watchdog inline solo debe actuar si esta inicialización falló. */
  window.__auralissIntroReady = true;

  /* ============================================================
     VIDEO · AUTOPLAY CONTROLADO Y AHORRO DE BATERÍA
     ============================================================ */

  function syncHeroVideo() {
    if (!heroVideo) return;

    if (reducedMotion.matches) {
      heroVideo.pause();
      return;
    }

    if (document.hidden) {
      heroVideo.pause();
      return;
    }

    const playPromise = heroVideo.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(function () {
        /* El poster queda visible si el navegador bloquea el autoplay. */
      });
    }
  }

  if (heroVideo) {
    heroVideo.addEventListener("loadeddata", syncHeroVideo, { once: true });
    heroVideo.addEventListener("canplay", syncHeroVideo, { once: true });
    document.addEventListener("visibilitychange", syncHeroVideo);
    reducedMotion.addEventListener("change", syncHeroVideo);
    syncHeroVideo();
  }

  /* ============================================================
     MENÚ MÓVIL ACCESIBLE
     ============================================================ */

  const navToggle = document.getElementById("navToggle");
  const navMenu = document.getElementById("navMenu");
  let menuIsOpen = false;

  function setMenu(open, restoreFocus) {
    if (!navToggle || !navMenu) return;

    menuIsOpen = open;
    navMenu.classList.toggle("open", open);
    navToggle.classList.toggle("active", open);
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    navToggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    root.classList.toggle("menu-open", open);

    if (open) {
      const firstLink = navMenu.querySelector("a");
      if (firstLink) {
        window.setTimeout(function () {
          firstLink.focus({ preventScroll: true });
        }, 140);
      }
    } else if (restoreFocus) {
      navToggle.focus({ preventScroll: true });
    }
  }

  if (navToggle && navMenu) {
    navToggle.addEventListener("click", function () {
      setMenu(!menuIsOpen, false);
    });

    navMenu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        setMenu(false, false);
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && menuIsOpen) {
        setMenu(false, true);
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 900 && menuIsOpen) {
        setMenu(false, false);
      }
    });
  }

  /* ============================================================
     HEADER + MICRO-PARALLAX
     ============================================================ */

  let heroHeight = hero ? hero.offsetHeight : 0;
  let scrollTicking = false;

  function applyScrollEffects() {
    const scrollY = window.scrollY || window.pageYOffset || 0;

    if (header) {
      header.classList.toggle("is-scrolled", scrollY > 36);
    }

    if (!hero || !heroMedia || !heroInner) return;

    if (reducedMotion.matches) {
      heroMedia.style.transform = "";
      heroInner.style.transform = "";
      heroInner.style.opacity = "";
      return;
    }

    const limitedY = Math.min(scrollY, heroHeight);
    heroMedia.style.transform = "translate3d(0, " + (limitedY * 0.14).toFixed(2) + "px, 0)";
    heroInner.style.transform = "translate3d(0, " + (limitedY * 0.06).toFixed(2) + "px, 0)";
    heroInner.style.opacity = String(Math.max(0, 1 - limitedY / (heroHeight * 0.92)));
  }

  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;

    window.requestAnimationFrame(function () {
      applyScrollEffects();
      scrollTicking = false;
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () {
    heroHeight = hero ? hero.offsetHeight : 0;
    onScroll();
  });
  reducedMotion.addEventListener("change", onScroll);
  onScroll();

  /* ============================================================
     REVEALS AL ENTRAR EN VIEWPORT
     ============================================================ */

  const revealElements = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));

  if (!revealElements.length) {
    /* sin elementos que revelar */
  } else if (reducedMotion.matches || !("IntersectionObserver" in window)) {
    revealElements.forEach(function (element) {
      element.classList.add("is-visible");
    });
  } else {
    const revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
    );

    revealElements.forEach(function (element) {
      revealObserver.observe(element);
    });
  }
});

/* ============================================================
   ASISTENTE LISS · CHATBOT
   Asistente basado en reglas (sin servicios externos ni IA).
   Las respuestas salen de la base de conocimiento CHAT_KB.
   ============================================================ */
document.addEventListener("DOMContentLoaded", function () {
  const chatToggle = document.getElementById("chatToggle");
  const chatPanel = document.getElementById("chatPanel");
  const chatClose = document.getElementById("chatClose");
  const chatMessages = document.getElementById("chatMessages");
  const chatQuick = document.getElementById("chatQuick");
  const chatForm = document.getElementById("chatForm");
  const chatInput = document.getElementById("chatInput");

  if (!chatToggle || !chatPanel || !chatForm || !chatInput) return;

  const WA_LINK =
    "https://wa.me/5491140712708?text=" +
    encodeURIComponent("Hola Auraliss, quiero consultar por un turno");

  /* Acciones reutilizables de las respuestas */
  const accionWhatsApp = { label: "Escribir por WhatsApp", href: WA_LINK, externo: true };
  const accionPrecios = { label: "Ver precios", scroll: "#precios" };
  const accionServicios = { label: "Ver servicios", scroll: "#servicios" };
  const accionContacto = { label: "Ver contacto", scroll: "#contacto" };
  const accionGaleria = { label: "Ver galería", scroll: "#galeria" };

  /* Base de conocimiento: temas con palabras clave y respuesta.
     Nota: los valores y horarios reales se confirman por WhatsApp;
     en la página figuran como "A consultar". Las claves de búsqueda
     quedan en plural a propósito para detectar lo que escribe el
     usuario, pero las respuestas van en singular. */
  const CHAT_KB = [
    {
      claves: ["hola", "buenas", "buen dia", "buenos dias", "buenas tardes", "buenas noches", "hey", "holis", "que tal"],
      texto: "¡Hola! Soy Liss, la asistente de Auraliss. Puedo contarte sobre el tratamiento, el precio, el horario o la ubicación. ¿En qué te puedo ayudar?",
      acciones: [accionServicios, accionPrecios]
    },
    {
      claves: ["precio", "precios", "cuesta", "cuestan", "costo", "costos", "valor", "valen", "cuanto", "cuánto"],
      texto: "Cada tratamiento se cotiza a consultar:\n\n• Nutrición Express\n• Hidratación Premium\n• Reparación Intensiva\n• Brillo Total\n• Control Frizz\n• Rescate del Rubio\n• Puntas Cuidadas\n\nEl valor se confirma al evaluar tu cabello y coordinar el turno. ¿Te derivo por WhatsApp?",
      acciones: [accionPrecios, accionWhatsApp]
    },
    {
      claves: ["domicilio", "a casa", "traslado", "kilometro", "kilómetro", "km", "recargo", "llevan a"],
      texto: "¡Sí! Auraliss también se traslada a tu casa en Guernica y la zona cercana. El valor incluye un recargo por kilómetro recorrido, que se confirma al coordinar el turno.",
      acciones: [accionWhatsApp]
    },
    {
      claves: ["ubicacion", "ubicación", "donde", "dónde", "direccion", "dirección", "estan", "está", "guernica", "mapa", "zona", "llego", "llegar"],
      texto: "Estoy en Guernica, Buenos Aires, y también atiendo a domicilio en la zona cercana. Podés ver la ubicación en el mapa de la sección Contacto.",
      acciones: [accionContacto, accionWhatsApp]
    },
    {
      claves: ["horario", "horarios", "abren", "cierran", "atencion", "atención", "hora", "hacen hoy", "que hora"],
      texto: "Atiendo con turno previo: te recomiendo coordinar el día y la hora por WhatsApp así te atiendo sin esperar. ",
      acciones: [accionWhatsApp]
    },
    {
      claves: ["servicio", "servicios", "tratamiento", "tratamientos", "hidratacion", "hidratación", "nutricion", "nutrición", "reconstruccion", "reconstrucción", "frizz", "reparacion", "reparación", "brillo", "gloss", "alisado", "alisados", "peinado", "peinados", "brushing", "puntas", "rubio", "cabello teñido", "que hacen", "menú", "menu"],
      texto: "Hago tratamiento capilar personalizado:\n\n• Hidratación profunda\n• Nutrición capilar\n• Reconstrucción capilar\n• Control del frizz\n• Brillo y gloss\n• Alisado y peinado\n\nTambién: tratamiento proteico, ácido hialurónico, cuidado de cabello teñido, decolorado y rubio, y sellado de puntas. ¿Cuál te interesa?",
      acciones: [accionServicios, accionWhatsApp]
    },
    {
      claves: ["producto", "productos", "marca", "marcas", "usas", "usan", "venden", "comprar"],
      texto: "En cada tratamiento uso producto y técnica profesional, elegidos según el estado de tu cabello. Si querés una recomendación personalizada, contanos tu caso por WhatsApp. ",
      acciones: [accionWhatsApp]
    },
    {
      claves: ["promo", "promos", "promocion", "promoción", "combo", "combos", "descuento", "oferta", "ofertas"],
      texto: "¡Sí! Elegí tu combo: Nutrición Express, Hidratación Premium, Reparación Intensiva, Brillo Total, Control Frizz, Rescate del Rubio o Puntas Cuidadas. El valor varía según el tratamiento y se confirma al coordinar.",
      acciones: [accionPrecios, accionWhatsApp]
    },
    {
      claves: ["turno", "turnos", "reservar", "reserva", "cita", "agendar", "contacto", "whatsapp", "instagram", "escribir", "llamar", "telefono", "teléfono"],
      texto: "Para reservar tu turno, la vía más rápida es WhatsApp: 11 4071-2708. También me encontrás en Instagram @aura_liss2026. ¡Escribime!",
      acciones: [accionWhatsApp, accionContacto]
    },
    {
      claves: ["natalia", "quien sos", "quién sos", "quien es", "quién es", "sobre mi", "sobre mí", "sos un bot", "bot", "inteligencia artificial", "humana", "ia"],
      texto: "Soy Liss, la asistente virtual de Auraliss. Detrás de cada tratamiento está Natalia Guerrieri, especialista en cuidado capilar con evaluación personalizada de cada cabello.",
      acciones: [accionContacto, accionWhatsApp]
    },
    {
      claves: ["galeria", "galería", "fotos", "trabajos", "antes y despues", "antes y después", "resultados"],
      texto: "Ya está la galería de antes y después: cada foto muestra el antes y el después de un tratamiento real. También hay novedades en mi Instagram @aura_liss2026.",
      acciones: [accionGaleria, { label: "Ver Instagram", href: "https://www.instagram.com/aura_liss2026/", externo: true }]
    },
    {
      claves: ["gracias", "gracias!", "genial", "perfecto", "buenisimo", "buenísimo", "excelente", "muy bien"],
      texto: "¡A vos por escribir! Si surge algo más, acá estoy. Para coordinar tu turno, WhatsApp es lo más rápido.",
      acciones: [accionWhatsApp]
    },
    {
      claves: ["chau", "adios", "adiós", "hasta luego", "bye", "nos vemos"],
      texto: "¡Hasta luego! Cuando quieras reservar tu turno, acá estoy para ayudarte."
    }
  ];

  const RESPUESTA_FALLBACK = {
    texto: "Perdón, con eso todavía no puedo ayudarte. Puedo contarte sobre el tratamiento, el precio, el horario o la ubicación. ¿O preferís que te derive directo por WhatsApp?",
    acciones: [accionServicios, accionPrecios, accionWhatsApp]
  };

  const RESPUESTAS_RAPIDAS = [
    { label: "Tratamiento", texto: "¿Qué tratamiento hacés?" },
    { label: "Precio", texto: "¿Cuánto cuesta?" },
    { label: "Ubicación", texto: "¿Dónde estás?" },
    { label: "Horario", texto: "¿Qué horario tenés?" },
    { label: "Reservar", texto: "Quiero reservar un turno" }
  ];

  /* ---------- Utilidades ---------- */

  function normalizar(texto) {
    return texto
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
  }

  function coincideClave(texto, clave) {
    const buscada = normalizar(clave);

    /* Las claves de una o dos letras (por ejemplo "ia" o "km") solo
       cuentan como palabra completa para evitar falsos positivos. */
    if (buscada.length <= 2) {
      return new RegExp("(^|[^a-z0-9])" + buscada + "([^a-z0-9]|$)").test(texto);
    }

    return texto.indexOf(buscada) !== -1;
  }

  function buscarTema(consulta) {
    const texto = normalizar(consulta);
    let mejorTema = null;
    let mejorPuntaje = 0;

    CHAT_KB.forEach(function (tema) {
      let puntaje = 0;
      tema.claves.forEach(function (clave) {
        if (coincideClave(texto, clave)) puntaje++;
      });
      if (puntaje > mejorPuntaje) {
        mejorPuntaje = puntaje;
        mejorTema = tema;
      }
    });

    return mejorTema || RESPUESTA_FALLBACK;
  }

  function agregarMensaje(role, texto) {
    const burbuja = document.createElement("div");
    burbuja.className = "chat-msg chat-msg--" + role;
    burbuja.textContent = texto; // textContent evita inyección de HTML
    chatMessages.appendChild(burbuja);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return burbuja;
  }

  function agregarAcciones(tema) {
    if (!tema.acciones || !tema.acciones.length) return;

    const fila = document.createElement("div");
    fila.className = "chat-msg-actions";

    tema.acciones.forEach(function (accion) {
      let elemento;
      if (accion.externo) {
        elemento = document.createElement("a");
        elemento.href = accion.href;
        elemento.target = "_blank";
        elemento.rel = "noopener";
      } else {
        elemento = document.createElement("button");
        elemento.type = "button";
        elemento.addEventListener("click", function () {
          const destino = document.querySelector(accion.scroll);
          if (destino) {
            cerrarChat(false);
            destino.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        });
      }
      elemento.className = "chat-action" + (accion.externo ? " chat-action--wa" : "");
      elemento.textContent = accion.label;
      fila.appendChild(elemento);
    });

    chatMessages.appendChild(fila);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function crearIndicadorTyping() {
    const indicador = document.createElement("div");
    indicador.className = "chat-typing";
    indicador.setAttribute("aria-label", "Liss está escribiendo");
    indicador.innerHTML = "<span></span><span></span><span></span>";
    return indicador;
  }

  function quitarNodo(nodo) {
    if (nodo && nodo.parentNode) {
      nodo.parentNode.removeChild(nodo);
    }
  }

  function mostrarRespuesta(consulta) {
    const indicador = crearIndicadorTyping();
    chatMessages.appendChild(indicador);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    window.setTimeout(function () {
      try {
        quitarNodo(indicador);
        const tema = buscarTema(consulta);
        agregarMensaje("bot", tema.texto);
        agregarAcciones(tema);
      } catch (error) {
        quitarNodo(indicador);
        agregarMensaje("bot", RESPUESTA_FALLBACK.texto);
        agregarAcciones(RESPUESTA_FALLBACK);
      }
    }, 500);
  }

  /* ---------- Apertura / cierre ---------- */

  let chatInicializado = false;

  function abrirChat() {
    chatPanel.hidden = false;
    chatToggle.setAttribute("aria-expanded", "true");
    chatToggle.setAttribute("aria-label", "Cerrar chat con Liss");

    if (!chatInicializado) {
      chatInicializado = true;
      agregarMensaje("bot", "¡Hola! Soy Liss, la asistente de Auraliss. ¿En qué te puedo ayudar?");
      agregarAcciones({ acciones: [accionServicios, accionPrecios] });

      RESPUESTAS_RAPIDAS.forEach(function (rapida) {
        const pill = document.createElement("button");
        pill.type = "button";
        pill.className = "chat-pill";
        pill.textContent = rapida.label;
        pill.addEventListener("click", function () {
          agregarMensaje("user", rapida.texto);
          mostrarRespuesta(rapida.texto);
        });
        chatQuick.appendChild(pill);
      });
    }

    chatInput.focus();
  }

  function cerrarChat(devolverFoco) {
    chatPanel.hidden = true;
    chatToggle.setAttribute("aria-expanded", "false");
    chatToggle.setAttribute("aria-label", "Abrir chat con Liss");
    if (devolverFoco !== false) chatToggle.focus();
  }

  chatToggle.addEventListener("click", function () {
    if (chatPanel.hidden) abrirChat();
    else cerrarChat();
  });

  chatClose.addEventListener("click", function () {
    cerrarChat();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !chatPanel.hidden) cerrarChat();
  });

  /* ---------- Envío de mensajes ---------- */

  chatForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const texto = chatInput.value.trim();
    if (!texto) return;
    agregarMensaje("user", texto);
    chatInput.value = "";
    mostrarRespuesta(texto);
  });
});

/* ============================================================
   GALERÍA · COMPARADOR ANTES / DESPUÉS
   Scroll vertical nativo + arrastre horizontal con Pointer Events.
   ============================================================ */
document.addEventListener("DOMContentLoaded", function () {
  const sliders = Array.prototype.slice.call(document.querySelectorAll(".gallery-slider"));
  if (!sliders.length) return;

  sliders.forEach(function (slider) {
    const beforeImg = slider.querySelector(".gallery-slider__before");
    const divider = slider.querySelector(".gallery-slider__divider");
    const handle = slider.querySelector(".gallery-slider__handle");
    const labelBefore = slider.querySelector(".gallery-slider__label--before");
    const labelAfter = slider.querySelector(".gallery-slider__label--after");

    let position = 50;
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let axis = null;
    let moved = false;

    function render() {
      const width = slider.clientWidth;
      const x = (width * position) / 100;

      if (beforeImg) {
        beforeImg.style.clipPath = "inset(0 " + (100 - position) + "% 0 0)";
      }
      if (divider) {
        divider.style.transform = "translate3d(" + x + "px, 0, 0)";
      }
      if (handle) {
        handle.style.transform = "translate3d(" + x + "px, -50%, 0)";
      }
      if (labelBefore) {
        labelBefore.style.opacity = position <= 12 ? "0" : "1";
      }
      if (labelAfter) {
        labelAfter.style.opacity = position >= 88 ? "0" : "1";
      }

      slider.setAttribute("aria-valuenow", String(Math.round(position)));
      slider.setAttribute("aria-valuetext", Math.round(position) + "% de la foto antes");
    }

    function setFromClientX(clientX) {
      const rect = slider.getBoundingClientRect();
      if (!rect.width) return;
      position = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
      render();
    }

    function onPointerDown(event) {
      if (event.pointerType === "mouse" && event.button !== 0) return;

      pointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      axis = null;
      moved = false;
    }

    function onPointerMove(event) {
      if (pointerId === null || event.pointerId !== pointerId) return;

      const dx = event.clientX - startX;
      const dy = event.clientY - startY;

      if (axis === null) {
        if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return;

        axis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";

        if (axis === "y") {
          /* Dejamos que el navegador haga el scroll vertical nativo. */
          pointerId = null;
          return;
        }

        moved = true;
        if (slider.setPointerCapture) {
          try {
            slider.setPointerCapture(pointerId);
          } catch (error) {
            /* Algunos WebView no exponen pointer capture. */
          }
        }
      }

      if (axis === "x") {
        event.preventDefault();
        setFromClientX(event.clientX);
      }
    }

    function onPointerUp(event) {
      if (pointerId === null || event.pointerId !== pointerId) return;

      if (!moved && axis !== "y" && typeof event.clientX === "number") {
        setFromClientX(event.clientX);
      }

      if (slider.releasePointerCapture) {
        try {
          slider.releasePointerCapture(pointerId);
        } catch (error) {
          /* noop */
        }
      }

      pointerId = null;
      axis = null;
      moved = false;
    }

    function cancelPointer() {
      pointerId = null;
      axis = null;
      moved = false;
    }

    slider.addEventListener("pointerdown", onPointerDown);
    slider.addEventListener("pointermove", onPointerMove, { passive: false });
    slider.addEventListener("pointerup", onPointerUp);
    slider.addEventListener("pointercancel", cancelPointer);
    slider.addEventListener("lostpointercapture", cancelPointer);

    slider.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      position = Math.max(0, Math.min(100, position + (event.key === "ArrowLeft" ? -5 : 5)));
      render();
    });

    window.addEventListener("resize", render);

    render();
    slider.classList.add("is-ready");
  });
});
