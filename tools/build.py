#!/usr/bin/env python3
"""Pack the game for itch.io.

    python3 tools/build.py

Reads index.html, folds css/ and js/ into a single page, and writes
    dist/index.html                          the whole game in one file (double-click to play)
    dist/lightning-only-strikes-me.zip       the same file, ready to upload to itch.io

Needs nothing beyond the Python that ships with macOS.
"""
import io
import os
import re
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, 'dist')
PACK = 'lightning-only-strikes-me.zip'


def read(path):
    with io.open(os.path.join(ROOT, path), encoding='utf-8') as f:
        return f.read()


def main():
    page = read('index.html')
    page, styles = re.subn(
        r'<link rel="stylesheet" href="([^"]+)">',
        lambda m: '<style>\n' + read(m.group(1)) + '</style>', page)

    def script(m):
        code = read(m.group(1))
        if re.search(r'</script', code, re.I):
            sys.exit('"</script" inside ' + m.group(1) + ' would end the page early')
        return '<script>\n' + code + '</script>'

    page, scripts = re.subn(r'<script src="([^"]+)"></script>', script, page)

    # the game must never reach for the network: no remote files, ever
    left = re.findall(r'(?:src|href)="(?!data:)[^"]*"', page) + re.findall(r'(?:url\(|@import|fetch\()\s*["\']?(?:https?:)?//', page)
    if left:
        sys.exit('still points outside the file: ' + ', '.join(left))

    if not os.path.isdir(DIST):
        os.makedirs(DIST)
    out = os.path.join(DIST, 'index.html')
    with io.open(out, 'w', encoding='utf-8') as f:
        f.write(page)
    pack = os.path.join(DIST, PACK)
    with zipfile.ZipFile(pack, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        info = zipfile.ZipInfo('index.html', date_time=(2027, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o644 << 16
        z.writestr(info, page.encode('utf-8'))
    print('%d stylesheet, %d scripts' % (styles, scripts))
    print('dist/index.html  %d KB' % (os.path.getsize(out) // 1024))
    print('dist/%s  %d KB' % (PACK, os.path.getsize(pack) // 1024))


if __name__ == '__main__':
    main()
