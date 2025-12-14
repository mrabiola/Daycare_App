"""Reset or create an admin user for the Daycare app.

Usage (recommended):
  source venv/bin/activate
  python reset_admin_password.py --username admin

You will be prompted for the new password.

Non-interactive:
  python reset_admin_password.py --username admin --password 'NewStrongPass'

Notes:
- This updates the Staff table in the configured DATABASE_URL.
- If the user doesn't exist, it will be created as an active admin.
"""

from __future__ import annotations

import argparse
import sys
from getpass import getpass

from app import create_app, db
from app.models import Staff


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Reset/create an admin user password")
    parser.add_argument("--username", default="admin", help="Admin username to reset/create")
    parser.add_argument(
        "--password",
        default=None,
        help="New password (if omitted, you will be prompted securely)",
    )
    parser.add_argument("--first-name", default="Admin", help="First name (used if creating)")
    parser.add_argument("--last-name", default="User", help="Last name (used if creating)")
    parser.add_argument("--email", default="admin@daycare.com", help="Email (used if creating)")
    return parser.parse_args()


def main() -> int:
    args = parse_args()

    new_password = args.password
    if not new_password:
        pw1 = getpass(f"New password for '{args.username}': ")
        pw2 = getpass("Confirm new password: ")
        if not pw1:
            print("Password cannot be empty", file=sys.stderr)
            return 2
        if pw1 != pw2:
            print("Passwords do not match", file=sys.stderr)
            return 2
        new_password = pw1

    app = create_app()
    with app.app_context():
        staff = Staff.query.filter_by(username=args.username).first()

        if staff is None:
            staff = Staff(
                username=args.username,
                first_name=args.first_name,
                last_name=args.last_name,
                email=args.email,
                is_admin=True,
                active=True,
            )
            staff.set_password(new_password)
            db.session.add(staff)
            db.session.commit()
            print(f"Created admin user '{args.username}' and set password.")
            return 0

        # Ensure the account can actually log in to admin.
        staff.is_admin = True
        staff.active = True
        staff.set_password(new_password)
        db.session.commit()
        print(f"Reset password for '{args.username}' (admin enabled + active).")
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
