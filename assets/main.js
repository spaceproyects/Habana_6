/* Habana 6 - comportamiento compartido por todas las páginas */
(function () {
    "use strict";

    document.documentElement.classList.add("js");

    var MOBILE = 900;

    /* Año del pie de página */
    var year = document.getElementById("year");
    if (year) {
        year.textContent = new Date().getFullYear();
    }

    /* Enlace activo en la navegación */
    var here = location.pathname.replace(/index\.html$/, "");
    document.querySelectorAll(".nav-links a, .footer-nav a").forEach(function (link) {
        var path = new URL(link.href, location.href).pathname;
        if (path === here) {
            link.setAttribute("aria-current", "page");
        }
    });

    /* Menú móvil */
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.querySelector(".nav");
    var links = document.querySelector(".nav-links");

    if (toggle && nav && links) {
        var setOpen = function (open) {
            toggle.setAttribute("aria-expanded", String(open));
            toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
            nav.classList.toggle("is-open", open);
            document.body.classList.toggle("menu-open", open && window.innerWidth <= MOBILE);
        };

        toggle.addEventListener("click", function () {
            setOpen(toggle.getAttribute("aria-expanded") !== "true");
        });

        links.querySelectorAll("a").forEach(function (anchor) {
            anchor.addEventListener("click", function () {
                if (window.innerWidth <= MOBILE) {
                    setOpen(false);
                }
            });
        });

        document.addEventListener("click", function (event) {
            if (window.innerWidth <= MOBILE && nav.classList.contains("is-open") && !nav.contains(event.target)) {
                setOpen(false);
            }
        });

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape" && nav.classList.contains("is-open")) {
                setOpen(false);
                toggle.focus();
            }
        });

        window.addEventListener("resize", function () {
            if (window.innerWidth > MOBILE) {
                setOpen(false);
            }
        });
    }

    /* Barra de navegación sólida al hacer scroll */
    var header = document.querySelector(".site-header");
    if (nav) {
        var onScroll = function () {
            var scrolled = window.scrollY > 24;
            nav.classList.toggle("is-scrolled", scrolled);
            if (header) {
                header.classList.toggle("is-scrolled", scrolled);
            }
        };
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
    }

    /* Aparición suave de secciones */
    var revealItems = document.querySelectorAll("[data-reveal]");
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!("IntersectionObserver" in window) || reduceMotion) {
        revealItems.forEach(function (item) { item.classList.add("is-visible"); });
    } else {
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    observer.unobserve(entry.target);
                }
            });
        }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

        revealItems.forEach(function (item) { observer.observe(item); });
    }

    /* Video de YouTube liviano: carga el reproductor solo al hacer clic */
    document.querySelectorAll(".yt-lite").forEach(function (box) {
        var button = box.querySelector("button");
        if (!button) {
            return;
        }

        button.addEventListener("click", function () {
            var iframe = document.createElement("iframe");
            iframe.src = "https://www.youtube-nocookie.com/embed/" + box.dataset.videoId + "?autoplay=1&rel=0";
            iframe.title = box.dataset.title || "Video de Habana 6";
            iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
            iframe.referrerPolicy = "strict-origin-when-cross-origin";
            iframe.allowFullscreen = true;
            box.replaceChildren(iframe);
            box.classList.add("is-playing");
            iframe.focus();
        });
    });
})();
