#!/usr/bin/env bun
/**
 * Probe the raw KDS Adressevælger API (https://adressevaelger.dk).
 *
 * This deliberately talks to the API directly, not through @repo/adressevaelger,
 * so it shows what KDS actually returns. Use it to explore quirks and to record
 * test fixtures.
 *
 *   bun scripts/probe.ts search "Vesterbrogade 28 1620"
 *   bun scripts/probe.ts search "Vesterbrog" --kind accessAddress --param kommunekode=0101
 *   bun scripts/probe.ts get address 0a3f50a1-919f-32b8-e044-0003ba298018 --shape
 *   bun scripts/probe.ts get accessAddress 0a3f507b-234e-32b8-e044-0003ba298018 --units
 *   bun scripts/probe.ts get street 60c6e9dd-9655-4d19-8df8-648ad40c1baf --house-numbers
 *   bun scripts/probe.ts path "adresser?id_lokalids=<id>,<id>"
 *
 * Flags:
 *   --kind address|accessAddress   search /adresser (default) or /husnumre
 *   --param key=value              extra query parameter, repeatable
 *   --raw                          print the JSON body
 *   --shape                        print the key tree of the JSON body
 *   --save <file>                  write the response (status, url, body) as JSON
 *   --n <rows>                     search rows to print (default 12)
 *   --token <token>                token to send, or "none" to omit it
 */

const BASE_URL = "https://adressevaelger.dk";

type Flags = {
  kind: "address" | "accessAddress";
  params: [string, string][];
  raw: boolean;
  shape: boolean;
  save: string | undefined;
  rows: number;
  token: string;
  units: boolean;
  houseNumbers: boolean;
};

function parseArgs(argv: string[]): { positional: string[]; flags: Flags } {
  const positional: string[] = [];
  const flags: Flags = {
    kind: "address",
    params: [],
    raw: false,
    shape: false,
    save: undefined,
    rows: 12,
    token: "adressevaelger123",
    units: false,
    houseNumbers: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    const next = () => {
      const value = argv[++i];
      if (value === undefined) throw new Error(`${arg} needs a value`);
      return value;
    };
    switch (arg) {
      case "--kind": {
        const kind = next();
        if (kind !== "address" && kind !== "accessAddress") {
          throw new Error(`--kind must be address or accessAddress, got ${kind}`);
        }
        flags.kind = kind;
        break;
      }
      case "--param": {
        const pair = next();
        const eq = pair.indexOf("=");
        if (eq < 1) throw new Error(`--param needs key=value, got ${pair}`);
        flags.params.push([pair.slice(0, eq), pair.slice(eq + 1)]);
        break;
      }
      case "--raw":
        flags.raw = true;
        break;
      case "--shape":
        flags.shape = true;
        break;
      case "--save":
        flags.save = next();
        break;
      case "--n":
        flags.rows = Number(next());
        break;
      case "--token":
        flags.token = next();
        break;
      case "--units":
        flags.units = true;
        break;
      case "--house-numbers":
        flags.houseNumbers = true;
        break;
      default:
        if (arg.startsWith("--")) throw new Error(`Unknown flag ${arg}`);
        positional.push(arg);
    }
  }
  return { positional, flags };
}

function buildUrl(path: string, params: [string, string][], token: string): string {
  const query = [...params];
  if (token !== "none") query.push(["token", token]);
  const separator = path.includes("?") ? "&" : "?";
  const encoded = query.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&");
  return `${BASE_URL}/${path.replace(/^\/+/, "")}${encoded ? separator + encoded : ""}`;
}

function printShape(value: unknown, indent = "", key = "root"): void {
  if (Array.isArray(value)) {
    console.log(`${indent}${key}: array(${value.length})`);
    if (value.length > 0) printShape(value[0], `${indent}  `, "[0]");
    return;
  }
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (key === "geometri") {
      const crs = (record.crs as { properties?: { name?: string } } | undefined)?.properties?.name;
      console.log(`${indent}${key}: { type: ${String(record.type)}, crs: ${crs} }`);
      return;
    }
    console.log(`${indent}${key}:`);
    for (const [childKey, child] of Object.entries(record)) {
      printShape(child, `${indent}  `, childKey);
    }
    return;
  }
  console.log(`${indent}${key}: ${JSON.stringify(value)}`);
}

function printSearchRows(body: { fund?: Record<string, unknown>[] }, rows: number): void {
  const { fund, ...rest } = body;
  console.log("top:", JSON.stringify(rest));
  if (!Array.isArray(fund)) return;
  const counts: Record<string, number> = {};
  for (const hit of fund) {
    const type = String(hit.type);
    counts[type] = (counts[type] ?? 0) + 1;
  }
  console.log(`fund: ${fund.length} ${JSON.stringify(counts)}`);
  for (const hit of fund.slice(0, rows)) {
    const { id, type, titel, ...fields } = hit;
    console.log(
      `  ${String(type).padEnd(22)} ${JSON.stringify(titel).padEnd(48)} ${String(id ?? "-")} ${JSON.stringify(fields)}`,
    );
  }
}

async function main(): Promise<void> {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const [command, ...args] = positional;

  let path: string;
  const params = [...flags.params];
  switch (command) {
    case "search": {
      const text = args.join(" ");
      if (!text) throw new Error("search needs a text");
      path = `${flags.kind === "address" ? "adresser" : "husnumre"}/soeg`;
      params.unshift(["tekst", text]);
      break;
    }
    case "get": {
      const [what, id] = args;
      if (!what || !id) throw new Error("get needs <address|accessAddress|street> <id>");
      const collection = {
        address: "adresser",
        accessAddress: "husnumre",
        street: "navngivenvejpostnumre",
      }[what];
      if (!collection) throw new Error(`get: unknown kind ${what}`);
      path = `${collection}/${id}`;
      if (flags.units) path += "/adresser";
      if (flags.houseNumbers) path += "/husnumre";
      break;
    }
    case "path": {
      const [rawPath] = args;
      if (!rawPath) throw new Error("path needs a path, e.g. adresser?id_lokalids=a,b");
      path = rawPath;
      break;
    }
    default:
      console.log("Usage: bun scripts/probe.ts <search|get|path> … (see the header of this file)");
      process.exit(command ? 1 : 0);
  }

  const url = buildUrl(path, params, flags.token);
  const started = performance.now();
  const response = await fetch(url);
  const text = await response.text();
  const elapsed = Math.round(performance.now() - started);
  console.log(
    `# ${response.status} ${elapsed}ms ${text.length}B ${response.headers.get("content-type") ?? "-"} ${url}`,
  );

  let body: unknown = text;
  try {
    body = JSON.parse(text);
  } catch {
    // KDS returns plain-text (text/html) error bodies and empty 404 bodies.
  }

  if (flags.save) {
    await Bun.write(
      flags.save,
      `${JSON.stringify({ url, status: response.status, body }, null, 2)}\n`,
    );
    console.log(`saved ${flags.save}`);
  }

  if (typeof body === "string") {
    console.log(body ? body.slice(0, 500) : "(empty body)");
  } else if (flags.raw) {
    console.log(JSON.stringify(body, null, 2));
  } else if (flags.shape) {
    printShape(body);
  } else if (command === "search") {
    printSearchRows(body as { fund?: Record<string, unknown>[] }, flags.rows);
  } else {
    printShape(body);
  }
}

await main();
