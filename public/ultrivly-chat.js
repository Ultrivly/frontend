/*
 * Ultrivly chat widget.
 *
 *   <script src="https://support.example.com/ultrivly-chat.js"
 *           data-channel="CHANNEL_ID" data-api="https://support.example.com" defer></script>
 *
 * Adds a chat button to the page. The page's origin must be listed in the chat
 * channel's allowed origins. Conversations are kept in localStorage for the
 * 30 days the backend's token lasts. Everything renders inside a shadow root,
 * and visitor or agent text is only ever set with textContent.
 */
(function () {
  "use strict";
  // currentScript is null when the tag was inserted by another script.
  var script = document.currentScript || document.querySelector('script[src*="ultrivly-chat.js"][data-channel]');
  if (!script) return;
  var channel = script.getAttribute("data-channel");
  var api = (script.getAttribute("data-api") || new URL(script.src).origin).replace(/\/$/, "");
  var color = script.getAttribute("data-color") || "#2563eb";
  if (!channel) {
    console.warn("[ultrivly] data-channel is missing");
    return;
  }
  var KEY = "ultrivly-chat:" + channel;
  var base = api + "/api/v1/chat/" + channel + "/conversations";

  function load() {
    try {
      var saved = JSON.parse(localStorage.getItem(KEY) || "null");
      if (saved && saved.expires > Date.now()) return saved;
    } catch (e) {}
    return null;
  }
  function save(c) {
    try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {}
  }

  var state = { open: false, convo: load(), messages: [], lastId: null, timer: null, sending: false };

  var host = document.createElement("div");
  host.style.cssText = "position:fixed;right:20px;bottom:20px;z-index:2147483000";
  var root = host.attachShadow({ mode: "open" });
  root.innerHTML =
    "<style>" +
    ":host{all:initial}*{box-sizing:border-box;font-family:system-ui,-apple-system,sans-serif;font-size:14px}" +
    ".btn{width:56px;height:56px;border-radius:50%;border:0;background:" + color + ";color:#fff;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.2);display:flex;align-items:center;justify-content:center}" +
    ".panel{position:absolute;right:0;bottom:68px;width:340px;max-width:calc(100vw - 40px);height:460px;max-height:calc(100vh - 110px);max-height:calc(100dvh - 110px);background:#fff;color:#18181b;border:1px solid #e4e4e7;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.18);display:none;flex-direction:column;overflow:hidden}" +
    ".panel.open{display:flex}.head{padding:14px 16px;background:" + color + ";color:#fff;font-weight:600}" +
    ".body{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#fafafa}" +
    ".msg{max-width:80%;padding:8px 11px;border-radius:12px;white-space:pre-wrap;word-wrap:break-word;line-height:1.4}" +
    ".you{align-self:flex-end;background:" + color + ";color:#fff}.agent{align-self:flex-start;background:#fff;border:1px solid #e4e4e7}" +
    ".who{font-size:11px;color:#71717a;margin-bottom:2px}" +
    "form{display:flex;flex-direction:column;gap:8px;padding:12px;border-top:1px solid #e4e4e7;background:#fff}" +
    "input,textarea{width:100%;border:1px solid #e4e4e7;border-radius:8px;padding:8px 10px;outline:none;resize:none;color:#18181b;background:#fff}input:focus,textarea:focus{border-color:" + color + "}" +
    ".send{border:0;border-radius:8px;padding:9px;background:" + color + ";color:#fff;font-weight:600;cursor:pointer}.send:disabled{opacity:.6}" +
    "@media (pointer:coarse){input,textarea{font-size:16px}.send{padding:12px}}@media (max-width:480px){.panel{width:calc(100vw - 40px);height:560px}}" +
    ".err{color:#dc2626;font-size:12px}.hint{color:#71717a;font-size:12px;text-align:center;padding:16px}" +
    "@media (prefers-reduced-motion:no-preference){.panel.open{animation:pop .16s ease-out}}@keyframes pop{from{opacity:0;transform:translateY(6px) scale(.98)}}" +
    "</style>" +
    '<div class="panel" role="dialog" aria-label="Chat with support"><div class="head">Chat with us</div><div class="body" aria-live="polite"></div><form></form></div>' +
    '<button class="btn" aria-label="Open chat" aria-expanded="false"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg></button>';

  var panel = root.querySelector(".panel");
  var body = root.querySelector(".body");
  var form = root.querySelector("form");
  var button = root.querySelector(".btn");

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function renderMessages() {
    body.replaceChildren();
    if (!state.messages.length) body.appendChild(el("div", "hint", "Send a message and we’ll reply here."));
    state.messages.forEach(function (m) {
      var wrap = el("div", "msg " + (m.from === "you" ? "you" : "agent"));
      if (m.from !== "you") wrap.appendChild(el("div", "who", "Support"));
      wrap.appendChild(document.createTextNode(m.body));
      body.appendChild(wrap);
    });
    body.scrollTop = body.scrollHeight;
  }

  function renderForm(error) {
    form.replaceChildren();
    if (!state.convo) {
      var name = el("input"); name.name = "name"; name.placeholder = "Your name"; name.required = true; name.autocomplete = "name";
      var email = el("input"); email.name = "email"; email.type = "email"; email.placeholder = "Email, so we can follow up"; email.required = true; email.autocomplete = "email";
      form.append(name, email);
    }
    var text = el("textarea"); text.name = "message"; text.rows = 2; text.placeholder = "Type your message"; text.required = true;
    text.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); }
    });
    form.appendChild(text);
    if (error) form.appendChild(el("div", "err", error));
    var send = el("button", "send", "Send"); send.type = "submit"; send.disabled = state.sending;
    form.appendChild(send);
  }

  function request(method, url, data) {
    var headers = { "Content-Type": "application/json" };
    if (state.convo) headers.Authorization = "Bearer " + state.convo.token;
    return fetch(url, { method: method, headers: headers, body: data ? JSON.stringify(data) : undefined }).then(function (r) {
      if (r.status === 401 || r.status === 404) {
        // The conversation expired or was removed: start over.
        state.convo = null; state.messages = []; state.lastId = null;
        try { localStorage.removeItem(KEY); } catch (e) {}
        renderMessages(); renderForm();
        throw new Error("Your previous chat has ended. Start a new one.");
      }
      if (!r.ok) {
        return r.json().catch(function () { return {}; }).then(function (b) {
          throw new Error((b.error && b.error.message) || "Couldn’t send. Try again.");
        });
      }
      return r.status === 204 ? null : r.json();
    });
  }

  function poll() {
    if (!state.convo) return;
    var url = base + "/" + state.convo.id + "/messages" + (state.lastId ? "?after=" + encodeURIComponent(state.lastId) : "");
    request("GET", url).then(function (r) {
      var fresh = (r && r.messages) || [];
      var known = {};
      state.messages.forEach(function (m) { known[m.id] = true; });
      var added = fresh.filter(function (m) { return !known[m.id]; });
      if (added.length) {
        state.messages = state.messages.concat(added);
        state.lastId = state.messages[state.messages.length - 1].id;
        renderMessages();
      }
    }).catch(function () {});
  }

  function setOpen(open) {
    state.open = open;
    panel.classList.toggle("open", open);
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute("aria-label", open ? "Close chat" : "Open chat");
    clearInterval(state.timer);
    if (open) {
      renderMessages(); renderForm(); poll();
      state.timer = setInterval(poll, 4000);
      var first = form.querySelector("input,textarea");
      if (first) first.focus();
    }
  }

  button.addEventListener("click", function () { setOpen(!state.open); });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var data = new FormData(form);
    var message = String(data.get("message") || "").trim();
    if (!message || state.sending) return;
    state.sending = true; renderForm();
    var done;
    if (!state.convo) {
      done = request("POST", base, { name: String(data.get("name") || "").trim(), email: String(data.get("email") || "").trim(), message: message })
        .then(function (r) {
          state.convo = { id: r.conversation_id, token: r.token, expires: Date.now() + 29 * 86400000 };
          save(state.convo);
        });
    } else {
      done = request("POST", base + "/" + state.convo.id + "/messages", { body: message });
    }
    done.then(function () {
      state.sending = false; renderForm(); poll();
    }).catch(function (err) {
      state.sending = false; renderForm(err.message);
      var t = form.querySelector("textarea"); if (t) t.value = message;
    });
  });

  document.body.appendChild(host);
})();
