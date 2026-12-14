"""Validate real CLI integration reports against the published extension schema."""
import copy
import json
from pathlib import Path
from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]
SCHEMA = ROOT / "docs/schemas/lhr-seo-geo-3.2.0.schema.json"
schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
Draft202012Validator.check_schema(schema)
validator = Draft202012Validator(schema)
reports = sorted((ROOT / "reports").glob("integration-*/audit.report.json"))
if not reports:
    raise SystemExit("No integration reports found; run npm run test:integration first.")
modes, languages = set(), set()
for path in reports:
    report = json.loads(path.read_text(encoding="utf-8"))
    errors = sorted(validator.iter_errors(report), key=lambda e: str(e.path))
    if errors:
        raise SystemExit(f"{path}: " + "\n".join(f"{list(e.path)}: {e.message}" for e in errors[:20]))
    modes.add(report["seoGeo"]["mode"])
    languages.add(report["configSettings"]["locale"].split("-")[0])
    invalid = copy.deepcopy(report)
    invalid["seoGeo"]["mode"] = "unknown"
    if validator.is_valid(invalid):
        raise AssertionError("Invalid mode accepted")
    invalid = copy.deepcopy(report)
    del invalid["seoGeo"]["schemaVersion"]
    if validator.is_valid(invalid):
        raise AssertionError("Missing version accepted")
    custom = next(key for key in schema["properties"]["audits"]["properties"] if key in report["audits"])
    invalid = copy.deepcopy(report)
    invalid["audits"][custom]["actionLevel"] = "unknown"
    if validator.is_valid(invalid):
        raise AssertionError("Invalid action level accepted")
if modes != {"basic", "advanced"} or not {"fr", "en"}.issubset(languages):
    raise AssertionError(f"Incomplete mode/locale coverage: {modes}, {languages}")
print(f"Validated {len(reports)} LHR exports, both modes and locales.")
