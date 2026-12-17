#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
STANDARDIZE ACADEMY FORMAT
==========================

Normalización SEGURA de documentos Markdown de La Academia.

OBJETIVO
--------
Corregir únicamente problemas inequívocos de formato.

GARANTÍAS
---------
✓ NO convierte listas numeradas en headings.
✓ NO inventa headings.
✓ NO cambia niveles de headings existentes.
✓ NO modifica fórmulas.
✓ NO modifica bloques de código.
✓ NO modifica HTML.
✓ NO modifica URLs.
✓ NO modifica el contenido textual.
✓ NO modifica negritas existentes.
✓ NO modifica cursivas existentes.
✓ NO modifica listas existentes.
✓ NO modifica citas existentes.
✓ NO reescribe párrafos.
✓ NO elimina contenido.

La única operación estructural permitida por defecto es:
- normalizar espacios finales de línea.

El script compara el resultado y solo escribe archivos cuando
existe una diferencia estrictamente segura.
"""

from __future__ import annotations

import argparse
import difflib
import re
import sys
from pathlib import Path


# ============================================================
# CONFIGURACIÓN
# ============================================================

CONTENT_DIR = Path("pages/academy/content")

# Extensiones que se consideran documentos de la Academia.
EXTENSIONS = {".md"}


# ============================================================
# UTILIDADES
# ============================================================

def is_code_fence(line: str) -> bool:
    """
    Detecta fences Markdown:
        ```
        ```js
        ~~~
    """
    stripped = line.lstrip()
    return (
        stripped.startswith("```")
        or stripped.startswith("~~~")
    )


def normalize_safe_format(text: str) -> str:
    """
    Aplica exclusivamente transformaciones de formato seguras.

    IMPORTANTE:
    No se toca el contenido textual.

    Actualmente:
    - elimina espacios/tabs al FINAL de cada línea
    - conserva todos los demás caracteres
    - conserva líneas vacías
    - conserva headings
    - conserva listas
    - conserva fórmulas
    - conserva HTML
    - conserva URLs
    - conserva bloques de código
    """

    lines = text.splitlines(keepends=True)

    result = []

    in_code = False

    for line in lines:
        newline = ""

        if line.endswith("\r\n"):
            body = line[:-2]
            newline = "\r\n"
        elif line.endswith("\n"):
            body = line[:-1]
            newline = "\n"
        elif line.endswith("\r"):
            body = line[:-1]
            newline = "\r"
        else:
            body = line

        # ----------------------------------------------------
        # BLOQUES DE CÓDIGO
        # ----------------------------------------------------
        if is_code_fence(body):
            result.append(line)
            in_code = not in_code
            continue

        if in_code:
            # Dentro de código NO se modifica absolutamente nada.
            result.append(line)
            continue

        # ----------------------------------------------------
        # ÚNICA NORMALIZACIÓN SEGURA:
        # espacios/tabs al final de línea.
        #
        # No se toca ningún carácter del contenido.
        # ----------------------------------------------------
        normalized_body = re.sub(r"[ \t]+$", "", body)

        result.append(normalized_body + newline)

    return "".join(result)


def count_metrics(text: str) -> dict[str, int]:
    """
    Cuenta elementos para auditoría.
    No modifica el texto.
    """

    lines = text.splitlines()

    h1 = 0
    h2 = 0
    h3 = 0
    h4 = 0

    ordered = 0
    unordered = 0
    bold = 0
    formulas = 0
    blockquotes = 0

    in_code = False

    for line in lines:

        if is_code_fence(line):
            in_code = not in_code
            continue

        if in_code:
            continue

        # ----------------------------------------------------
        # HEADINGS
        # ----------------------------------------------------
        if re.match(r"^#(?!#)\s+", line):
            h1 += 1
        elif re.match(r"^##(?!#)\s+", line):
            h2 += 1
        elif re.match(r"^###(?!#)\s+", line):
            h3 += 1
        elif re.match(r"^####(?!#)\s+", line):
            h4 += 1

        # ----------------------------------------------------
        # LISTAS
        # ----------------------------------------------------
        if re.match(r"^\s*\d+\.\s+", line):
            ordered += 1

        if re.match(r"^\s*[-*+]\s+", line):
            unordered += 1

        # ----------------------------------------------------
        # NEGRITAS
        # ----------------------------------------------------
        bold += len(re.findall(r"\*\*[^*\n]+\*\*", line))

        # ----------------------------------------------------
        # FÓRMULAS
        # ----------------------------------------------------
        formulas += len(re.findall(r"\$\$.*?\$\$", line))
        formulas += len(re.findall(r"(?<!\$)\$[^$\n]+\$(?!\$)", line))

        # ----------------------------------------------------
        # CITAS
        # ----------------------------------------------------
        if re.match(r"^\s*>\s?", line):
            blockquotes += 1

    return {
        "h1": h1,
        "h2": h2,
        "h3": h3,
        "h4": h4,
        "ordered": ordered,
        "unordered": unordered,
        "bold": bold,
        "formulas": formulas,
        "blockquotes": blockquotes,
    }


# ============================================================
# SEGURIDAD
# ============================================================

def safety_check(original: str, formatted: str) -> tuple[bool, list[str]]:
    """
    Verifica que la transformación sea exclusivamente segura.

    Se comparan métricas estructurales antes/después.

    Si cambia cualquier cosa que no sea espacio final de línea,
    se rechaza el archivo completo.
    """

    warnings = []

    # --------------------------------------------------------
    # Convertimos temporalmente ambos textos quitando SOLO
    # espacios finales para comprobar que el contenido sea
    # idéntico.
    # --------------------------------------------------------

    def strip_trailing_whitespace(text: str) -> str:
        return "\n".join(
            re.sub(r"[ \t]+$", "", line)
            for line in text.replace("\r\n", "\n").replace("\r", "\n").split("\n")
        )

    original_core = strip_trailing_whitespace(original)
    formatted_core = strip_trailing_whitespace(formatted)

    if original_core != formatted_core:
        warnings.append(
            "El contenido cambió más allá de espacios finales de línea."
        )
        return False, warnings

    # --------------------------------------------------------
    # MÉTRICAS
    # --------------------------------------------------------

    before = count_metrics(original)
    after = count_metrics(formatted)

    for key in before:
        if before[key] != after[key]:
            warnings.append(
                f"Métrica modificada: {key}: "
                f"{before[key]} → {after[key]}"
            )

    if warnings:
        return False, warnings

    return True, warnings


# ============================================================
# DIF
# ============================================================

def make_diff(original: str, formatted: str, filename: str) -> str:
    """
    Produce un diff compacto.
    """

    diff = difflib.unified_diff(
        original.splitlines(),
        formatted.splitlines(),
        fromfile=f"{filename} ACTUAL",
        tofile=f"{filename} FORMATEADO",
        lineterm="",
    )

    return "\n".join(diff)


# ============================================================
# PROCESAMIENTO
# ============================================================

def find_documents() -> list[Path]:
    if not CONTENT_DIR.exists():
        print(
            f"ERROR: no existe el directorio: {CONTENT_DIR}",
            file=sys.stderr,
        )
        sys.exit(1)

    return sorted(
        p
        for p in CONTENT_DIR.iterdir()
        if p.is_file() and p.suffix.lower() in EXTENSIONS
    )


def process_document(path: Path, preview: bool) -> bool:
    try:
        original = path.read_text(encoding="utf-8")
    except Exception as exc:
        print(f"ERROR leyendo {path}: {exc}")
        return False

    formatted = normalize_safe_format(original)

    if formatted == original:
        return False

    safe, warnings = safety_check(original, formatted)

    if not safe:
        print()
        print(f"!!! BLOQUEADO: {path.name}")

        for warning in warnings:
            print(f"   {warning}")

        print("   El archivo NO será modificado.")
        return False

    print()
    print(f"→ {path.name}")

    before = count_metrics(original)
    after = count_metrics(formatted)

    print(f"   H1         : {before['h1']} → {after['h1']}")
    print(f"   H2         : {before['h2']} → {after['h2']}")
    print(f"   H3         : {before['h3']} → {after['h3']}")
    print(f"   H4         : {before['h4']} → {after['h4']}")
    print(f"   Listas 1   : {before['ordered']} → {after['ordered']}")
    print(f"   Listas -   : {before['unordered']} → {after['unordered']}")
    print(f"   Negritas   : {before['bold']} → {after['bold']}")
    print(f"   Fórmulas   : {before['formulas']} → {after['formulas']}")
    print(f"   Citas      : {before['blockquotes']} → {after['blockquotes']}")

    if preview:
        diff = make_diff(
            original,
            formatted,
            path.name,
        )

        if diff:
            print()
            print(diff)

    else:
        try:
            path.write_text(
                formatted,
                encoding="utf-8",
                newline="",
            )
        except Exception as exc:
            print(f"ERROR escribiendo {path}: {exc}")
            return False

    return True


# ============================================================
# MAIN
# ============================================================

def main() -> None:

    parser = argparse.ArgumentParser(
        description="Normalización segura del formato de La Academia."
    )

    group = parser.add_mutually_exclusive_group()

    group.add_argument(
        "--preview",
        action="store_true",
        help="Muestra los cambios sin modificar archivos.",
    )

    group.add_argument(
        "--apply",
        action="store_true",
        help="Aplica los cambios seguros.",
    )

    args = parser.parse_args()

    # Por seguridad, el comportamiento por defecto es preview.
    preview = not args.apply

    print("=" * 70)
    print("STANDARDIZE ACADEMY FORMAT")
    print("=" * 70)
    print()

    documents = find_documents()

    print(f"Documentos encontrados : {len(documents)}")

    changed = 0
    blocked = 0

    for path in documents:
        try:
            original = path.read_text(encoding="utf-8")
            formatted = normalize_safe_format(original)

            if formatted == original:
                continue

            safe, warnings = safety_check(original, formatted)

            if not safe:
                blocked += 1
                print()
                print(f"!!! BLOQUEADO: {path.name}")
                for warning in warnings:
                    print(f"   {warning}")
                continue

            changed += 1

            process_document(
                path,
                preview=preview,
            )

        except Exception as exc:
            blocked += 1
            print()
            print(f"!!! ERROR: {path.name}")
            print(f"   {exc}")

    print()
    print("=" * 70)

    if preview:
        print("MODO PREVIEW")
    else:
        print("CAMBIOS APLICADOS")

    print("=" * 70)

    print(f"Documentos encontrados : {len(documents)}")
    print(f"Documentos con cambios : {changed}")
    print(f"Documentos bloqueados  : {blocked}")

    print()
    print("SEGURIDAD")
    print("-" * 70)
    print("✓ El script NO convierte listas numeradas en headings.")
    print("✓ El script NO inventa encabezados.")
    print("✓ El script NO cambia niveles de headings existentes.")
    print("✓ El script NO modifica fórmulas.")
    print("✓ El script NO modifica bloques de código.")
    print("✓ El script NO modifica etiquetas HTML.")
    print("✓ El script NO modifica URLs.")
    print("✓ El script NO modifica contenido textual.")
    print("✓ Solo elimina espacios/tabs al final de líneas.")
    print()

    if preview:
        print(
            "Para aplicar únicamente estos cambios seguros:"
        )
        print()
        print("python3 standardize_academy_format.py --apply")
    else:
        print("Proceso terminado.")


if __name__ == "__main__":
    main()
