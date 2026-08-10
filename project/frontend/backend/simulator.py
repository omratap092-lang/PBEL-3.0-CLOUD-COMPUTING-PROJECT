import numpy as np
from typing import Dict, List, Tuple

# Asset class parameters: (expected_annual_return, annual_volatility)
ASSET_PARAMS = {
    "Stocks": (0.09, 0.15),
    "Bonds": (0.045, 0.06),
    "Real Estate": (0.06, 0.10),
    "Crypto": (0.18, 0.50),
    "Cash/Gold": (0.03, 0.05)
}

def recommend_allocation(age: int, risk_tolerance: str, goal: str) -> Dict[str, float]:
    """
    Recommends an asset allocation based on age, risk tolerance, and investment goal.
    """
    age_factor = max(10.0, min(95.0, 110.0 - float(age)))
    
    if risk_tolerance == "conservative":
        equity_pct = max(15.0, age_factor * 0.55)
        rem = 100.0 - equity_pct
        bonds = rem * 0.65
        real_estate = rem * 0.18
        cash = rem * 0.17
        crypto = 0.0
    elif risk_tolerance == "moderate":
        equity_pct = max(25.0, min(75.0, age_factor * 0.72))
        rem = 100.0 - equity_pct
        bonds = rem * 0.45
        real_estate = rem * 0.30
        cash = rem * 0.18
        crypto = rem * 0.07
    else: # aggressive
        equity_pct = max(35.0, min(85.0, age_factor * 0.85))
        rem = 100.0 - equity_pct
        bonds = rem * 0.25
        real_estate = rem * 0.35
        crypto = rem * 0.25
        cash = rem * 0.15
        
    allocation = {
        "Stocks": float(round(equity_pct, 1)),
        "Bonds": float(round(bonds, 1)),
        "Real Estate": float(round(real_estate, 1)),
        "Crypto": float(round(crypto, 1)),
        "Cash/Gold": float(round(cash, 1))
    }
    
    # Normalize to exactly 100.0 if rounding introduced deviation
    total = sum(allocation.values())
    if abs(total - 100.0) > 1e-5:
        diff = 100.0 - total
        allocation["Stocks"] = float(round(allocation["Stocks"] + diff, 1))
        
    return allocation

def run_monte_carlo(
    initial_deposit: float,
    monthly_saving: float,
    years: int,
    allocation: Dict[str, float],
    num_simulations: int = 500
) -> Dict[str, List[float]]:
    """
    Runs a Monte Carlo simulation for the given allocation weights, returns the 10th, 50th, and 90th percentile paths.
    """
    # 1. Compute portfolio expected return and volatility
    port_return = 0.0
    port_variance = 0.0
    
    # We assume weights are percentages (e.g. 50 meaning 50%)
    for asset, weight in allocation.items():
        w = weight / 100.0
        r, vol = ASSET_PARAMS.get(asset, (0.05, 0.10))
        port_return += w * r
        # Standard assumption of uncorrelated asset variance
        port_variance += (w * vol) ** 2
        
    port_vol = np.sqrt(port_variance)
    
    # Avoid zero volatility crash
    if port_vol == 0:
        port_vol = 0.01

    months = years * 12
    # Convert annual rates to monthly
    # E.g. expected monthly log return
    # log_return = ln(1 + R)
    monthly_ret = port_return / 12.0
    monthly_vol = port_vol / np.sqrt(12.0)
    
    # Matrix to hold simulated end-of-year balances
    # Shape: (num_simulations, years + 1)
    results = np.zeros((num_simulations, years + 1))
    results[:, 0] = initial_deposit
    
    # Vector of current balances for each simulation
    current_balances = np.full(num_simulations, initial_deposit)
    
    # Simulate month by month, but store results year by year
    for yr in range(1, years + 1):
        for _ in range(12):
            # Monthly savings addition happens at start of month
            current_balances += monthly_saving
            # Draw standard normal variables for each simulation
            z = np.random.standard_normal(num_simulations)
            # Geometric Brownian Motion update for the month
            # S_t = S_{t-1} * exp( (mu - 0.5 * sigma^2) + sigma * Z )
            growth_factors = np.exp((monthly_ret - 0.5 * (monthly_vol ** 2)) + monthly_vol * z)
            current_balances *= growth_factors
            
            # Floor at 0 in case of extreme negative runs
            current_balances = np.clip(current_balances, 0, None)
            
        results[:, yr] = current_balances
        
    # Calculate percentiles (10th, 50th, 90th) at each year
    p10 = np.percentile(results, 10, axis=0)
    p50 = np.percentile(results, 50, axis=0)
    p90 = np.percentile(results, 90, axis=0)
    
    # Convert numpy arrays to Python lists of floats rounded to nearest integer
    return {
        "years": list(range(years + 1)),
        "p10": [float(round(val)) for val in p10],
        "p50": [float(round(val)) for val in p50],
        "p90": [float(round(val)) for val in p90]
    }

def calculate_rebalance(current_holdings: Dict[str, float], target_allocation: Dict[str, float]) -> Dict[str, Dict[str, float]]:
    """
    Computes trades required to rebalance current holdings to target allocation.
    """
    total_value = sum(current_holdings.values())
    if total_value <= 0:
        return {
            "current": current_holdings,
            "target": target_allocation,
            "trades": {asset: 0.0 for asset in target_allocation}
        }
        
    rebalance_details = {}
    for asset, target_pct in target_allocation.items():
        target_value = (target_pct / 100.0) * total_value
        current_value = current_holdings.get(asset, 0.0)
        trade_amt = target_value - current_value
        rebalance_details[asset] = {
            "current_value": float(round(current_value, 2)),
            "current_pct": float(round((current_value / total_value) * 100.0, 1)) if total_value > 0 else 0.0,
            "target_value": float(round(target_value, 2)),
            "target_pct": float(round(target_pct, 1)),
            "trade": float(round(trade_amt, 2))
        }
        
    return rebalance_details
