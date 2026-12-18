import { StringDecoder } from "node:string_decoder";

/**
 * Cuts a CLI's output into lines, on `\n` only (MIN-1132). Node's `readline`
 * also cuts on a lone `\r`, U+2028 and U+2029, which JSON allows inside a
 * string: a message quoting one would arrive in two halves, and both would be
 * dropped. A character split across two chunks is put back together.
 */
export class LineSplitter {
  private readonly decoder = new StringDecoder("utf8");
  private parts: string[] = [];

  constructor(private readonly onLine: (line: string) => void) {}

  push(chunk: Buffer): void {
    const pieces = this.decoder.write(chunk).split("\n");
    // Pieces of one long line are joined once, at its end.
    for (const piece of pieces.slice(0, -1)) {
      this.parts.push(piece);
      this.flush();
    }
    const rest = pieces[pieces.length - 1];
    if (rest) this.parts.push(rest);
  }

  /** The output ended: a last line without `\n` still counts. */
  end(): void {
    const rest = this.decoder.end();
    if (rest) this.parts.push(rest);
    if (this.parts.length > 0) this.flush();
  }

  private flush(): void {
    const line = this.parts.join("").replace(/\r$/, "");
    this.parts = [];
    this.onLine(line);
  }
}
