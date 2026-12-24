#!/usr/bin/env python3
"""Montaje miniserie: clips i2v + voces Eleven -> episodio 1080x1920."""
import subprocess, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FF = os.path.join(ROOT, 'scripts/tools/ffmpeg/bin/ffmpeg.exe')
FP = os.path.join(ROOT, 'scripts/tools/ffmpeg/bin/ffprobe.exe')
EP = os.path.join(ROOT, 'social/comics/ep03-nochebuena')
TMP = os.path.join(ROOT, 'social/temp/miniserie')
os.makedirs(TMP, exist_ok=True)

SEGS = [  # (clip, voz)
    ('c01', 'v00-narr'), ('c02', 'v01-valeria'), ('c06', 'v02-mateo'),
    ('c07', 'v03-carmen'), ('c08', 'v04-narr'), ('c09', 'v05-mateo'),
    ('c11', 'v06-valeria'), ('c12', 'v07-mateo'), ('c13', 'v08-narr'),
    ('c15', 'v09-carmen'), ('c16', 'v10-narr'), ('c17', 'v11-narr'),
]
MUSIC = os.path.join(ROOT, 'social/audio/lets-all-dance-this-christmas.mp3')
BUG = os.path.join(ROOT, 'brand/avatar-admin-esmeralda.png')
OUT = os.path.join(EP, 'ep03-nochebuena-miniserie.mp4')


def dur(path):
    return float(subprocess.check_output(
        [FP, '-v', 'quiet', '-show_entries', 'format=duration', '-of', 'csv=p=0', path]))


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(r.stderr[-2000:]); sys.exit(1)


# 1) segmentos normalizados 1080x1920 (blur-pad) + voz
segs = []
for i, (clip, voz) in enumerate(SEGS):
    c = os.path.join(EP, 'clips', clip + '.mp4')
    v = os.path.join(EP, 'voces', voz + '.mp3')
    seg_d = max(dur(c), dur(v) + 0.6)
    extra = max(0.0, seg_d - dur(c))
    out = os.path.join(TMP, f'seg{i:02d}.mp4')
    if os.path.exists(out):  # cache: borra el seg para re-renderizarlo
        segs.append(out); print(f'seg{i:02d} cached'); continue
    vf = ('[0:v]split[m][b];'
          '[b]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,gblur=sigma=35[bg];'
          '[m]scale=1080:1920:force_original_aspect_ratio=decrease[fg];'
          f'[bg][fg]overlay=(W-w)/2:(H-h)/2,tpad=stop_mode=clone:stop=-1:stop_duration={extra},'
          f'fade=t=in:st=0:d=0.25,fade=t=out:st={seg_d-0.3}:d=0.3:color=0x0C1F18,format=yuv420p,setsar=1[v];'
          '[1:a]adelay=160|160,apad[a]')
    run([FF, '-y', '-i', c, '-i', v, '-filter_complex', vf,
         '-map', '[v]', '-map', '[a]', '-t', str(seg_d), '-r', '30',
         '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-c:a', 'aac', '-shortest', out])
    segs.append(out)
    print(f'seg{i:02d} {clip}+{voz} = {seg_d:.1f}s')

# 2) tarjeta final: card.png (ink + wordmark) -> segmento
card = os.path.join(TMP, 'card.mp4')
run([FF, '-y', '-loop', '1', '-i', os.path.join(TMP, 'card.png'),
     '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo',
     '-filter_complex', '[0:v]fade=t=in:st=0:d=0.4,format=yuv420p,setsar=1[v]',
     '-map', '[v]', '-map', '1:a', '-t', '3.4', '-r', '30',
     '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-c:a', 'aac', card])
segs.append(card)

# 3) concat + bug de marca + música
lst = os.path.join(TMP, 'list.txt')
open(lst, 'w').write(''.join(f"file '{s}'\n" for s in segs))
cat = os.path.join(TMP, 'cat.mp4')
run([FF, '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', cat])

total = dur(cat)
run([FF, '-y', '-i', cat, '-i', MUSIC, '-i', BUG,
     '-filter_complex',
     '[2:v]scale=88:-1[bug];[0:v][bug]overlay=W-w-42:42:eval=init[v];'
     f'[1:a]volume=0.13,afade=t=out:st={total-2.2}:d=2.2[m];'
     '[0:a][m]amix=inputs=2:duration=first:dropout_transition=0[a]',
     '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'fast',
     '-crf', '20', '-c:a', 'aac', '-t', str(total), OUT])
print('DONE', OUT, f'{total:.1f}s')
