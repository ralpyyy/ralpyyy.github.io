/* =========================================================
   RJF://PORTFOLIO — interaction layer
   Keeps JavaScript small: boot terminal, rain canvas,
   scroll reveals, footer year.
   ========================================================= */

(function () {
    "use strict";

    var params = new URLSearchParams(window.location.search);
    var forceFx = params.has("fx") || document.documentElement.classList.contains("fx");
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches && !forceFx;

    /* ---------------------------------------------
       1. Terminal boot intro
       --------------------------------------------- */
    var boot = document.getElementById("boot");
    var bootLog = document.getElementById("bootLog");
    var bootBar = document.getElementById("bootBar");
    var body = document.body;

    if (boot) {
        var skipBoot = reduceMotion || params.has("noboot") ||
            document.documentElement.classList.contains("edit-mode");

        if (skipBoot) {
            boot.classList.add("boot--done");
            body.classList.remove("booting");
        } else {
            var lines = [
                "RJF://PORTFOLIO  v2.6",
                "user@matrix:~$ ./initialize --profile",
                "> mounting visual interface ........ [ok]",
                "> loading project archive ......... [ok]",
                "> calibrating animation frames .... [ok]",
                "> connection established.",
                "> welcome, visitor."
            ];

            var lineIndex = 0;
            var charIndex = 0;
            var finished = false;
            var timer = null;

            var finishBoot = function () {
                if (finished) return;
                finished = true;
                window.clearTimeout(timer);
                if (bootBar) bootBar.style.width = "100%";
                body.classList.remove("booting");
                boot.classList.add("boot--done");
                window.removeEventListener("keydown", skipHandler);
                window.removeEventListener("pointerdown", skipHandler);
            };

            var skipHandler = function () {
                finishBoot();
            };

            var tick = function () {
                if (finished) return;

                if (lineIndex >= lines.length) {
                    window.setTimeout(finishBoot, 350);
                    return;
                }

                var line = lines[lineIndex];
                var shown = lines.slice(0, lineIndex).join("\n");
                if (lineIndex > 0) shown += "\n";
                shown += line.slice(0, charIndex);

                if (bootLog) bootLog.textContent = shown;

                var progress = ((lineIndex + charIndex / line.length) / lines.length) * 100;
                if (bootBar) bootBar.style.width = Math.min(100, progress) + "%";

                charIndex += 1;

                if (charIndex > line.length) {
                    charIndex = 0;
                    lineIndex += 1;
                    timer = window.setTimeout(tick, 70);
                } else {
                    timer = window.setTimeout(tick, 6 + Math.random() * 8);
                }
            };

            window.addEventListener("keydown", skipHandler, { once: true });
            window.addEventListener("pointerdown", skipHandler, { once: true });

            // Safety net: never trap the page behind the intro.
            window.setTimeout(finishBoot, 6000);
            tick();
        }
    }

    /* ---------------------------------------------
       2. Matrix rain (canvas)
       --------------------------------------------- */
    var canvas = document.getElementById("rain");

    if (canvas && !reduceMotion && canvas.getContext) {
        var ctx = canvas.getContext("2d");
        var glyphs = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホ0123456789ABCDEF<>/\\|=+*";
        var fontSize = 16;
        var columns = 0;
        var drops = [];
        var lastFrame = 0;

        var resize = function () {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            columns = Math.floor(canvas.width / fontSize);
            drops = [];
            for (var i = 0; i < columns; i += 1) {
                drops[i] = Math.floor(Math.random() * -60);
            }
        };

        var draw = function (time) {
            window.requestAnimationFrame(draw);

            if (document.hidden || time - lastFrame < 55) return;
            lastFrame = time;

            // Fade old glyphs toward transparency (keeps the page background visible).
            ctx.globalCompositeOperation = "destination-out";
            ctx.fillStyle = "rgba(0, 0, 0, 0.09)";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.globalCompositeOperation = "source-over";

            ctx.font = fontSize + "px monospace";

            for (var i = 0; i < columns; i += 1) {
                var char = glyphs.charAt(Math.floor(Math.random() * glyphs.length));
                var x = i * fontSize;
                var y = drops[i] * fontSize;

                ctx.fillStyle = Math.random() < 0.035 ? "#d8ffe6" : "#00ff41";
                ctx.fillText(char, x, y);

                if (y > canvas.height && Math.random() > 0.975) {
                    drops[i] = 0;
                }
                drops[i] += 1;
            }
        };

        window.addEventListener("resize", resize);
        resize();
        window.requestAnimationFrame(draw);
    }

    /* ---------------------------------------------
       3. Scroll reveals
       --------------------------------------------- */
    var revealEls = Array.prototype.slice.call(document.querySelectorAll(".reveal"));

    if (revealEls.length) {
        if (reduceMotion || !("IntersectionObserver" in window)) {
            revealEls.forEach(function (el) {
                el.classList.add("is-visible");
            });
        } else {
            var observer = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-visible");
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.12, rootMargin: "0px 0px -60px 0px" });

            revealEls.forEach(function (el) {
                observer.observe(el);
            });
        }
    }

    /* ---------------------------------------------
       4. Footer year
       --------------------------------------------- */
    var year = document.getElementById("year");
    if (year) {
        year.textContent = String(new Date().getFullYear());
    }
})();
