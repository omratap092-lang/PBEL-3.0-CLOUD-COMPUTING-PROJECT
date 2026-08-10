import os
import subprocess
import sys

def check_and_install_dependencies():
    requirements_file = os.path.join("backend", "requirements.txt")
    if not os.path.exists(requirements_file):
        print(f"Error: {requirements_file} not found.")
        sys.exit(1)
        
    print("Checking and validating requirements...")
    try:
        # Run pip install -r backend/requirements.txt
        subprocess.check_call([sys.executable, "-m", "pip", "install", "-r", requirements_file])
        print("Requirements checked successfully.\n")
    except subprocess.CalledProcessError as e:
        print(f"Error occurred while installing requirements: {e}")
        sys.exit(1)

def run_server():
    try:
        import uvicorn
    except ImportError:
        print("Uvicorn is not installed. Attempting recovery...")
        subprocess.check_call([sys.executable, "-m", "pip", "install", "uvicorn"])
        import uvicorn
        
    print("--------------------------------------------------")
    print("Starting Aura AI Investment Planner")
    print("Local URL: http://127.0.0.1:8000")
    print("--------------------------------------------------\n")
    
    # Run the server
    # We specify reload=True for convenience, reload_dirs allows limiting to backend folder to prevent recursive reload
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True, reload_dirs=["backend"])

if __name__ == "__main__":
    # Ensure current working directory is the workspace root where run.py is located
    current_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(current_dir)
    
    check_and_install_dependencies()
    run_server()
