import { AlphaTabApi, importer, PlayerMode, Settings } from "@coderline/alphatab";

/**
 * Cria um renderizador alphaTab (pauta + tablatura) com o próprio motor de áudio do alphaTab
 * (ADR-008): toca a partir do mesmo MusicXML exportado, com soundfont embutido no build, sem
 * depender de rede.
 */
export function createScoreRenderer(element: HTMLElement) {
  const settings = new Settings();
  settings.player.playerMode = PlayerMode.EnabledSynthesizer;
  // fonte e soundfont ficam na raiz do site (copiados pelo plugin vite), não ao lado do pacote JS
  settings.core.fontDirectory = `${import.meta.env.BASE_URL}font/`;
  settings.player.soundFont = `${import.meta.env.BASE_URL}soundfont/sonivox.sf3`;
  const api = new AlphaTabApi(element, settings); // perfil padrão já traz pauta + tablatura

  function colors(vars: { text: string; text2: string; textMuted: string; border: string; accentBg: string }) {
    const parse = (hex: string) => {
      const n = parseInt(hex.replace("#", ""), 16);
      return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
    };
    const Color = api.settings.display.resources.mainGlyphColor.constructor as new (r: number, g: number, b: number, a: number) => unknown;
    const color = (hex: string) => { const { r, g, b } = parse(hex); return new Color(r, g, b, 255); };
    const r = api.settings.display.resources as unknown as Record<string, unknown>;
    r.mainGlyphColor = color(vars.text);
    r.secondaryGlyphColor = color(vars.text2);
    r.scoreInfoColor = color(vars.text);
    r.staffLineColor = color(vars.border);
    r.barSeparatorColor = color(vars.border);
    r.barNumberColor = color(vars.textMuted);
    r.selectionColor = color(vars.accentBg);
    r.mainGlyphColorMuted = color(vars.textMuted);
    api.updateSettings();
    api.render();
  }

  function loadMusicXml(xml: string) {
    const score = importer.ScoreLoader.loadScoreFromBytes(new TextEncoder().encode(xml), api.settings);
    api.renderScore(score);
  }

  return { api, colors, loadMusicXml, destroy: () => api.destroy() };
}
