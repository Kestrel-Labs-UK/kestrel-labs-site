// The list of projects: the shared entrance, and each project's film while it is on screen.

import { entrance } from "./page.js";
import { films } from "./films.js";

entrance();
films([...document.querySelectorAll(".entry")].map((el) => ({ el, videos: [...el.querySelectorAll("video")] })));
