import argparse
import sys

from sqlalchemy import select

from app.database import SessionLocal
from app.models import User


def main() -> None:
    parser = argparse.ArgumentParser(description="Promote an existing Roamly account to admin.")
    parser.add_argument("email", help="Email address of an already registered user")
    email = parser.parse_args().email.lower()
    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.email == email))
        if user is None:
            print("No account found. Register the account before promoting it.", file=sys.stderr)
            raise SystemExit(1)
        user.role = "admin"
        db.commit()
        print(f"Admin access granted to {user.email}.")


if __name__ == "__main__":
    main()
