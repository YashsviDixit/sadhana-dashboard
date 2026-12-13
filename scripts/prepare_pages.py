"""Stamp the published page and its asset URLs with the deployed source revision."""
from datetime import datetime, timezone
from pathlib import Path
import html
import json
import os
import re
import subprocess


def prepare(directory, revision, updated):
    if not re.fullmatch(r'[0-9a-f]{40}', revision):
        raise ValueError('Expected a full Git commit identifier')
    date = datetime.fromisoformat(updated).astimezone(timezone.utc)
    page = directory / 'index.html'
    text = page.read_text()
    label = 'Updated ' + date.strftime('%d %b %Y, %H:%M UTC') + ' · ' + revision[:7]
    text = text.replace('name="app-build" content="development"',
                        'name="app-build" content="' + revision + '"')
    text = text.replace('<span id="buildInfo">Development build</span>',
                        '<span id="buildInfo" title="Build ' + revision + '">' + html.escape(label) + '</span>')
    # New pages request assets from the same deployment rather than older cached URLs.
    text = re.sub(r'((?:src|href)="[\w./-]+\.(?:js|css))"',
                  lambda match: match[1] + '?v=' + revision + '"', text)
    page.write_text(text)
    config = directory / 'analytics-config.js'
    config.write_text(config.read_text().replace("buildId:'development'", 'buildId:' + json.dumps(revision)))


if __name__ == '__main__':
    revision = os.environ['DASHBOARD_BUILD']
    updated = subprocess.check_output(['git', 'show', '-s', '--format=%cI', revision], text=True).strip()
    prepare(Path('dist'), revision, updated)
