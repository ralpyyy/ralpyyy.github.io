/* =========================================================
   RJF://PORTFOLIO — edit system
   Static-site editor: edits stay in this browser until you
   download the updated index.html.
   Open with ?edit=1, or use the footer "Edit page" link.
   ========================================================= */

(function () {
    "use strict";

    var params = new URLSearchParams(window.location.search);
    var editMode = params.has("edit");
    var host = window.location.hostname;
    var isLocal = window.location.protocol === "file:" ||
        window.location.protocol === "oc-preview:" ||
        host === "localhost" || host === "127.0.0.1" || host === "::1" ||
        /^192\.168\./.test(host) || /^10\./.test(host) ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(host);
    var exported = document.documentElement.hasAttribute("data-exported");
    var STORAGE_KEY = "rjf-portfolio-draft-v1";
    var main = document.getElementById("main");
    var dirty = false;
    var toastTimer = null;
    var pendingImage = null;
    var fileInput = null;
    var handlers = null;

    if (!main) return;

    document.querySelectorAll(".edit-entry").forEach(function (link) {
        if (isLocal || editMode) link.hidden = false;
    });

    if (editMode) {
        document.documentElement.classList.add("edit-mode");
    }

    var draft = readDraft();
    if (draft && (editMode || (!exported && isLocal))) {
        applyDraft(draft);
    }

    if (editMode) initEditor();

    /* ---------------------------------------------
       Draft storage
       --------------------------------------------- */

    function readDraft() {
        try {
            var raw = window.localStorage.getItem(STORAGE_KEY);
            if (!raw) return null;
            var data = JSON.parse(raw);
            return data && typeof data.main === "string" ? data : null;
        } catch (err) {
            return null;
        }
    }

    function applyDraft(data) {
        main.innerHTML = data.main;
        if (data.title) document.title = data.title;
        var meta = document.querySelector('meta[name="description"]');
        if (meta && data.description) meta.setAttribute("content", data.description);
    }

    function saveDraft() {
        syncGlitch();
        var html = cleanedMainHtml();
        var title = getTitle();
        var description = getDescription();

        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
                main: html,
                title: title,
                description: description,
                savedAt: new Date().toISOString()
            }));
        } catch (err) {
            toast("Could not save: browser storage is full. Use Download HTML instead.");
            return false;
        }

        document.title = title;
        var meta = document.querySelector('meta[name="description"]');
        if (meta) meta.setAttribute("content", description);

        dirty = false;
        setStatus("EDIT MODE · SAVED", false);
        return true;
    }

    /* ---------------------------------------------
       Editor setup
       --------------------------------------------- */

    function initEditor() {
        document.body.classList.add("editing");
        injectToolbar();
        injectAddButtons();
        injectCardControls();
        enableEditing(main, true);
        syncGlitch();
        bindEvents();
        setStatus("EDIT MODE", false);
        toast("Edit mode on — click any highlighted text to change it.");
    }

    function injectToolbar() {
        var bar = document.createElement("div");
        bar.className = "edit-bar edit-ui";
        bar.setAttribute("role", "region");
        bar.setAttribute("aria-label", "Portfolio editor");
        bar.innerHTML =
            '<span class="edit-bar__status" id="editStatus">EDIT MODE</span>' +
            '<button type="button" data-action="save">Save</button>' +
            '<button type="button" data-action="download">Download HTML</button>' +
            '<button type="button" data-action="reset">Reset</button>' +
            '<button type="button" data-action="exit">Exit</button>' +
            '<p class="edit-bar__hint">Click highlighted text to edit · Save keeps a draft in this browser · Download bakes the edits into index.html for publishing.</p>';
        document.body.appendChild(bar);

        fileInput = document.createElement("input");
        fileInput.type = "file";
        fileInput.accept = "image/*";
        fileInput.className = "edit-file edit-ui";
        fileInput.hidden = true;
        fileInput.addEventListener("change", onFileChange);
        document.body.appendChild(fileInput);
    }

    function injectAddButtons() {
        var aboutText = document.querySelector(".about__text");
        if (aboutText && !aboutText.querySelector('[data-add="paragraph"]')) {
            aboutText.appendChild(makeAddButton("paragraph", "+ Add paragraph"));
        }
        addAfter(document.querySelector(".skills__grid"), "skill", "+ Add skill");
        addAfter(document.querySelector(".projects"), "project", "+ Add project");
        addAfter(document.querySelector(".works"), "work", "+ Add work");
    }

    function makeAddButton(kind, label) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "edit-add edit-ui";
        btn.setAttribute("data-add", kind);
        btn.textContent = label;
        return btn;
    }

    function addAfter(el, kind, label) {
        if (!el) return;
        var next = el.nextElementSibling;
        if (next && next.classList.contains("edit-add")) return;
        el.parentNode.insertBefore(makeAddButton(kind, label), el.nextSibling);
    }

    function injectCardControls() {
        main.querySelectorAll(".project, .work, .skill").forEach(decorateCard);
        main.querySelectorAll(".contact__links li").forEach(function (li) {
            if (li.querySelector(".edit-link")) return;
            var btn = document.createElement("button");
            btn.type = "button";
            btn.className = "edit-link edit-ui";
            btn.setAttribute("data-link", "");
            btn.textContent = "Link";
            li.appendChild(btn);
        });
    }

    function decorateCard(card) {
        if (!card.querySelector(".edit-remove")) {
            var del = document.createElement("button");
            del.type = "button";
            del.className = "edit-remove edit-ui";
            del.setAttribute("data-remove", "");
            del.setAttribute("aria-label", "Delete this card");
            del.textContent = "\u00d7";
            card.appendChild(del);
        }

        var media = card.querySelector(".project__media, .work__media");
        if (media && !media.querySelector(".edit-image")) {
            var imgBtn = document.createElement("button");
            imgBtn.type = "button";
            imgBtn.className = "edit-image edit-ui";
            imgBtn.setAttribute("data-image", "");
            imgBtn.textContent = "Change image";
            media.appendChild(imgBtn);
        }

        if (card.classList.contains("skill") && !card.querySelector(".edit-add--small")) {
            var tagBtn = document.createElement("button");
            tagBtn.type = "button";
            tagBtn.className = "edit-add edit-add--small edit-ui";
            tagBtn.setAttribute("data-add", "tag");
            tagBtn.textContent = "+ tag";
            card.appendChild(tagBtn);
        }
    }

    function enableEditing(root, on) {
        var targets = Array.prototype.slice.call(root.querySelectorAll("[data-edit]"));
        if (root.matches && root.matches("[data-edit]")) targets.unshift(root);

        targets.forEach(function (el) {
            if (on) {
                el.setAttribute("contenteditable", "true");
                el.setAttribute("spellcheck", "false");
                el.setAttribute("role", "textbox");
                el.setAttribute("aria-multiline", "false");
            } else {
                el.removeAttribute("contenteditable");
                el.removeAttribute("spellcheck");
                el.removeAttribute("role");
                el.removeAttribute("aria-multiline");
            }
        });
    }

    function syncGlitch() {
        var h1 = document.getElementById("hero-title");
        if (h1) h1.setAttribute("data-text", h1.textContent.replace(/\s+/g, " ").trim());
    }

    /* ---------------------------------------------
       Events
       --------------------------------------------- */

    function bindEvents() {
        handlers = { click: onClick, input: onInput, keydown: onKeydown, paste: onPaste };
        document.addEventListener("click", handlers.click);
        document.addEventListener("input", handlers.input);
        document.addEventListener("keydown", handlers.keydown);
        document.addEventListener("paste", handlers.paste);
    }

    function unbindEvents() {
        if (!handlers) return;
        document.removeEventListener("click", handlers.click);
        document.removeEventListener("input", handlers.input);
        document.removeEventListener("keydown", handlers.keydown);
        document.removeEventListener("paste", handlers.paste);
        handlers = null;
    }

    function onClick(e) {
        var action = e.target.closest(".edit-bar button[data-action]");
        if (action) {
            handleAction(action.getAttribute("data-action"));
            return;
        }

        var add = e.target.closest("[data-add]");
        if (add) {
            handleAdd(add.getAttribute("data-add"), add);
            return;
        }

        var rem = e.target.closest("[data-remove]");
        if (rem) {
            handleRemove(rem);
            return;
        }

        var img = e.target.closest("[data-image]");
        if (img) {
            handleImage(img);
            return;
        }

        var link = e.target.closest("[data-link]");
        if (link) {
            handleLink(link);
            return;
        }

        var anchor = e.target.closest("[contenteditable] a");
        if (anchor) e.preventDefault();
    }

    function onInput(e) {
        if (!document.body.classList.contains("editing")) return;
        if (e.target.closest && e.target.closest("[data-edit]")) {
            markDirty();
            if (e.target.closest("#hero-title")) syncGlitch();
        }
    }

    function onKeydown(e) {
        var editable = e.target.closest && e.target.closest('[contenteditable="true"]');

        if (editable && e.key === "Enter") {
            e.preventDefault();
            return;
        }

        if (editable && e.key === "Escape") {
            editable.blur();
            return;
        }

        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
            e.preventDefault();
            if (saveDraft()) toast("Draft saved in this browser.");
        }
    }

    function onPaste(e) {
        var editable = e.target.closest && e.target.closest('[contenteditable="true"]');
        if (!editable) return;
        e.preventDefault();

        var text = "";
        try {
            text = (e.clipboardData || window.clipboardData).getData("text/plain");
        } catch (err) {
            text = "";
        }

        try {
            document.execCommand("insertText", false, text);
        } catch (err) {
            var sel = window.getSelection();
            if (!sel.rangeCount) return;
            var range = sel.getRangeAt(0);
            range.deleteContents();
            var node = document.createTextNode(text);
            range.insertNode(node);
            range.setStartAfter(node);
            range.collapse(true);
            sel.removeAllRanges();
            sel.addRange(range);
        }
    }

    /* ---------------------------------------------
       Toolbar actions
       --------------------------------------------- */

    function handleAction(action) {
        if (action === "save") {
            if (saveDraft()) toast("Draft saved in this browser. Download the HTML to publish.");
        } else if (action === "download") {
            saveDraft();
            if (validateExport()) downloadHtml();
        } else if (action === "reset") {
            if (window.confirm("Discard all saved edits and reload the original page?")) {
                try { window.localStorage.removeItem(STORAGE_KEY); } catch (err) {}
                window.location.reload();
            }
        } else if (action === "exit") {
            if (dirty && !window.confirm("You have unsaved edits. Exit edit mode anyway?")) return;
            teardown();
        }
    }

    function handleAdd(kind, btn) {
        if (kind === "project") addFromTemplate("tpl-project", ".projects", "project");
        else if (kind === "work") addFromTemplate("tpl-work", ".works", "creative work");
        else if (kind === "skill") addFromTemplate("tpl-skill", ".skills__grid", "skill");
        else if (kind === "paragraph") addParagraph();
        else if (kind === "tag") addTag(btn);
    }

    function addFromTemplate(tplId, gridSelector, label) {
        var tpl = document.getElementById(tplId);
        var grid = document.querySelector(gridSelector);
        if (!tpl || !grid) return;

        var node = tpl.content.firstElementChild.cloneNode(true);
        grid.appendChild(node);
        decorateCard(node);
        enableEditing(node, true);
        markDirty();

        node.scrollIntoView({ behavior: prefersReduced() ? "auto" : "smooth", block: "center" });
        var focusEl = node.querySelector("h3");
        if (focusEl) focusEl.focus();
        toast("New " + label + " added — fill in the highlighted fields.");
    }

    function addParagraph() {
        var wrap = document.querySelector(".about__text");
        if (!wrap) return;

        var p = document.createElement("p");
        p.setAttribute("data-edit", "");
        p.textContent = "New paragraph — click to edit.";
        var addBtn = wrap.querySelector('[data-add="paragraph"]');
        if (addBtn) wrap.insertBefore(p, addBtn);
        else wrap.appendChild(p);
        enableEditing(p, true);
        p.focus();
        markDirty();
        p.scrollIntoView({ behavior: prefersReduced() ? "auto" : "smooth", block: "center" });
    }

    function addTag(btn) {
        var card = btn.closest(".skill");
        if (!card) return;

        var ul = card.querySelector(".tags");
        if (!ul) {
            ul = document.createElement("ul");
            ul.className = "tags";
            card.appendChild(ul);
        }

        var li = document.createElement("li");
        li.setAttribute("data-edit", "");
        li.textContent = "New tag";
        ul.appendChild(li);
        enableEditing(li, true);
        li.focus();
        markDirty();
    }

    function handleRemove(btn) {
        var card = btn.closest(".project, .work, .skill");
        if (!card) return;

        var isProject = card.classList.contains("project");
        var isWork = card.classList.contains("work");
        var selector = isProject ? ".project" : isWork ? ".work" : ".skill";
        var count = main.querySelectorAll(selector).length;
        var min = isProject ? 2 : isWork ? 3 : 0;
        var label = isProject ? "project" : isWork ? "creative work" : "skill";
        var msg = "Delete this " + label + "?";

        if (min && count <= min) {
            msg = "The activity asks for at least " + min + " " + label + "s. Delete this one anyway?";
        }

        if (!window.confirm(msg)) return;
        card.remove();
        markDirty();
        toast("Card deleted. Save or download to keep the change.");
    }

    /* ---------------------------------------------
       Images
       --------------------------------------------- */

    function handleImage(btn) {
        var media = btn.closest(".project__media, .work__media");
        if (!media || !fileInput) return;
        pendingImage = media.querySelector("img");
        if (pendingImage) fileInput.click();
    }

    function onFileChange() {
        var file = fileInput && fileInput.files && fileInput.files[0];
        if (!file || !pendingImage) return;

        if (!/^image\//.test(file.type)) {
            toast("Please choose an image file.");
            fileInput.value = "";
            return;
        }

        if (file.type === "image/svg+xml" || file.type === "image/gif") {
            var reader = new FileReader();
            reader.onload = function () { applyImage(String(reader.result)); };
            reader.onerror = function () { toast("Could not read that image."); };
            reader.readAsDataURL(file);
            return;
        }

        var objectUrl = URL.createObjectURL(file);
        var img = new Image();
        img.onload = function () {
            var max = 1200;
            var w = img.naturalWidth || img.width;
            var h = img.naturalHeight || img.height;
            if (w > max) {
                h = Math.round(h * max / w);
                w = max;
            }
            var canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = h;
            var ctx = canvas.getContext("2d");
            ctx.fillStyle = "#04100a";
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            URL.revokeObjectURL(objectUrl);
            applyImage(canvas.toDataURL("image/jpeg", 0.82));
        };
        img.onerror = function () {
            URL.revokeObjectURL(objectUrl);
            toast("Could not read that image.");
        };
        img.src = objectUrl;
    }

    function applyImage(dataUrl) {
        if (!pendingImage) return;
        var card = pendingImage.closest(".project, .work");
        var titleEl = card ? card.querySelector("h3") : null;
        var title = titleEl ? titleEl.textContent.trim() : "Portfolio";

        pendingImage.src = dataUrl;
        pendingImage.alt = title + " preview";
        pendingImage.removeAttribute("width");
        pendingImage.removeAttribute("height");
        pendingImage = null;
        if (fileInput) fileInput.value = "";

        markDirty();
        toast("Image updated. Save or download to keep it.");
    }

    /* ---------------------------------------------
       Contact links
       --------------------------------------------- */

    function handleLink(btn) {
        var li = btn.closest("li");
        if (!li) return;
        var em = li.querySelector("em");
        if (!em) return;

        var anchor = em.querySelector("a");
        var current = anchor ? anchor.getAttribute("href") : "";
        var url = window.prompt("Paste the full link (https://... or mailto:...). Leave blank to remove the link.", current);
        if (url === null) return;

        url = url.trim();
        if (!url) {
            em.textContent = "Coming soon";
            li.classList.add("contact__pending");
            markDirty();
            return;
        }

        if (!/^(https?:|mailto:|tel:|#)/i.test(url)) {
            url = url.indexOf("@") > -1 ? "mailto:" + url : "https://" + url;
        }

        var display = em.textContent.replace(/^\/\/\s*/, "").trim();
        if (!display || /^coming soon$/i.test(display)) {
            display = url.replace(/^mailto:/i, "").replace(/^https?:\/\//i, "").replace(/\/$/, "");
        }

        em.textContent = "";
        var a = document.createElement("a");
        a.href = url;
        a.textContent = display;
        if (/^https?:/i.test(url)) {
            a.target = "_blank";
            a.rel = "noopener noreferrer";
        }
        em.appendChild(a);
        li.classList.remove("contact__pending");
        markDirty();
        toast("Link set. Click the link text to change what it says.");
    }

    /* ---------------------------------------------
       Save / export
       --------------------------------------------- */

    function cleanedMainHtml() {
        var clone = main.cloneNode(true);
        clone.querySelectorAll(".edit-ui").forEach(function (n) { n.remove(); });
        stripEditingAttrs(clone);
        return clone.innerHTML;
    }

    function stripEditingAttrs(root) {
        root.querySelectorAll("[contenteditable]").forEach(function (n) { n.removeAttribute("contenteditable"); });
        root.querySelectorAll("[spellcheck]").forEach(function (n) { n.removeAttribute("spellcheck"); });
        root.querySelectorAll('[role="textbox"]').forEach(function (n) { n.removeAttribute("role"); });
        root.querySelectorAll("[aria-multiline]").forEach(function (n) { n.removeAttribute("aria-multiline"); });
    }

    function getTitle() {
        var h1 = document.getElementById("hero-title");
        var name = h1 ? h1.textContent.replace(/\s+/g, " ").trim() : "";
        return (name || "Ralp James Philip Fuentes") + " | BSEMC Portfolio";
    }

    function getDescription() {
        var h1 = document.getElementById("hero-title");
        var name = h1 ? h1.textContent.replace(/\s+/g, " ").trim() : "";
        var taglineEl = document.querySelector(".hero__tagline");
        var tagline = taglineEl ? taglineEl.textContent.replace(/\s+/g, " ").trim() : "";
        var schoolEl = document.querySelector(".eyebrow [data-edit]");
        var school = schoolEl ? schoolEl.textContent.replace(/\s+/g, " ").trim() : "";
        var desc = (name ? name + " — " : "") + "BSEMC student" +
            (school ? " at " + school : "") + ". " + tagline;
        return desc.slice(0, 158).trim();
    }

    function validateExport() {
        var defaults = [
            "New Project", "New Work", "New Skill", "New paragraph — click to edit.",
            "Describe this project, your role, and what it does.",
            "Describe this piece, the idea behind it, and what you practiced.",
            "Describe this skill.", "Your role", "Tools used", "Draft",
            "Category", "Tag", "New tag", "Tool", "Year", "Artwork"
        ];
        var issues = [];

        main.querySelectorAll("[data-edit]").forEach(function (el) {
            var text = el.textContent.replace(/\s+/g, " ").trim();
            if (!text) issues.push("(empty field)");
            else if (defaults.indexOf(text) > -1) issues.push(text);
        });

        var placeholders = main.querySelectorAll('img[src*="placeholder.svg"]').length;
        if (placeholders) issues.push(placeholders + " placeholder image(s)");

        var projects = main.querySelectorAll(".project").length;
        var works = main.querySelectorAll(".work").length;
        if (projects < 2) issues.push(projects + " project(s) — at least 2 needed");
        if (works < 3) issues.push(works + " creative work(s) — at least 3 needed");

        if (!issues.length) return true;

        var list = issues.slice(0, 5).join(", ");
        if (issues.length > 5) list += ", …";
        return window.confirm("Some fields still use default or empty content: " + list + "\n\nDownload anyway?");
    }

    function downloadHtml() {
        var clone = document.documentElement.cloneNode(true);
        clone.querySelectorAll(".edit-ui, .edit-entry").forEach(function (n) { n.remove(); });
        stripEditingAttrs(clone);
        clone.classList.remove("fx", "edit-mode");
        clone.setAttribute("data-exported", "true");

        var body = clone.querySelector("body");
        if (body) {
            body.classList.remove("editing");
            body.classList.add("booting");
        }

        var h1 = clone.querySelector("#hero-title");
        if (h1) h1.setAttribute("data-text", h1.textContent.replace(/\s+/g, " ").trim());

        var boot = clone.querySelector("#boot");
        if (!boot && body) {
            var holder = document.createElement("div");
            holder.innerHTML = '<div class="boot" id="boot" aria-hidden="true"><div class="boot__inner"><pre class="boot__log" id="bootLog"></pre><div class="boot__bar"><span id="bootBar"></span></div><p class="boot__hint">press any key to skip</p></div></div>';
            boot = holder.firstElementChild;
            body.insertBefore(boot, body.firstChild);
        }
        if (boot) {
            boot.classList.remove("boot--done");
            var log = boot.querySelector("#bootLog");
            var bar = boot.querySelector("#bootBar");
            if (log) log.textContent = "";
            if (bar) bar.style.width = "0";
        }

        var title = clone.querySelector("title");
        if (title) title.textContent = getTitle();
        var meta = clone.querySelector('meta[name="description"]');
        if (meta) meta.setAttribute("content", getDescription());

        var blob = new Blob(["<!DOCTYPE html>\n" + clone.outerHTML], { type: "text/html;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "index.html";
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
        toast("Downloaded index.html — upload it to your GitHub Pages repository.");
    }

    /* ---------------------------------------------
       Exit
       --------------------------------------------- */

    function teardown() {
        document.querySelectorAll(".edit-ui").forEach(function (n) { n.remove(); });
        enableEditing(main, false);
        document.body.classList.remove("editing");
        document.documentElement.classList.remove("edit-mode");
        unbindEvents();
        dirty = false;

        try {
            var url = new URL(window.location.href);
            url.searchParams.delete("edit");
            window.history.replaceState({}, "", url.pathname + url.search + url.hash);
        } catch (err) {}

        toast("Edit mode off. Saved drafts still apply on this device.");
    }

    /* ---------------------------------------------
       Helpers
       --------------------------------------------- */

    function markDirty() {
        dirty = true;
        setStatus("EDIT MODE · UNSAVED", true);
    }

    function setStatus(text, isDirty) {
        var el = document.getElementById("editStatus");
        if (!el) return;
        el.textContent = text;
        el.setAttribute("data-dirty", isDirty ? "true" : "false");
    }

    function toast(message) {
        var el = document.querySelector(".edit-toast");
        if (!el) {
            el = document.createElement("div");
            el.className = "edit-toast edit-ui";
            el.setAttribute("role", "status");
            document.body.appendChild(el);
        }
        el.textContent = message;
        el.classList.add("is-visible");

        if (toastTimer) window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(function () {
            el.classList.remove("is-visible");
        }, 3400);
    }

    function prefersReduced() {
        return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
})();
