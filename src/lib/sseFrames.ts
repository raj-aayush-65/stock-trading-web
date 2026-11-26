/** Bounded SSE framing shared by authenticated feature clients. */
export class SseFrames {
  private buffer = '';
  push(fragment: string): string[] {
    this.buffer += fragment;
    this.buffer = this.buffer.replace(/\r\n/g, '\n');
    const frames: string[] = [];
    let separator = this.buffer.indexOf('\n\n');
    while (separator !== -1) {
      if (separator > 65536) throw new Error('Stream frame too large');
      frames.push(this.buffer.slice(0, separator));
      this.buffer = this.buffer.slice(separator + 2);
      separator = this.buffer.indexOf('\n\n');
    }
    if (this.buffer.length > 65536) throw new Error('Stream frame too large');
    return frames;
  }
  flush(): string[] {
    const value = this.buffer.trim();
    this.buffer = '';
    return value ? [value] : [];
  }
}
