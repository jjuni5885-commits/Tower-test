import { setSpriteSource } from '../render/tankArt';
// 지능형 에셋 로더: art/manifest.json에 있는 제미나이 그림을 먼저 쓰고, 없으면 벡터 폴백이 그린다
export interface ArtManifest {
  bg?: Record<string, string>;        // 맵 키 → 파일
  title?: string;                     // 타이틀 키아트
  sprites?: Record<string, { file: string; w: number; h: number; pivot?: [number, number] }>;
}

class AssetManager {
  images: Record<string, HTMLImageElement> = {};
  manifest: ArtManifest = {};
  ready = false;
  private base = 'art/';

  async init(): Promise<void> {
    try {
      const inline = (window as unknown as { __BOOMARC_ART?: ArtManifest }).__BOOMARC_ART;
      if (inline) { this.manifest = inline; this.base = ''; }
      else {
        const r = await fetch(this.base + 'manifest.json', { cache: 'no-cache' });
        if (r.ok) this.manifest = await r.json();
      }
    } catch { this.manifest = {}; }
    this.ready = true;
    // 배경과 타이틀은 미리 받아 둔다(없으면 조용히 폴백)
    const files = [this.manifest.title, ...Object.values(this.manifest.sprites ?? {}).map((s) => s.file), ...Object.values(this.manifest.bg ?? {})].filter(Boolean) as string[];
    await Promise.all(files.slice(0, 10).map((f) => this.load(f)));
    for (const f of files.slice(10)) void this.load(f);
  }

  load(file: string): Promise<HTMLImageElement | null> {
    if (this.images[file]) return Promise.resolve(this.images[file]);
    return new Promise((res) => {
      const im = new Image();
      im.onload = () => { this.images[file] = im; res(im); };
      im.onerror = () => res(null);
      im.src = file.startsWith('data:') ? file : this.base + file;
    });
  }

  get(file: string | undefined): HTMLImageElement | null {
    if (!file) return null;
    const im = this.images[file];
    if (im && im.complete && im.naturalWidth > 0) return im;
    if (!im) void this.load(file);
    return null;
  }
  sprite(key: string) { return this.get(this.manifest.sprites?.[key]?.file); }
  bg(mapBg: string) { return this.get(this.manifest.bg?.[mapBg]); }
  title() { return this.get(this.manifest.title); }
}

export const assets = new AssetManager();
setSpriteSource((k) => assets.sprite(k));
