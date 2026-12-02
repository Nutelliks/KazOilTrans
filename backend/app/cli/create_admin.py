"""``python -m app.cli.create_admin`` - create an administrator account.

No default password ever exists: the password is either supplied explicitly or
generated once and printed to the console.
"""

from __future__ import annotations

import argparse
import sys
from typing import List, Optional

from app.core.security import generate_password, hash_password, validate_password_strength
from app.db.session import SessionLocal, engine
from app.models.enums import UserRole
from app.models.user import User

MIN_PASSWORD_LENGTH = 8


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="python -m app.cli.create_admin",
        description="Create a backend user account (ADMIN or EDITOR).",
    )
    parser.add_argument("--email", help="Login e-mail address of the new account")
    parser.add_argument("--password", help="Password (minimum 8 characters)")
    parser.add_argument("--full-name", help="Full name of the account holder")
    parser.add_argument(
        "--role",
        choices=[role.value for role in UserRole],
        default=UserRole.ADMIN.value,
        help="Role of the new account (default: ADMIN)",
    )
    parser.add_argument(
        "--generate-password",
        action="store_true",
        help="Generate a strong random password and print it once",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Validate the input without writing to the database",
    )
    return parser


def main(argv: Optional[List[str]] = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)

    if not args.email:
        parser.error("--email is required")
    email = args.email.strip().lower()
    if "@" not in email or email.startswith("@") or email.endswith("@"):
        parser.error("--email is not a valid e-mail address")

    if args.generate_password:
        password = generate_password()
        generated = True
    else:
        if not args.password:
            parser.error("--password is required (or use --generate-password)")
        password = args.password
        generated = False

    try:
        validate_password_strength(password, min_length=MIN_PASSWORD_LENGTH)
    except ValueError as exc:
        parser.error(str(exc))

    full_name = (args.full_name or "").strip() or email.split("@")[0]
    role = UserRole(args.role)

    if args.dry_run:
        print(f"OK: account '{email}' with role {role.value} would be created (dry run)")
        return 0

    with SessionLocal() as db:
        existing = db.query(User).filter(User.email == email).one_or_none()
        if existing is not None:
            print(f"ERROR: a user with the email '{email}' already exists", file=sys.stderr)
            return 1

        user = User(
            email=email,
            full_name=full_name,
            hashed_password=hash_password(password),
            role=role,
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    print(f"Created user '{email}' with role {role.value}.")
    if generated:
        print(f"Generated password: {password}")
        print("Store it now - it is not recoverable from the database.")
    return 0


if __name__ == "__main__":  # pragma: no cover
    raise SystemExit(main())
