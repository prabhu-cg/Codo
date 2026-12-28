import css from "bootstrap/dist/css/bootstrap.min.css";
import { bootstrap } from "@/features/generation/adapters/bootstrap";
import { start } from "../main";

const base = document.createElement("style");
base.textContent = css;
const extra = document.createElement("style");
// Before the frame's own rules, which only space the page.
document.head.prepend(base, extra);

start({
  apply(tokens, theme) {
    document.documentElement.dataset.bsTheme = theme;
    const next = bootstrap.stylesheet(tokens);
    if (extra.textContent !== next) extra.textContent = next;
  },
});
