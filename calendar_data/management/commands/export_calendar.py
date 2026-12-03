"""Publish the verified municipal rules as static JSON, without a running backend."""
import json
from pathlib import Path
from django.core.management.base import BaseCommand

ROOT = Path(__file__).resolve().parents[3]


class Command(BaseCommand):
    help = "Export verified city rules for the static React app"

    def handle(self, *args, **options):
        rules = json.loads((ROOT / "calendar_data/rules.json").read_text())
        path = ROOT / "public/rotations.json"
        path.parent.mkdir(exist_ok=True)
        path.write_text(json.dumps(rules, ensure_ascii=False, indent=2) + "\n")
        self.stdout.write(f"Exported {len(rules)} city schedules")
