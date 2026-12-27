// avatar-boot.mjs — graba la animación de arranque del avatar (boot.html)
// con Playwright recordVideo → social/avatar/boot.mp4
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, renameSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(RAIZ, 'social/avatar');
const FF = join(RAIZ, 'scripts/tools/ffmpeg/bin/ffmpeg.exe');

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({
	viewport: { width: 1080, height: 1920 },
	recordVideo: { dir: OUT, size: { width: 1080, height: 1920 } }
});
const p = await ctx.newPage();
await p.goto(`file:///${join(OUT, 'boot.html').replace(/\\/g, '/')}`);
await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(2900); // animación 2.6s + margen de screencast
await ctx.close();
await browser.close();

const webm = readdirSync(OUT).find((x) => x.endsWith('.webm'));
if (!webm) throw new Error('no se generó el webm');
if (existsSync(`${OUT}/boot.mp4`)) unlinkSync(`${OUT}/boot.mp4`);
execFileSync(FF, ['-y', '-v', 'error', '-i', `${OUT}/${webm}`,
	'-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', `${OUT}/boot.mp4`]);
unlinkSync(`${OUT}/${webm}`);
console.log('boot.mp4 listo');
