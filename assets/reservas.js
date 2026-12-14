/* Habana 6 - formulario de reservas */
(function () {
    "use strict";

    var form = document.getElementById("reservation-form");
    if (!form) {
        return;
    }

    var status = document.getElementById("reservation-status");
    var confirmationLink = document.getElementById("client-confirmation-link");
    var dateInput = document.getElementById("reservation-date");
    var timeInput = document.getElementById("reservation-time");
    var submitButton = form.querySelector('button[type="submit"]');

    /* Validamos nosotros al enviar (reportValidity) para poder mostrar también un mensaje de estado */
    form.noValidate = true;

    /* Primera fecha reservable: una semana desde hoy, en hora local (no UTC) */
    var MIN_DAYS_AHEAD = 7;
    var now = new Date();
    var firstDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + MIN_DAYS_AHEAD);
    var firstDateIso = [
        firstDate.getFullYear(),
        String(firstDate.getMonth() + 1).padStart(2, "0"),
        String(firstDate.getDate()).padStart(2, "0")
    ].join("-");

    if (dateInput) {
        dateInput.min = firstDateIso;

        /* Valida también fechas escritas a mano */
        dateInput.addEventListener("change", function () {
            var value = dateInput.value;
            dateInput.setCustomValidity(
                value && /^\d{4}-\d{2}-\d{2}$/.test(value) && value < firstDateIso
                    ? "Reservamos con mínimo una semana de anticipación. Elige una fecha desde el " + formatDate(firstDateIso) + "."
                    : ""
            );
        });
    }

    /* Selectores de fecha y hora en español; si Flatpickr no carga, quedan los nativos */
    try {
        if (typeof flatpickr !== "undefined") {
            if (flatpickr.l10ns && flatpickr.l10ns.es) {
                flatpickr.localize(flatpickr.l10ns.es);
            }

            if (dateInput) {
                flatpickr(dateInput, {
                    dateFormat: "Y-m-d",
                    minDate: firstDate,
                    allowInput: true,
                    disableMobile: true
                });
            }

            if (timeInput) {
                flatpickr(timeInput, {
                    enableTime: true,
                    noCalendar: true,
                    time_24hr: true,
                    dateFormat: "H:i",
                    allowInput: true,
                    disableMobile: true
                });
            }
        } else if (/Instagram|FBAN|FBAV/.test(navigator.userAgent || "")) {
            if (dateInput) {
                dateInput.type = "text";
                dateInput.placeholder = "AAAA-MM-DD";
                dateInput.pattern = "\\d{4}-\\d{2}-\\d{2}";
            }
            if (timeInput) {
                timeInput.type = "text";
                timeInput.placeholder = "HH:MM";
                timeInput.pattern = "\\d{2}:\\d{2}";
            }
        }
    } catch (e) {
        /* No bloquear el formulario si falla la librería */
    }

    function setStatus(message, type) {
        if (!status) {
            return;
        }
        status.textContent = message;
        status.dataset.state = type || "";
    }

    function normalizePhone(value) {
        var digits = String(value || "").replace(/\D/g, "");
        return digits.length === 10 ? "57" + digits : digits;
    }

    function formatDate(value) {
        var parts = String(value || "").split("-");
        if (parts.length !== 3) {
            return value;
        }
        var date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        return date.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    }

    function buildAdminMessage(values) {
        return [
            "Solicitud de reserva - Habana 6",
            "",
            "Nombre: " + values.nombre,
            "WhatsApp: " + values.whatsapp,
            values.correo ? "Correo: " + values.correo : "",
            "Tipo de evento: " + values.tipo_evento,
            "Fecha: " + formatDate(values.fecha),
            values.hora ? "Hora: " + values.hora : "",
            "Lugar: " + values.lugar,
            values.invitados ? "Invitados: " + values.invitados : "",
            values.sonido ? "Equipo de sonido: " + values.sonido : "",
            values.detalles ? "Detalles: " + values.detalles : ""
        ].filter(Boolean).join("\n");
    }

    function buildClientMessage(values) {
        return [
            "Hola " + values.nombre + ".",
            "Recibimos tu solicitud de reserva para Habana 6.",
            "Evento: " + values.tipo_evento,
            "Fecha: " + formatDate(values.fecha),
            "Lugar: " + values.lugar,
            "Pronto revisaremos disponibilidad y te responderemos por este mismo WhatsApp."
        ].join("\n");
    }

    /* Validación del teléfono: 10 dígitos colombianos o número internacional */
    var phoneInput = document.getElementById("reservation-phone");
    if (phoneInput) {
        phoneInput.addEventListener("input", function () {
            var digits = phoneInput.value.replace(/\D/g, "");
            phoneInput.setCustomValidity(
                digits.length >= 10 && digits.length <= 13 ? "" : "Escribe un número de WhatsApp válido, por ejemplo 3116714704."
            );
        });
    }

    form.addEventListener("submit", function (event) {
        event.preventDefault();

        if (phoneInput) {
            phoneInput.dispatchEvent(new Event("input"));
        }
        if (dateInput) {
            dateInput.dispatchEvent(new Event("change"));
        }

        if (!form.reportValidity()) {
            setStatus("Revisa los campos marcados antes de enviar.", "error");
            return;
        }

        var data = Object.fromEntries(new FormData(form).entries());
        var endpoint = (form.dataset.reservationEndpoint || "").trim();
        var adminPhone = form.dataset.adminWhatsapp || "573116714704";
        var clientPhone = normalizePhone(data.whatsapp);
        var clientMessage = buildClientMessage(data);

        if (confirmationLink) {
            confirmationLink.hidden = true;
        }

        function showClientConfirmationLink() {
            if (!confirmationLink || !clientPhone) {
                return;
            }
            confirmationLink.href = "https://wa.me/" + clientPhone + "?text=" + encodeURIComponent(clientMessage);
            confirmationLink.hidden = false;
        }

        function sendToWhatsapp() {
            var whatsappUrl = "https://wa.me/" + adminPhone + "?text=" + encodeURIComponent(buildAdminMessage(data));
            var popup = window.open(whatsappUrl, "_blank");

            /* Si el navegador bloquea la ventana (p. ej. el de Instagram), abrir en la misma pestaña */
            if (!popup) {
                window.location.href = whatsappUrl;
                return;
            }

            popup.opener = null;
            showClientConfirmationLink();
            setStatus("Se abrió WhatsApp con tu solicitud. Envía el mensaje para que lo recibamos.", "success");
            /* No se limpia el formulario: si el mensaje no llegó a enviarse, los datos siguen ahí */
        }

        if (!endpoint) {
            sendToWhatsapp();
            return;
        }

        if (submitButton) {
            submitButton.disabled = true;
        }
        setStatus("Enviando solicitud…", "");

        fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(Object.assign({}, data, {
                whatsapp_normalizado: clientPhone,
                mensaje_confirmacion_cliente: clientMessage,
                enviar_confirmacion_cliente: true,
                origen: "web",
                enviada_en: new Date().toISOString()
            }))
        })
            .then(function (response) {
                if (!response.ok) {
                    throw new Error("No se pudo enviar la solicitud.");
                }
                setStatus("Solicitud enviada. Te escribiremos al WhatsApp registrado.", "success");
                form.reset();
            })
            .catch(sendToWhatsapp)
            .finally(function () {
                if (submitButton) {
                    submitButton.disabled = false;
                }
            });
    });
})();
