"""The domain modules do not import Home Assistant (a structural guard)."""

from __future__ import annotations

import ast
from pathlib import Path

import pytest

PACKAGE = Path(__file__).parent.parent / "custom_components" / "wine_inventory"

DOMAIN_MODULES = (
    "inventory.py",
    "climate.py",
    "knowledge.py",
    "undo.py",
    "backup.py",
    "upgrade.py",
    "history.py",
    "model.py",
    "errors.py",
    "validation.py",
    "drinking.py",
    "identity.py",
    "capture.py",
    "advice_rules.py",
)


def _imported_roots(path: Path) -> set[str]:
    roots: set[str] = set()
    for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
        if isinstance(node, ast.Import):
            roots.update(alias.name.split(".")[0] for alias in node.names)
        elif isinstance(node, ast.ImportFrom) and node.level == 0 and node.module:
            roots.add(node.module.split(".")[0])
    return roots


@pytest.mark.parametrize("name", DOMAIN_MODULES)
def test_domain_module_imports_no_home_assistant(name: str) -> None:
    path = PACKAGE / name
    assert path.exists(), name
    assert "homeassistant" not in _imported_roots(path)
