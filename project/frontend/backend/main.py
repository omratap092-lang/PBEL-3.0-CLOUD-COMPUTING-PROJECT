import os
from fastapi import FastAPI, Header, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, List, Optional

from backend import simulator
from backend import advisor

app = FastAPI(
    title="Investment Planner API",
    description="AI-driven and Monte-Carlo backed investment allocation APIs",
    version="1.0.0"
)

# Enable CORS for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Models
class RecommendRequest(BaseModel):
    age: int
    risk_tolerance: str
    goal: str

class ProjectRequest(BaseModel):
    initial_deposit: float
    monthly_saving: float
    years: int
    allocation: Dict[str, float]

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    message: str
    chat_history: List[ChatMessage]
    profile: Dict[str, Optional[float | int | str | Dict[str, float]]]
    projection: Dict[str, List[float]]

class RebalanceRequest(BaseModel):
    current_holdings: Dict[str, float]
    target_allocation: Dict[str, float]


# Endpoints
@app.post("/api/portfolio/recommend")
def get_recommendation(req: RecommendRequest):
    if req.age < 0 or req.age > 120:
        raise HTTPException(status_code=400, detail="Age must be between 0 and 120")
    if req.risk_tolerance not in ["conservative", "moderate", "aggressive"]:
        raise HTTPException(status_code=400, detail="Invalid risk tolerance")
        
    allocation = simulator.recommend_allocation(req.age, req.risk_tolerance, req.goal)
    return {"allocation": allocation}

@app.post("/api/portfolio/project")
def get_projection(req: ProjectRequest):
    if req.years < 1 or req.years > 50:
        raise HTTPException(status_code=400, detail="Investment years must be between 1 and 50")
    if req.initial_deposit < 0 or req.monthly_saving < 0:
        raise HTTPException(status_code=400, detail="Deposits and savings must be positive values")
        
    projection = simulator.run_monte_carlo(
        initial_deposit=req.initial_deposit,
        monthly_saving=req.monthly_saving,
        years=req.years,
        allocation=req.allocation
    )
    return projection

@app.post("/api/advisor/chat")
def run_chat(req: ChatRequest, x_gemini_api_key: Optional[str] = Header(None)):
    history_dicts = [{"role": msg.role, "content": msg.content} for msg in req.chat_history]
    
    # Generate advice
    reply = advisor.generate_advisor_response(
        message=req.message,
        chat_history=history_dicts,
        profile=req.profile,
        projection=req.projection,
        client_api_key=x_gemini_api_key
    )
    return {"reply": reply}

@app.post("/api/portfolio/rebalance")
def get_rebalance_details(req: RebalanceRequest):
    # Verify target allocation sum is roughly 100%
    target_sum = sum(req.target_allocation.values())
    if not (99.0 <= target_sum <= 101.0):
         raise HTTPException(status_code=400, detail="Target allocation weights must sum up to 100%")
         
    rebalance_data = simulator.calculate_rebalance(req.current_holdings, req.target_allocation)
    return rebalance_data

# Serve frontend static assets
# Mounting static files at the root '/' allows index.html to be served directly on root access.
# Make sure to run main.py from the root of the project.
frontend_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "frontend")
if os.path.exists(frontend_path):
    app.mount("/", StaticFiles(directory=frontend_path, html=True), name="frontend")
else:
    print(f"Warning: Frontend path {frontend_path} not found. Serve endpoints only.")
