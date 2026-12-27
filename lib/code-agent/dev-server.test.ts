import { describe, expect, it } from "vitest";
import {
  isLoopbackPage,
  announcedServerUrls, DevServerAddresses, devServerCommandUrl, isDevServerCommand, mayPrintServerUrl, mentionedServerUrl,
} from "./dev-server";

describe("isDevServerCommand", () => {
  it.each([
    "npm run dev",
    "pnpm dev",
    "yarn start",
    "bun run dev:web",
    "pnpm --filter web dev",
    "npm --prefix apps/web run dev -- --port 4000",
    "cd /tmp/app && npm run dev > /tmp/dev.log 2>&1",
    "cd /tmp/app; git status --short; npm run dev >/tmp/dev.log 2>&1",
    "(APP_URL=http://localhost:3000 npm run dev > /tmp/dev.log 2>&1)",
    "PORT=3010 npx next dev -p 3010",
    "npx -y vite --host",
    "./node_modules/.bin/vite preview",
    "npm run dev 2>&1 | tee dev.log",
    "npm run dev; echo \"exit $?\"",
    "npm run dev &\nwait",
    "python3 -m http.server 8765 --bind 127.0.0.1",
    "python manage.py runserver",
    "uv run uvicorn app:main --reload",
    "bundle exec rails s",
    "php artisan serve",
    "node server.js",
    "NODE_ENV=development \\\n  npm run dev",
  ])("recognizes %s", (command) => {
    expect(isDevServerCommand(command)).toBe(true);
  });

  it.each([
    "",
    "npm run build",
    "npm test",
    "npm install vite",
    "vite build",
    "next build && next lint",
    "npm run dev:build",
    "echo \"npm run dev\"",
    "grep -rn 'npm run dev' docs",
    "git commit -m \"docs: npm run dev; npm start\"",
    "tail -f dev.log",
    // The body of a heredoc is a file, not a command.
    "cat > run.sh <<'EOF'\nnpm run dev\nEOF",
    // The command lasts as long as the tests, not as the server.
    "npm run dev & sleep 5; npx playwright test",
    "npx vitest --watch",
  ])("leaves out %j", (command) => {
    expect(isDevServerCommand(command)).toBe(false);
  });
});

describe("devServerCommandUrl", () => {
  it.each([
    ["npx next dev -p 3123 > dev.log 2>&1", "http://localhost:3123"],
    ["npm run dev -- --port=4000", "http://localhost:4000"],
    ["PORT=3010 npm run dev", "http://localhost:3010"],
    ["python3 -m http.server 8765 --bind 127.0.0.1", "http://localhost:8765"],
    ["python manage.py runserver 0.0.0.0:8000", "http://localhost:8000"],
    ["php -S localhost:8080 -t public", "http://localhost:8080"],
    ["gunicorn app:main --bind 0.0.0.0:9000", "http://localhost:9000"],
    ["npm run dev", null],
    ["npm run dev -- --port 99999", null],
    // The port of another program of the same command.
    ["ssh -p 2222 host true; npm run dev", null],
  ])("reads the port of %s", (command, url) => {
    expect(devServerCommandUrl(command)).toBe(url);
  });
});

describe("announcedServerUrls", () => {
  it.each([
    ["▲ Next.js 16.4.0\n- Local:         http://localhost:3000\n- Network:       http://192.168.1.50:3000", ["http://localhost:3000"]],
    ["  \u001b[32m➜\u001b[39m  \u001b[1mLocal\u001b[22m:   \u001b[36mhttp://localhost:\u001b[1m5173\u001b[22m/app/\u001b[39m", ["http://localhost:5173/app"]],
    ["INFO: Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)", ["http://localhost:8000"]],
    ["Serving HTTP on 0.0.0.0 port 8765 (http://0.0.0.0:8765/) ...", ["http://localhost:8765"]],
    ["Local: https://localhost:3443", ["https://localhost:3443"]],
    ["Local: https://localhost.example.com:3000", []],
    ["Listening on http://192.168.1.50:3000", []],
    ["Another server is running. You can access the existing server at http://localhost:3000", []],
    ["const url = \"http://localhost:54321\";", []],
  ])("reads %j", (output, urls) => {
    expect(announcedServerUrls(output)).toEqual(urls);
  });
});

it("reads the address a message names, without its page", () => {
  expect(mentionedServerUrl("The page is at http://localhost:3000/settings?tab=ai.")).toBe("http://localhost:3000");
  expect(mentionedServerUrl("See https://example.com:3000")).toBeNull();
});

it("looks for an address in logs, not in the files that document one", () => {
  expect(mayPrintServerUrl({ kind: "read", path: "/tmp/tasks/b1.output" })).toBe(true);
  expect(mayPrintServerUrl({ kind: "read", path: "README.md" })).toBe(false);
  expect(mayPrintServerUrl({ kind: "search", query: "localhost" })).toBe(false);
});

describe("DevServerAddresses", () => {
  const urls = (servers: DevServerAddresses) => Object.fromEntries(servers.entries());

  it("prefers the line a server printed to the port asked for", () => {
    const servers = new DevServerAddresses();
    servers.started("web", "npx vite --port 5173");
    servers.announced(["http://localhost:5174"]);
    expect(urls(servers)).toEqual({ web: "http://localhost:5174" });
    // The log read again, or the log of something else, changes nothing.
    servers.announced(["http://localhost:9999"]);
    expect(urls(servers)).toEqual({ web: "http://localhost:5174" });
  });

  it("gives each of several servers its own address", () => {
    const servers = new DevServerAddresses();
    servers.started("api", "npx next dev -p 4000");
    servers.started("web", "npm run dev");
    servers.announced(["http://localhost:4000", "http://localhost:3000"]);
    expect(urls(servers)).toEqual({ api: "http://localhost:4000", web: "http://localhost:3000" });
  });

  it("takes the address of a message only when one server lacks one", () => {
    const one = new DevServerAddresses();
    one.started("web", "npm run dev");
    one.mentioned("The app runs at http://localhost:3000/login.");
    expect(urls(one)).toEqual({ web: "http://localhost:3000" });

    const two = new DevServerAddresses();
    two.started("web", "npm run dev");
    two.started("docs", "npm run dev");
    two.mentioned("The app runs at http://localhost:3000.");
    expect(urls(two)).toEqual({ web: null, docs: null });
  });

  it("gives nothing to a server that ended", () => {
    const servers = new DevServerAddresses();
    servers.started("web", "npm run dev");
    servers.ended("web");
    servers.announced(["http://localhost:3000"]);
    expect(urls(servers)).toEqual({ web: null });
  });
});

describe("isLoopbackPage", () => {
  it("accepts web pages of this computer alone", () => {
    for (const url of ["http://localhost:3000", "https://127.0.0.1:8443/login", "http://[::1]:5173/"]) {
      expect(isLoopbackPage(url), url).toBe(true);
    }
    for (const url of ["https://example.com", "http://localhost.example.com", "http://127.0.0.1.example.com", "http://localhost@example.com",
      "http://192.168.1.50:3000", "file:///etc/hosts", "chrome-error://chromewebdata/", "about:blank", ""]) {
      expect(isLoopbackPage(url), url).toBe(false);
    }
  });
});
