#!/usr/bin/env python3
from __future__ import annotations

import argparse
import json
import re
import shlex
import subprocess
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
VALID_STATUS = {"pending", "spec_ready", "in_progress", "done", "blocked"}
BASE_FILES = [
    "AGENTS.md",
    "CHECKPOINTS.md",
    "feature_list.json",
    "harness.config.json",
    "init.sh",
    "progress/current.md",
    "progress/history.md",
    "docs/architecture.md",
    "docs/conventions.md",
    "docs/specs.md",
    "docs/verification.md",
    ".codex/config.toml",
    ".codex/hooks.json",
    ".codex/agents/leader.toml",
    ".codex/agents/spec_author.toml",
    ".codex/agents/implementer.toml",
    ".codex/agents/reviewer.toml",
    ".codex/agents/explorer.toml",
]
COMMAND_GROUPS = ["setup", "format_check", "lint", "typecheck", "test", "build", "smoke"]
TASK_DONE_PATTERN = re.compile(r"^\s*-\s*\[x\]\s+", re.IGNORECASE)
TASK_ANY_PATTERN = re.compile(r"^\s*-\s*\[(?: |x|X)\]\s+")


def fail(message: str) -> None:
    print(f"FAIL: {message}")
    raise SystemExit(1)


def load_json(path: Path) -> dict:
    try:
      return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
      fail(f"missing file: {path.relative_to(ROOT)}")
    except json.JSONDecodeError as exc:
      fail(f"invalid JSON in {path.relative_to(ROOT)}: {exc}")


def require_files() -> None:
    missing = [file_path for file_path in BASE_FILES if not (ROOT / file_path).exists()]
    if missing:
        fail(f"missing base harness files: {', '.join(missing)}")


def validate_feature_list(feature_list: dict) -> None:
    if "features" not in feature_list or not isinstance(feature_list["features"], list):
        fail("feature_list.json must contain a top-level `features` array")

    statuses = []
    seen_ids = set()
    for feature in feature_list["features"]:
        if not isinstance(feature, dict):
            fail("every feature must be an object")
        feature_id = feature.get("id")
        status = feature.get("status")
        sdd = feature.get("sdd")

        if not feature_id or not isinstance(feature_id, str):
            fail("every feature must define a non-empty string `id`")
        if feature_id in seen_ids:
            fail(f"duplicate feature id: {feature_id}")
        seen_ids.add(feature_id)

        if status not in VALID_STATUS:
            fail(f"feature `{feature_id}` has invalid status `{status}`")
        statuses.append(status)

        if not isinstance(sdd, bool):
            fail(f"feature `{feature_id}` must define boolean `sdd`")

        if sdd and status in {"spec_ready", "in_progress", "done"}:
            feature_dir = ROOT / "specs" / feature_id
            for name in ("requirements.md", "design.md", "tasks.md"):
                if not (feature_dir / name).exists():
                    fail(f"feature `{feature_id}` requires specs/{feature_id}/{name} for status `{status}`")

        if sdd and status == "done":
            tasks_path = ROOT / "specs" / feature_id / "tasks.md"
            task_lines = tasks_path.read_text(encoding="utf-8").splitlines()
            all_tasks = [line for line in task_lines if TASK_ANY_PATTERN.match(line)]
            done_tasks = [line for line in task_lines if TASK_DONE_PATTERN.match(line)]
            if not all_tasks:
                fail(f"feature `{feature_id}` is done but tasks.md contains no checkbox tasks")
            if len(all_tasks) != len(done_tasks):
                fail(f"feature `{feature_id}` is done but tasks.md still has unchecked tasks")

    if statuses.count("in_progress") > 1:
        fail("feature_list.json cannot contain more than one feature with status `in_progress`")


def validate_harness_config(config: dict) -> None:
    verification = config.get("verification")
    if not isinstance(verification, dict):
        fail("harness.config.json must contain an object at `verification`")

    for group in COMMAND_GROUPS:
        commands = verification.get(group)
        if not isinstance(commands, list):
            fail(f"`verification.{group}` must be an array")
        for command in commands:
            if not isinstance(command, str) or not command.strip():
                fail(f"`verification.{group}` commands must be non-empty strings")


def emit_commands(config: dict) -> None:
    verification = config["verification"]
    notes = config.get("notes", {})
    for group in COMMAND_GROUPS:
        commands = verification.get(group, [])
        if commands:
            for command in commands:
                print(f"RUN|{group}|{command}")
        else:
            note = notes.get(group, "No command configured.")
            print(f"WARN|{group}: {note}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--emit-commands", action="store_true")
    args = parser.parse_args()

    require_files()
    feature_list = load_json(ROOT / "feature_list.json")
    harness_config = load_json(ROOT / "harness.config.json")

    validate_feature_list(feature_list)
    validate_harness_config(harness_config)

    if args.emit_commands:
        emit_commands(harness_config)
        return

    print("OK: harness structure and feature metadata are valid")


if __name__ == "__main__":
    main()
