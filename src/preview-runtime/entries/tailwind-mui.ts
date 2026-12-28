import "@tailwindcss/browser";
import { start } from "../main";
import { modules, wrap } from "../mui";

start({ modules, Wrap: wrap(true) });
