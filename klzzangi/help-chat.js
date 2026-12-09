// 클짱이 문의 채팅 창. 페이지에 이렇게 붙인다:
// <script src="help-chat.js" data-endpoint="https://klzzangi-help.<계정>.workers.dev" defer></script>
(function () {
  const me = document.currentScript;
  const ENDPOINT = me && me.dataset.endpoint;
  if (!ENDPOINT) return;

  const css = `
  #kz-help-btn{position:fixed;right:20px;bottom:20px;z-index:9999;background:#f5c518;color:#222;border:none;border-radius:999px;
    padding:14px 20px;font:600 16px/1 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.2);cursor:pointer}
  #kz-help{position:fixed;right:20px;bottom:84px;z-index:9999;width:min(380px,calc(100vw - 40px));height:min(540px,calc(100vh - 120px));
    background:#fff;border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,.25);display:none;flex-direction:column;overflow:hidden;
    font:15px/1.5 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;color:#222}
  #kz-help.open{display:flex}
  #kz-help .kz-top{margin:0;border:0;position:static;background:#f5c518;padding:12px 16px;font-weight:700;display:flex;justify-content:space-between;align-items:center}
  #kz-help .kz-top button{background:none;border:none;font-size:20px;cursor:pointer;color:#222}
  #kz-help .kz-note{margin:0;font-size:12px;color:#666;padding:6px 16px;background:#fffbe6;border-bottom:1px solid #eee}
  #kz-help .kz-log{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px}
  #kz-help .m{max-width:85%;padding:9px 12px;border-radius:12px;white-space:pre-wrap;word-break:break-word}
  #kz-help .u{align-self:flex-end;background:#222;color:#fff}
  #kz-help .a{align-self:flex-start;background:#f1f1f1}
  #kz-help form{display:flex;gap:6px;padding:10px;border-top:1px solid #eee}
  #kz-help textarea{flex:1;resize:none;border:1px solid #ccc;border-radius:10px;padding:8px;font:inherit;height:42px}
  #kz-help form button{background:#f5c518;border:none;border-radius:10px;padding:0 14px;font-weight:700;cursor:pointer}
  #kz-help form button:disabled{opacity:.5}`;
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  const btn = document.createElement("button");
  btn.id = "kz-help-btn";
  btn.textContent = "💬 물어보기";
  const box = document.createElement("div");
  box.id = "kz-help";
  box.innerHTML = `
    <div class="kz-top"><span>클짱이 도우미</span><button type="button" aria-label="닫기">×</button></div>
    <div class="kz-note">AI(Claude)가 안내서를 보고 답해요. 틀릴 수 있어요. 키나 비밀번호는 쓰지 마세요.</div>
    <div class="kz-log"></div>
    <form><textarea maxlength="500" placeholder="궁금한 걸 물어보세요"></textarea><button>보내기</button></form>`;
  document.body.appendChild(btn);
  document.body.appendChild(box);

  const log = box.querySelector(".kz-log");
  const form = box.querySelector("form");
  const input = box.querySelector("textarea");
  const send = form.querySelector("button");
  const history = [];

  // Text with web addresses turned into links (no HTML from the answer is ever used).
  function fill(el, text) {
    el.textContent = "";
    const re = /https:\/\/[^\s)<>"']+/g;
    let last = 0, m;
    while ((m = re.exec(text))) {
      let url = m[0].replace(/[.,!?)]+$/, "");
      el.appendChild(document.createTextNode(text.slice(last, m.index)));
      const a = document.createElement("a");
      a.href = url; a.textContent = url; a.target = "_blank"; a.rel = "noopener";
      a.style.color = "#0b57d0"; a.style.wordBreak = "break-all";
      el.appendChild(a);
      last = m.index + url.length;
    }
    el.appendChild(document.createTextNode(text.slice(last)));
  }

  function add(role, text) {
    const d = document.createElement("div");
    d.className = "m " + (role === "user" ? "u" : "a");
    fill(d, text);
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
    return d;
  }
  add("assistant", "안녕하세요! 클짱이 만들기, 설치, 키 넣기, 사용료처럼 궁금한 걸 물어보세요.");

  btn.onclick = () => {
    box.classList.toggle("open");
    if (box.classList.contains("open")) input.focus();
  };
  box.querySelector(".kz-top button").onclick = () => box.classList.remove("open");
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit();
    }
  });

  form.onsubmit = async (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q || send.disabled) return;
    input.value = "";
    add("user", q);
    history.push({ role: "user", content: q });
    send.disabled = true;
    const wait = add("assistant", "생각하는 중…");
    let answer;
    try {
      const r = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-8) }),
      });
      const j = await r.json();
      answer = j.answer || "지금은 대답할 수 없어요. 잠시 뒤 다시 해 주세요.";
    } catch {
      answer = "연결이 안 돼요. 잠시 뒤 다시 해 주세요.";
    }
    fill(wait, answer);
    history.push({ role: "assistant", content: answer });
    send.disabled = false;
    log.scrollTop = log.scrollHeight;
  };
})();
