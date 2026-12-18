import { navigate } from "astro:transitions/client";
import type { TerminalPayload } from "../types";

const PROMPT_HOST = "visitor@mohx.art";

const FILES: Record<string, string[]> = {
  "about.txt": [
    "mohammed shajahan. full-stack & systems engineer.",
    "building production saas across web & mobile,",
    "multi-tenant backends, rust tooling, and ai integrations.",
    "based in kerala, india · foss & linux enthusiast.",
  ],
  "mission.txt": ["build tools developers love.", "keep them fast, simple, and open."],
  "stack.json": [
    "{",
    '  "os": "arch linux / kde",',
    '  "languages": ["typescript", "rust", "python", "c++"],',
    '  "frontend": ["astro", "nextjs", "sveltekit", "tanstack", "expo"],',
    '  "backend": ["hono", "elysia", "axum", "graphql", "postgresql", "redis"]',
    "}",
  ],
};

const ROUTES: Record<string, string> = {
  "~": "/",
  root: "/",
  home: "/",
  blog: "/blog",
  projects: "/projects",
  about: "/about",
  resume: "/resume",
  donate: "/donate",
  guestbook: "/guestbook",
};

const TARGETS: Record<string, string> = {
  github: "https://github.com/mohxmd",
  linkedin: "https://www.linkedin.com/in/mohammedshajahan/",
  x: "https://x.com/mohxmdsh",
  telegram: "https://t.me/mohxmdsh",
  mail: "mailto:hello@mohx.art",
  resume: "/resume",
  "resume.pdf": "/resume.pdf",
};

const COMMANDS = [
  "help",
  "whoami",
  "neofetch",
  "posts",
  "projects",
  "resume",
  "cd",
  "ls",
  "cat",
  "open",
  "theme",
  "coffee",
  "uptime",
  "sudo",
  "clear",
  "history",
  "echo",
  "exit",
];

const HELP: [string, string][] = [
  ["", "term-fg"],
  ["whoami         who is poking around", "term-fg"],
  ["neofetch       system info, but personal", "term-fg"],
  ["posts          recent blog posts", "term-fg"],
  ["projects       things i built", "term-fg"],
  ["resume         view my resume", "term-fg"],
  ["cd <page>      blog  projects  about  resume  donate", "term-fg"],
  ["ls / cat       list and read virtual files", "term-fg"],
  ["open <target>  github  linkedin  x  telegram  mail  resume.pdf", "term-fg"],
  ["theme <mode>   dark  light  toggle", "term-fg"],
  ["coffee         brew one", "term-fg"],
  ["uptime         how long you have been here", "term-fg"],
  ["sudo hire-me   the good stuff", "term-fg"],
  ["clear          clean slate", "term-fg"],
  ["", "term-fg"],
  ["hint: tab completes, arrows walk history, ctrl+l clears", "term-dim"],
  ["", "term-fg"],
];

let activeClockTimer: number | undefined;

