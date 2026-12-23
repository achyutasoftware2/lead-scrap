
import sys
from pathlib import Path
from getpass import getpass

sys.path.append(
    str(Path(__file__).resolve().parents[1])
)

from app.database.connection import SessionLocal
from app.models.admin import Admin
from app.core.security import hash_password


def create_admin():

    username = input("Enter Admin Username: ").strip()

    password = getpass("Enter Admin Password: ")

    confirm_password = getpass("Confirm Admin Password: ")

    if len(username) < 3:
        print("Username must be at least 3 characters.")
        return

    if len(password) < 12:
        print("Password must be at least 12 characters.")
        return

    if password != confirm_password:
        print("Passwords do not match.")
        return

    db = SessionLocal()

    try:
        existing_admin = db.query(Admin).first()

        if existing_admin:
            print("An admin account already exists.")
            return

        admin = Admin(
            username=username,
            hashed_password=hash_password(password),
            is_active=True
        )

        db.add(admin)
        db.commit()

        print("Admin account created successfully.")

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()
