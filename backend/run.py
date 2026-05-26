from pathlib import Path
import sys


PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))


def main():
    try:
        from backend.app import EduManageBackend
    except ModuleNotFoundError as error:
        missing = error.name
        print("No se pudo encender el backend.")
        print(f"Falta instalar la dependencia de Python: {missing}")
        print("Ejecuta primero: python -m pip install -r backend/requirements.txt")
        raise SystemExit(1) from error

    EduManageBackend().run()


if __name__ == "__main__":
    main()
