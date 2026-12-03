import { defineConfig, type Plugin } from 'vite';

// 빌드 결과 JS를 index.html 안에 넣어 boomarc/index.html 한 파일로 만든다(그림은 art/ 폴더)
function inlineJs(): Plugin {
  return {
    name: 'inline-js',
    enforce: 'post',
    generateBundle(_o, bundle) {
      const html = Object.values(bundle).find((b) => b.fileName === 'index.html');
      if (!html || html.type !== 'asset') return;
      let src = String(html.source);
      for (const [name, chunk] of Object.entries(bundle)) {
        if (chunk.type !== 'chunk') continue;
        const tag = new RegExp(`<script[^>]*src="[^"]*${chunk.fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*></script>`);
        const code = chunk.code.replace(/<\/script/g, '<\\/script');
        src = src.replace(tag, () => `<script type="module">${code}</script>`);
        delete bundle[name];
      }
      html.source = src;
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [inlineJs()],
  build: {
    outDir: '..',
    emptyOutDir: false,
    assetsDir: 'js',
    target: 'es2019',
    modulePreload: false,
    reportCompressedSize: false,
  },
});
