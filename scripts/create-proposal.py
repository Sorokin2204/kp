#!/usr/bin/env python3
"""Создать независимую копию шаблона КП без сборки и зависимостей."""

import argparse
import html
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('slug', help='Имя папки клиента, например acme')
    parser.add_argument('--client', required=True, help='Название клиента')
    parser.add_argument('--platform', help='Платформа сайта, если уже выбрана')
    args = parser.parse_args()
    if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', args.slug):
        parser.error('Имя папки: строчные латинские буквы, цифры и дефисы между словами.')
    client = args.client.strip()
    if not client:
        parser.error('Укажите непустое название клиента.')
    platform = args.platform.strip() if args.platform else None
    if platform == '':
        parser.error('Укажите непустое название платформы или уберите --platform.')

    template = ROOT / 'template'
    source = (template / 'proposal-data.js').read_text(encoding='utf-8')
    data = json.loads(source.split('window.PROPOSAL = ', 1)[1].strip().removesuffix(';'))
    replacements = {'{{КЛИЕНТ}}': client}
    if platform:
        replacements['{{ПЛАТФОРМА}}'] = platform

    def fill(value):
        if isinstance(value, str):
            # One pass prevents a client's name from being treated as another field.
            return re.sub(r'\{\{[^{}]+\}\}', lambda match: replacements.get(match[0], match[0]), value)
        if isinstance(value, list):
            return [fill(item) for item in value]
        if isinstance(value, dict):
            return {key: fill(item) for key, item in value.items()}
        return value

    data = fill(data)
    data['meta']['status'] = 'Черновик · не заполнен'
    page = (template / 'index.html').read_text(encoding='utf-8')
    title = f'КП для {client} — {data["meta"]["brand"]}'
    # app.js also sets document.title using meta.title.
    data['meta']['title'] = f'КП для {client}'
    page = re.sub(r'<title>.*?</title>', lambda _: f'<title>{html.escape(title)}</title>', page)
    page = page.replace('Шаблон коммерческого предложения Sorokin.dev на разработку сайта.',
                        html.escape(f'Коммерческое предложение на разработку сайта для {client}.', quote=True))
    page = page.replace('Шаблон · не заполнен', data['meta']['status'])

    destination = ROOT / 'proposals' / args.slug
    destination.parent.mkdir(exist_ok=True)
    try:
        destination.mkdir()
    except FileExistsError:
        parser.error(f'Папка уже существует, файлы не изменены: {destination}')
    try:
        shutil.copytree(template, destination, dirs_exist_ok=True)
        (destination / 'proposal-data.js').write_text(
            '// Содержимое КП этого клиента. Оформление и файлы независимы от других КП.\n'
            'window.PROPOSAL = ' + json.dumps(data, ensure_ascii=False, indent=2) + ';\n', encoding='utf-8')
        (destination / 'index.html').write_text(page, encoding='utf-8')
    except Exception:
        shutil.rmtree(destination)
        raise
    print(f'КП создано: {destination / "index.html"}')
    print(f'Заполните поля и смету: {destination / "proposal-data.js"}')


if __name__ == '__main__':
    try:
        main()
    except OSError as error:
        sys.exit(f'Не удалось создать КП: {error}')
