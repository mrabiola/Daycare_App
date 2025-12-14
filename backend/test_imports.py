import os
import sys

print("Current working directory:", os.getcwd())
print("Python path:", sys.path)

try:
    from app import db
    print("Successfully imported db from app")
except ImportError as e:
    print(f"Failed to import db from app: {e}")

try:
    from app.models import Student
    print("Successfully imported Student from app.models")
except ImportError as e:
    print(f"Failed to import Student from app.models: {e}")