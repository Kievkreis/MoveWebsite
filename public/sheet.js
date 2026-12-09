/* Code sheet: any button with data-code="<move id>" opens that move's source. */
{
  const { $ } = MS, sheet = $("#sheet"); let cur = "";
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-code]"); if (!b) return;
    const m = MOVES.find(x => x.id === b.dataset.code); cur = moveCode(m);
    $("#sh-t").textContent = m.name; $("#sh-p").textContent = cur; sheet.classList.add("on"); $("#sh-x").focus();
  });
  $("#sh-x").addEventListener("click", () => sheet.classList.remove("on"));
  $("#sh-c").addEventListener("click", e => MS.copy(cur, e.currentTarget));
  document.addEventListener("keydown", e => { if (e.key === "Escape") sheet.classList.remove("on"); });
}
