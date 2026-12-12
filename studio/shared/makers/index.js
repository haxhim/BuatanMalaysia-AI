import { game, cartoon, animation } from "./kids.js";
import { poster, chat, portfolio } from "./teens.js";
import { research, study, viva } from "./uni.js";
import { sales, pricing, campaign } from "./business.js";
import { renderStarter } from "./render.js";

// Only built-in functions can generate source. The imported module chooses a
// key, never an HTML fragment, a script or a URL.
const makers = {
  game, cartoon, animation, poster, chat, portfolio,
  research, study, viva, sales, pricing, campaign,
};

export function makerSource(kind, language = "en") {
  return renderStarter(makers, kind, language);
}