function createEl<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string) {
  const node = document.createElement(tag);
  node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function createLink(text: string, href: string, external = true) {
  const a = createEl("a", "term-link", text);
  a.href = href;
  if (external) {
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  }
  return a;
}

function parsePayload(rootEl: HTMLElement): TerminalPayload {
  const raw = rootEl.dataset.terminalPayload;
  if (!raw) return { projects: [], posts: [], contacts: [] };

  try {
    return JSON.parse(raw) as TerminalPayload;
  } catch {
    return { projects: [], posts: [], contacts: [] };
  }
}

function mountHeroTerminal(rootEl: HTMLElement) {
  if (rootEl.dataset.ready) return;
  rootEl.dataset.ready = "1";

  const scrollEl = rootEl.querySelector<HTMLElement>("[data-terminal-scroll]");
  const out = rootEl.querySelector<HTMLElement>("[data-terminal-out]");
  const inputLine = rootEl.querySelector<HTMLElement>("[data-terminal-inputline]");
  const bufferEl = rootEl.querySelector<HTMLElement>("[data-terminal-buffer]");
  const cursorEl = rootEl.querySelector<HTMLElement>("[data-terminal-cursor]");
  const input = rootEl.querySelector<HTMLInputElement>("[data-terminal-input]");
  const clockEl = rootEl.querySelector<HTMLElement>("[data-terminal-clock]");

  if (!scrollEl || !out || !inputLine || !bufferEl || !cursorEl || !input || !clockEl) return;

  const payload = parsePayload(rootEl);

  // Drop template whitespace nodes so the prompt aligns flush with the left edge.
  for (const node of [...inputLine.childNodes]) {
    if (node.nodeType === Node.TEXT_NODE && !(node.textContent ?? "").trim()) {
      node.remove();
    }
  }

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const startedAt = performance.now();

  let busy = true;
  let booting = true;
  let skip = false;
  const history: string[] = [];
  let histIdx = 0;
  let draft = "";
  const queue: string[] = [];

  const sleep = (ms: number) =>
    skip || reduced
      ? Promise.resolve()
      : new Promise<void>((resolve) => {
          window.setTimeout(resolve, ms);
        });

  const toBottom = () => {
    scrollEl.scrollTop = scrollEl.scrollHeight;
  };

  const appendLine = (nodes: (string | Node)[], cls = "term-fg") => {
    const line = createEl("div", `term-line ${cls}`);
    line.append(...nodes);
    out.append(line);
    toBottom();
    return line;
  };

  const print = (text: string, cls = "term-fg", url?: string, external = true) => {
    appendLine(url ? [createLink(text, url, external)] : [text], cls);
  };

  const promptLine = (cmd?: string) => {
    const txt = createEl("span", "term-fg", cmd ?? "");
    appendLine([
      createEl("span", "term-accent", PROMPT_HOST),
      createEl("span", "term-dim", ":~$ "),
      txt,
    ]);
    return txt;
  };

  const typeCmd = async (cmd: string) => {
    const txt = promptLine();
    const cur = createEl("span", "term-cursor");
    txt.parentElement?.append(cur);
    for (const ch of cmd) {
      txt.textContent += ch;
      toBottom();
      if (skip || reduced) continue;
      await sleep(20 + Math.random() * 45);
    }
    cur.remove();
  };

  const uptimeStr = () => {
    const s = Math.floor((performance.now() - startedAt) / 1000);
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  };

  const currentTheme = () =>
    document.documentElement.classList.contains("dark") ? "dark" : "light";

  const setTheme = (rawMode: string) => {
    const current = currentTheme();
    const mode = rawMode === "toggle" ? (current === "dark" ? "light" : "dark") : rawMode;
    if (mode !== "dark" && mode !== "light") {
      print("usage: theme dark | light | toggle", "term-dim");
      return;
    }
    if (current === mode) {
      print(`theme is already ${mode}`, "term-dim");
      return;
    }

    const btn = document.querySelector<HTMLButtonElement>("[data-theme-toggle]");
    if (btn) {
      btn.click();
    } else {
      document.documentElement.classList.toggle("dark", mode === "dark");
      window.localStorage.setItem("theme", mode);
    }
    print(`theme -> ${mode}  [ok]`, "term-accent");
  };

  const hireMe = async () => {
    print("[sudo] password for visitor: ********", "term-dim");
    await sleep(500);
    print("access granted.", "term-accent");
    await sleep(400);
    print("routing you to my inbox...", "term-fg");
    window.open(TARGETS.mail, "_blank", "noopener");
    print("(nothing opened? run: open mail)", "term-dim");
  };

  const neofetch = async () => {
    const art = [
      "███╗   ███╗ ██████╗ ██╗  ██╗██╗  ██╗",
      "████╗ ████║██╔═══██╗██║  ██║╚██╗██╔╝",
      "██╔████╔██║██║   ██║███████║ ╚███╔╝ ",
      "██║╚██╔╝██║██║   ██║██╔══██║ ██╔██╗ ",
      "██║ ╚═╝ ██║╚██████╔╝██║  ██║██╔╝ ██╗",
    ];
    const info = [
      PROMPT_HOST,
      "--------------------------",
      "os: mohx.art (astro)",
      "shell: zsh (emulated)",
      `resolution: ${window.innerWidth}x${window.innerHeight}`,
      `uptime: ${uptimeStr()}`,
      `theme: ${currentTheme()}`,
      "coffee: refilling",
    ];

    const container = createEl("div", "term-neofetch");
    const artCol = createEl("div", "term-neofetch-art term-accent", art.join("\n"));
    const infoCol = createEl("div", "term-fg");
    container.append(artCol, infoCol);
    out.append(container);

    for (const row of info) {
      infoCol.append(createEl("div", "term-line", row));
      toBottom();
      await sleep(35);
    }
  };

  const argPool = (cmd: string): string[] => {
    if (cmd === "cat") return [...Object.keys(FILES), "contact.txt"];
    if (cmd === "cd") return Object.keys(ROUTES);
    if (cmd === "open") return Object.keys(TARGETS);
    if (cmd === "theme") return ["dark", "light", "toggle"];
    if (cmd === "sudo") return ["hire-me"];
    return [];
  };

  const run = async (raw: string) => {
    const cmd = raw.trim();
    const [name = "", ...args] = cmd.split(/\s+/);

    switch (name) {
      case "help":
      case "?":
        for (const [text, cls] of HELP) {
          print(text, cls);
          await sleep(14);
        }
        break;
      case "whoami":
        print("you are a curious human, most likely a developer.");
        print("you found the interactive corner of this site. nice.", "term-dim");
        break;
      case "neofetch":
        await neofetch();
        break;
      case "posts":
        if (payload.posts.length === 0) {
          print("no posts loaded. visit -> ", "term-dim", "/blog", false);
          break;
        }
        for (const post of payload.posts) {
          appendLine([createLink(post.title, `/blog/${post.id}`, false)]);
          await sleep(55);
        }
        print("all posts -> /blog", "term-dim", "/blog", false);
        break;
      case "projects":
        if (payload.projects.length === 0) {
          print("no projects loaded. visit -> /projects", "term-dim", "/projects", false);
          break;
        }
        for (const project of payload.projects) {
          appendLine([
            createLink(project.name, project.homepageUrl ?? project.githubUrl),
            createEl("span", "term-dim", project.description ? `  ${project.description}` : ""),
          ]);
          await sleep(60);
        }
        print("full list -> /projects", "term-dim", "/projects", false);
        break;
      case "resume":
        print("opening /resume ...", "term-fg");
        void navigate("/resume");
        break;
      case "cd": {
        const rawDest = (args[0] ?? "~").trim().toLowerCase();
        if (rawDest === "..") {
          print("cd ..", "term-accent");
          window.history.back();
          break;
        }
        const dest = rawDest === "/" ? "~" : rawDest.replace(/^\//, "");
        const route = ROUTES[dest];
        if (!route) {
          print(
            `cd: ${args[0] ?? "?"}: no such route (try: blog projects about resume donate)`,
            "term-dim"
          );
          break;
        }
        print(`navigating to ${route} ...`, "term-accent");
        void navigate(route);
        break;
      }
      case "ls":
        print(
          "about.txt  contact.txt  mission.txt  stack.json  blog/  projects/  resume/",
          "term-fg"
        );
        break;
      case "cat": {
        const file = args[0] ?? "";
        if (file === "contact.txt") {
          for (const item of payload.contacts) {
            appendLine([
              createEl("span", "term-dim", `${item.label.padEnd(9)} ->  `),
              createLink(item.text, item.href, !item.href.startsWith("/")),
            ]);
          }
        } else if (FILES[file]) {
          for (const line of FILES[file]) {
            print(line);
            await sleep(28);
          }
        } else {
          print(`cat: ${file || "?"}: no such file (try: ls)`, "term-dim");
        }
        break;
      }
      case "open": {
        const target = args[0] ?? "";
        const url = TARGETS[target];
        if (!url) {
          print(`open: unknown target (${Object.keys(TARGETS).join("  ")})`, "term-dim");
          break;
        }
        if (url.startsWith("/") && !url.endsWith(".pdf")) {
          print(`opening ${url} ...`, "term-fg");
          void navigate(url);
        } else {
          print(`opening ${target} -> ${url}`, "term-fg", url);
          window.open(url, "_blank", "noopener");
        }
        break;
      }
      case "theme":
        setTheme(args[0] ?? "toggle");
        break;
      case "coffee":
        print("        ) )");
        print("       ( (");
        print("     .........", "term-accent");
        print("     |       |]", "term-accent");
        print("     \\       /", "term-accent");
        print("      `-----'", "term-accent");
        print("fresh pot. careful, it's hot.", "term-dim");
        break;
      case "uptime":
        print(`session uptime ${uptimeStr()}  ·  bugs fixed: 0  ·  bugs created: ∞`);
        break;
      case "sudo":
        if (args[0] === "hire-me") await hireMe();
        else print("sudo: only 'sudo hire-me' is allowed here", "term-dim");
        break;
      case "clear":
        out.textContent = "";
        break;
      case "history":
        history.forEach((entry, idx) => print(`${idx + 1}.  ${entry}`, "term-dim"));
        break;
      case "echo":
        print(args.join(" "));
        break;
      case "exit":
      case "quit":
      case "logout":
        print("there is no exit. only ship.");
        break;
      case "vim":
      case "nvim":
        print("you are already inside nvim. you just can't leave.");
        break;
      case "rm":
        print("nice try. this site is immutable.");
        break;
      case "":
        break;
      default:
        print(`command not found: ${name}`, "term-fg");
        print("try 'help'", "term-dim");
    }
  };

  const submit = async (raw: string) => {
    promptLine(raw);
    const cmd = raw.trim();
    if (!cmd) return;

    history.push(cmd);
    histIdx = history.length;
    draft = "";

    if (busy) {
      queue.push(cmd);
      return;
    }

    busy = true;
    cursorEl.classList.add("term-cursor-busy");
    await run(cmd);
    while (queue.length > 0) {
      const next = queue.shift();
      if (next) await run(next);
    }
    cursorEl.classList.remove("term-cursor-busy");
    busy = false;
    histIdx = history.length;
    toBottom();
  };

  const complete = () => {
    const value = input.value;
    const parts = value.trimStart().split(/\s+/);
    const last = parts[parts.length - 1] ?? "";
    const first = parts[0] ?? "";
    const pool = parts.length <= 1 ? COMMANDS : argPool(first.toLowerCase());
    const matches = pool.filter((item) => item.startsWith(last));

    if (matches.length === 1 && matches[0]) {
      parts[parts.length - 1] = matches[0];
      input.value = parts.join(" ") + (parts.length === 1 ? " " : "");
    } else if (matches.length > 1) {
      if (value.trim()) promptLine(value);
      print(matches.join("   "), "term-dim");
    }
    bufferEl.textContent = input.value;
  };

  const endBoot = () => {
    if (booting) skip = true;
  };

  input.addEventListener("input", () => {
    bufferEl.textContent = input.value;
    toBottom();
    endBoot();
  });

  input.addEventListener("keydown", (e) => {
    endBoot();
    if (e.key === "Enter") {
      e.preventDefault();
      const value = input.value;
      input.value = "";
      bufferEl.textContent = "";
      void submit(value);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (histIdx === history.length) draft = input.value;
      if (histIdx > 0) {
        histIdx -= 1;
        input.value = history[histIdx] ?? "";
      }
      bufferEl.textContent = input.value;
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (histIdx < history.length) {
        histIdx += 1;
        input.value = history[histIdx] ?? draft;
        if (histIdx === history.length) draft = "";
      }
      bufferEl.textContent = input.value;
    } else if (e.key === "Tab") {
      e.preventDefault();
      complete();
    } else if (e.ctrlKey && e.key.toLowerCase() === "l") {
      e.preventDefault();
      out.textContent = "";
    } else if (e.ctrlKey && e.key.toLowerCase() === "c") {
      promptLine(`${input.value}^C`);
      input.value = "";
      bufferEl.textContent = "";
      toBottom();
    }
  });

  rootEl.addEventListener("click", (e) => {
    endBoot();
    if ((e.target as HTMLElement | null)?.closest("a")) return;
    if (window.getSelection()?.toString()) return;
    input.focus({ preventScroll: true });
  });

  const tick = () => {
    clockEl.textContent = new Date().toLocaleTimeString([], { hour12: false });
  };
  tick();
  if (activeClockTimer) window.clearInterval(activeClockTimer);
  activeClockTimer = window.setInterval(tick, 1000);

  const bootSequence = async () => {
    print(`Last login: ${new Date().toDateString()} on ttys001`, "term-dim");
    await sleep(450);
    await typeCmd("whoami");
    print("mohammed · full-stack & systems engineer · foss & linux");
    await sleep(300);
    await typeCmd("cat mission.txt");
    print("build tools developers love.");
    print("keep them fast, simple, and open.");
    await sleep(300);
    await typeCmd("./handover --keyboard");
    await sleep(400);
    print("ok. the keyboard is yours now.", "term-dim");
    print("type 'help' to explore.", "term-dim");
    booting = false;
    skip = false;
    busy = false;
    inputLine.hidden = false;
    toBottom();
  };

  void bootSequence();
}

export function initHeroTerminals() {
  document.querySelectorAll<HTMLElement>("[data-hero-terminal]").forEach(mountHeroTerminal);
}

export function teardownHeroTerminals() {
  if (activeClockTimer) {
    window.clearInterval(activeClockTimer);
    activeClockTimer = undefined;
  }
}
