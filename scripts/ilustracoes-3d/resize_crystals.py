"""Crystal clips at the size the site shows them (720 px)."""
import sys, os, av
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
src, out = sys.argv[1:]
N = 720
def job(a):
    k, theme, ext = a
    name = f'cristal-{k}-{theme}'
    codec, opts = (('libx264', {'crf': '23', 'preset': 'slow'}) if ext == 'mp4' else ('libvpx-vp9', {'crf': '34', 'b': '0', 'row-mt': '1', 'cpu-used': '2'}))
    p = f'{out}/{name}.{ext}'
    with av.open(f'{src}/{name}.mp4') as i, av.open(p, 'w', options={'movflags': 'faststart'} if ext == 'mp4' else {}) as o:
        si = i.streams.video[0]
        so = o.add_stream(codec, rate=24, options=opts)
        so.width = so.height = N; so.pix_fmt = 'yuv420p'; so.thread_count = 2
        so.codec_context.color_range = si.codec_context.color_range; so.codec_context.colorspace = si.codec_context.colorspace
        so.codec_context.color_primaries = si.codec_context.color_primaries; so.codec_context.color_trc = si.codec_context.color_trc
        n = 0
        for f in i.decode(si):
            g = f.reformat(N, N, 'yuv420p', interpolation='LANCZOS'); g.pts = n; g.time_base = so.codec_context.time_base; n += 1
            for q in so.encode(g): o.mux(q)
        for q in so.encode(): o.mux(q)
    with av.open(p) as c: fr = [f.to_ndarray(format='rgb24') for f in c.decode(video=0)]
    return f'{name}.{ext} {os.path.getsize(p)//1024} KB {len(fr)} frames corner {fr[0][3,3].tolist()}'
if __name__ == '__main__':
    ks = ('ccc', 'cfc', 'hc', 'diamante')
    for k in ks: Image.open(f'{src}/cristal-{k}.webp').resize((N, N), Image.LANCZOS).save(f'{out}/cristal-{k}.webp', quality=82, method=6)
    with ProcessPoolExecutor(5) as ex:
        for r in ex.map(job, [(k, t, e) for k in ks for t in ('claro', 'escuro') for e in ('mp4', 'webm')]): print(r)
