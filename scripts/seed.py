#!/usr/bin/env python3
"""Seed the database with initial roles, users, and settings."""

import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from app.database import init_db, get_session, engine
from app.routes import seed_default_data


def seed():
    print("Initializing database...")
    init_db()

    print("Seeding default data...")
    for session in get_session():
        seed_default_data(session)
        break

    print("Done. Default users:")
    print("  admin@example.com / password123  (role: admin)")
    print("  supervisor@example.com / password123  (role: supervisor)")
    print("  checker@example.com / password123  (role: checker)")
    print("  viewer@example.com / password123  (role: viewer)")


if __name__ == "__main__":
    seed()
