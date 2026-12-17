#!/usr/bin/env python3
"""Package the committed Git revision for ChatGPT Work."""
import argparse
import io
import subprocess
import zipfile
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ref", default="HEAD", help="Git revision to package")
    parser.add_argument("--output", default="WebAudit_MCP_Work_Kit.zip")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    archive = subprocess.check_output(
        ["git", "archive", "--format=zip", "--prefix=webaudit-mcp/", args.ref],
        cwd=root,
    )
    prompt = subprocess.check_output(
        ["git", "show", f"{args.ref}:docs/WORK_START.txt"], cwd=root
    )
    output = Path(args.output).resolve()
    # Create a new file to avoid overwriting an existing archive.
    with output.open("x+b") as destination:
        destination.write(archive)
        destination.seek(0)
        with zipfile.ZipFile(destination, "a", compression=zipfile.ZIP_DEFLATED) as z:
            z.writestr("WORK_START.txt", prompt)
    with zipfile.ZipFile(output) as z:
        if z.testzip() is not None:
            raise RuntimeError("Archive integrity check failed")
    print(output)


if __name__ == "__main__":
    main()
