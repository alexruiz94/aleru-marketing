#!/usr/bin/env python3
"""Montaje de capítulo del cómic LA ESQUINA.

Lee social/comics/<ep>/guion.json y monta:
  clips/cNN.mp4   — cuadro animado i2v (o captura real → zoompan si la
                    línea trae "captura": "capturas/archivo.png")
  voces/vNN-*.mp3 — voz edge-tts de la línea (node scripts/voces.mjs)
  paneles/overlay-NN.png — splash de globo transparente (globos.mjs --overlay)
→ <ep>-capitulo.mp4 (1080×1920) con fades a ink, bug de marca,
  música de cama y tarjeta final + voz de cierre.

Uso: python scripts/capitulo.py ep01-el-cuaderno
"""
import subprocess, os, sys, json

EP = sys.argv[1] if len(sys.argv) > 1 else None
if not EP:
    print('uso: python capitulo.py <episodio>'); sys.exit(1)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FF = os.path.join(ROOT, 'scripts/tools/ffmpeg/bin/ffmpeg.exe')
FP = os.path.join(ROOT, 'scripts/tools/ffmpeg/bin/ffprobe.exe')
EP_DIR = os.path.join(ROOT, 'social/comics', EP)
TMP = os.path.join(ROOT, 'social/temp/capitulo', EP)
os.makedirs(TMP, exist_ok=True)

guion = json.load(open(os.path.join(EP_DIR, 'guion.json'), encoding='utf8'))
MUSIC = os.path.join(ROOT, 'social/audio/curiosity.mp3')
BUG = os.path.join(ROOT, 'brand/avatar-admin-esmeralda.png')
CARD = os.path.join(ROOT, 'social/temp/comic', f'{EP}-card.png')
CIERRE = os.path.join(EP_DIR, 'voces/v99-cierre.mp3')
OUT = os.path.join(EP_DIR, f'{EP}-capitulo.mp4')
FPS = 30


def dur(path):
    return float(subprocess.check_output(
        [FP, '-v', 'quiet', '-show_entries', 'format=duration', '-of', 'csv=p=0', path]))


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(r.stderr[-2500:]); sys.exit(1)


def clip_de(linea, i):
    """Orden de fuentes por línea:
    1. 'captura' en el guion → PNG real del producto (zoompan + blur-pad,
       la UI queda fiel)
    2. clips/cNN.mp4 → clip i2v ya generado (fal, opcional)
    3. paneles-v/cNN.png → cuadro 9:16 animado local con zoompan Ken Burns
       (alterna in/out por cuadro, gratis)
    """
    stem = os.path.basename(linea['pagina']).replace('-final.png', '')
    if 'captura' in linea:
        src = os.path.join(EP_DIR, linea['captura'])
        out = os.path.join(TMP, f'cap-{stem}.mp4')
        if not os.path.exists(out):
            run([FF, '-y', '-loop', '1', '-framerate', str(FPS), '-i', src,
                 '-filter_complex',
                 '[0:v]split[m][b];'
                 '[b]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,gblur=sigma=35[bg];'
                 '[m]scale=960:-1[fg];'
                 '[bg][fg]overlay=(W-w)/2:(H-h)/2-260,'
                 "zoompan=z='1+0.0007*on':d=1:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1080x1920,"
                 'format=yuv420p,setsar=1[v]',
                 '-map', '[v]', '-t', '6', '-r', str(FPS),
                 '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', out])
        return out
    clip = os.path.join(EP_DIR, 'clips', stem + '.mp4')
    if os.path.exists(clip):
        return clip
    src = os.path.join(EP_DIR, 'paneles-v', stem + '.png')
    out = os.path.join(TMP, f'kb-{stem}.mp4')
    if not os.path.exists(out):
        num = int(stem[1:])
        z = "min(zoom+0.0008,1.14)" if num % 2 else "if(eq(on,1),1.14,max(zoom-0.0008,1.0))"
        run([FF, '-y', '-loop', '1', '-framerate', str(FPS), '-i', src,
             '-vf',
             f"scale=1080:1920,zoompan=z='{z}':x='iw/2-(iw/zoom/2)':"
             f"y='ih/2-(ih/zoom/2)':d={6*FPS}:s=1080x1920:fps={FPS},format=yuv420p,setsar=1",
             '-t', '6', '-r', str(FPS),
             '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', out])
    return out


