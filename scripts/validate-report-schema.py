"""Validate real CLI integration reports against the published extension schema."""
import copy
from collections import Counter
import json
from pathlib import Path
from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]
SCHEMA = ROOT / "docs/schemas/lhr-seo-geo-3.2.0.schema.json"
schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
Draft202012Validator.check_schema(schema)
validator = Draft202012Validator(schema)
findings_schema = json.loads((ROOT / "docs/schemas/findings-1.schema.json").read_text(encoding="utf-8"))
Draft202012Validator.check_schema(findings_schema)
findings_validator = Draft202012Validator(findings_schema)
for key in ("action", "auditCoverage", "ids", "retired", "row"):
    if findings_schema["$defs"][key] != schema["$defs"][key]:
        raise AssertionError(f"Shared schema definition drift: {key}")
if findings_schema["properties"]["seoGeo"] != schema["properties"]["seoGeo"]:
    raise AssertionError("Metadata schema drift")
if set(findings_schema["$defs"]["findingAudit"]["properties"]["id"]["enum"]) != set(schema["properties"]["audits"]["properties"]):
    raise AssertionError("Audit registry schema drift")
reports = sorted((ROOT / "reports").glob("integration-*/audit.report.json"))
if not reports:
    raise SystemExit("No integration reports found; run npm run test:integration first.")
modes, languages = set(), set()
for path in reports:
    report = json.loads(path.read_text(encoding="utf-8"))
    errors = sorted(validator.iter_errors(report), key=lambda e: str(e.path))
    if errors:
        raise SystemExit(f"{path}: " + "\n".join(f"{list(e.path)}: {e.message}" for e in errors[:20]))
    findings_path = path.with_name("audit.findings.json")
    findings = json.loads(findings_path.read_text(encoding="utf-8"))
    errors = sorted(findings_validator.iter_errors(findings), key=lambda e: str(e.path))
    if errors:
        raise SystemExit(f"{findings_path}: " + "\n".join(f"{list(e.path)}: {e.message}" for e in errors[:20]))
    if findings["seoGeo"] != report["seoGeo"] or findings["mode"] != report["seoGeo"]["mode"]:
        raise AssertionError(f"{path}: inconsistent metadata")
    ids = [a["id"] for a in findings["audits"]]
    expected_ids = set(report["audits"]) & set(schema["properties"]["audits"]["properties"])
    if len(ids) != len(set(ids)) or set(ids) != expected_ids:
        raise AssertionError(f"{path}: missing or duplicate Findings audits")
    if dict(Counter(a["status"] for a in findings["audits"])) != findings["coverage"]:
        raise AssertionError(f"{path}: inconsistent coverage totals")
    for audit in findings["audits"]:
        original = report["audits"][audit["id"]]
        for key in ("actionLevel", "coverage", "scoreDisplayMode"):
            if audit[key] != original[key]:
                raise AssertionError(f"{path}: {audit['id']} inconsistent {key}")
        if audit["findings"] != original.get("details", {}).get("items", []):
            raise AssertionError(f"{path}: {audit['id']} inconsistent evidence")
        if [ref["id"] for ref in audit["relatedNativeAudits"]] != original["relatedNativeAudits"]:
            raise AssertionError(f"{path}: {audit['id']} inconsistent native references")
        for ref in audit["relatedNativeAudits"]:
            native = report["audits"].get(ref["id"])
            if ref["available"] != (native is not None) or ref["score"] != (native or {}).get("score") or ref["mode"] != (native or {}).get("scoreDisplayMode"):
                raise AssertionError(f"{path}: inconsistent native reference {ref['id']}")
    invalid_findings = copy.deepcopy(findings)
    invalid_findings["audits"][0]["actionLevel"] = "unknown"
    if findings_validator.is_valid(invalid_findings):
        raise AssertionError("Invalid Findings action level accepted")
    invalid_findings = copy.deepcopy(findings)
    del invalid_findings["seoGeo"]
    if findings_validator.is_valid(invalid_findings):
        raise AssertionError("Missing Findings metadata accepted")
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
print(f"Validated {len(reports)} LHR/Findings pairs, both modes and locales.")
