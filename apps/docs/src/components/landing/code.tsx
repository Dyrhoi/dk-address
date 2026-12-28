import { Check, Copy } from "lucide-react";
import {
  Children,
  Fragment,
  isValidElement,
  useEffect,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";

/*
 * The landing page's code comes from small MDX files, so Fumadocs highlights it at build time like
 * the docs' code blocks. A component in the MDX wraps the code blocks and gets them as elements:
 * `<pre>` with a `<code>`, which holds one `<span class="line">` per line.
 */

type Props = { children?: ReactNode; className?: string; style?: CSSProperties };
export type CodeElement = ReactElement<Props>;

/** The elements among a component's MDX children, in order. MDX wraps each code block in a fragment. */
export function codeBlocks(children: ReactNode): CodeElement[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement<Props>(child)) return [];
    return child.type === Fragment ? codeBlocks(child.props.children) : [child];
  });
}

/** The `<span class="line">` elements of a highlighted code block. */
export function linesOf(pre: CodeElement): CodeElement[] {
  const code = codeBlocks(pre.props.children)[0];
  return code ? codeBlocks(code.props.children) : [];
}

/** The text of an element, for copying and diffing. */
export function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<Props>(node)) return textOf(node.props.children);
  return "";
}

/** The whole code block as text, a line each. */
export function sourceOf(pre: CodeElement): string {
  return linesOf(pre).map(textOf).join("\n");
}

/** Copies a file's code, for the bar above it. */
export function CopyButton({ text, file }: { text: string; file: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <button
      type="button"
      aria-label={copied ? "Kopieret" : `Kopiér ${file}`}
      onClick={() => {
        void navigator.clipboard.writeText(text).then(() => setCopied(true));
      }}
      className="grid size-7 place-items-center rounded-md text-fd-muted-foreground transition-[transform,background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-fd-accent hover:text-fd-accent-foreground focus-visible:outline-2 focus-visible:outline-fd-ring active:scale-[0.97]"
    >
      {copied ? (
        <Check aria-hidden="true" className="size-3.5" />
      ) : (
        <Copy aria-hidden="true" className="size-3.5" />
      )}
    </button>
  );
}

export type DiffLine = { op: "keep" | "remove" | "add"; line: CodeElement; key: string };

/** The lines of `before` and `after` as one list, matched by the longest common subsequence. */
export function diffLines(before: CodeElement[], after: CodeElement[]): DiffLine[] {
  const a = before.map(textOf);
  const b = after.map(textOf);
  // lengths[i][j]: the longest common run of a[i..] and b[j..].
  const lengths = Array.from({ length: a.length + 1 }, () => Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lengths[i]![j] =
        a[i] === b[j]
          ? lengths[i + 1]![j + 1]! + 1
          : Math.max(lengths[i + 1]![j]!, lengths[i]![j + 1]!);
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      lines.push({ op: "keep", line: after[j]!, key: `keep-${i}-${j}` });
      i++;
      j++;
    } else if (j < b.length && (i === a.length || lengths[i]![j + 1]! >= lengths[i + 1]![j]!)) {
      lines.push({ op: "add", line: after[j]!, key: `add-${j}` });
      j++;
    } else {
      lines.push({ op: "remove", line: before[i]!, key: `remove-${i}` });
      i++;
    }
  }
  // Removals read before the additions that replace them.
  return groupRemovalsFirst(lines);
}

function groupRemovalsFirst(lines: DiffLine[]): DiffLine[] {
  const result: DiffLine[] = [];
  let run: DiffLine[] = [];
  const flush = () => {
    result.push(...run.filter((line) => line.op === "remove"));
    result.push(...run.filter((line) => line.op === "add"));
    run = [];
  };
  for (const line of lines) {
    if (line.op === "keep") {
      flush();
      result.push(line);
    } else {
      run.push(line);
    }
  }
  flush();
  return result;
}