# 1) segmentos: clip + voz + splash de globo
segs = []
for i, l in enumerate(guion['lineas']):
    c = clip_de(l, i)
    v = os.path.join(EP_DIR, 'voces', f"v{i:02d}-{l['voz']}.mp3")
    ov = os.path.join(EP_DIR, 'paneles', f'overlay-{i:02d}.png')
    for f in (c, v):
        if not os.path.exists(f):
            print(f'FALTA {f}'); sys.exit(1)
    seg_d = max(dur(c), dur(v) + 0.7)
    extra = max(0.0, seg_d - dur(c))
    out = os.path.join(TMP, f'seg{i:02d}.mp4')
    if os.path.exists(out):  # cache: borra el seg para re-renderizarlo
        segs.append(out); print(f'seg{i:02d} cached'); continue
    has_ov = os.path.exists(ov)
    vf = ('[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,'
          f'tpad=stop_mode=clone:stop=-1:stop_duration={extra}[m];')
    if has_ov:
        vf += ('[2:v]format=rgba,'
               f'fade=t=in:st=0.3:d=0.25:alpha=1,fade=t=out:st={seg_d-0.35}:d=0.3:alpha=1[ov];'
               '[m][ov]overlay=0:0[m2];')
    else:
        vf += '[m]copy[m2];'
    vf += (f'[m2]fade=t=in:st=0:d=0.25,fade=t=out:st={seg_d-0.3}:d=0.3:color=0x0C1F18,'
           'format=yuv420p,setsar=1[v];'
           '[1:a]adelay=160|160,apad[a]')
    inputs = [FF, '-y', '-i', c, '-i', v]
    if has_ov:
        inputs += ['-loop', '1', '-i', ov]
    run(inputs + ['-filter_complex', vf, '-map', '[v]', '-map', '[a]',
                  '-t', str(seg_d), '-r', str(FPS),
                  '-c:v', 'libx264', '-preset', 'fast', '-crf', '20',
                  '-c:a', 'aac', '-shortest', out])
    segs.append(out)
    print(f"seg{i:02d} {os.path.basename(c)}+{l['voz']} = {seg_d:.1f}s")

# 2) tarjeta final (ink + wordmark) + voz de cierre
card = os.path.join(TMP, 'card.mp4')
card_inputs = [FF, '-y', '-loop', '1', '-i', CARD]
if os.path.exists(CIERRE):
    card_inputs += ['-i', CIERRE]
else:
    card_inputs += ['-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo']
run(card_inputs + [
    '-filter_complex',
    '[0:v]fade=t=in:st=0:d=0.4,format=yuv420p,setsar=1[v];[1:a]adelay=500|500,apad[a]',
    '-map', '[v]', '-map', '[a]', '-t', '4', '-r', str(FPS),
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-c:a', 'aac', card])
segs.append(card)

# 3) concat + bug de marca + música de cama
lst = os.path.join(TMP, 'list.txt')
open(lst, 'w').write(''.join(f"file '{s}'\n" for s in segs))
cat = os.path.join(TMP, 'cat.mp4')
run([FF, '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', cat])

total = dur(cat)
run([FF, '-y', '-i', cat, '-i', MUSIC, '-i', BUG,
     '-filter_complex',
     '[2:v]scale=88:-1[bug];[0:v][bug]overlay=W-w-42:42:eval=init[v];'
     f'[1:a]volume=0.13,afade=t=out:st={total-2.4}:d=2.4[m];'
     '[0:a][m]amix=inputs=2:duration=first:dropout_transition=0[a]',
     '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'fast',
     '-crf', '20', '-c:a', 'aac', '-t', str(total), OUT])
print('DONE', OUT, f'{total:.1f}s')
