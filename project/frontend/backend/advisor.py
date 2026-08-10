import os
import requests
from typing import Dict, Any, List

def get_system_instruction(profile: Dict[str, Any], projection: Dict[str, Any]) -> str:
    """
    Creates context-heavy system instruction for Gemini / LLM models.
    """
    alloc = profile.get("allocation", {})
    p10 = projection.get("p10", [0])
    p50 = projection.get("p50", [0])
    p90 = projection.get("p90", [0])
    
    return (
        "You are 'Aura', a highly sophisticated AI Financial Advisor. "
        "Your style is modern, professional, quantitative, yet highly approachable. "
        "You help users make sense of their asset allocation, financial projections, and money management. "
        "Here is the user's live portfolio context:\n"
        f"- Age: {profile.get('age', 30)} years\n"
        f"- Target Goal: {profile.get('goal', 'Wealth Growth')}\n"
        f"- Risk Profile: {profile.get('risk_tolerance', 'moderate').upper()}\n"
        f"- Timeline: {profile.get('years', 10)} years\n"
        f"- Initial Balance: ${profile.get('initial_deposit', 10000):,}\n"
        f"- Monthly Contribution: ${profile.get('monthly_saving', 500):,}\n"
        f"- Recommended Portfolio Allocation: Stocks: {alloc.get('Stocks', 0)}%, Bonds: {alloc.get('Bonds', 0)}%, "
        f"Real Estate: {alloc.get('Real Estate', 0)}%, Crypto: {alloc.get('Crypto', 0)}%, Cash/Gold: {alloc.get('Cash/Gold', 0)}%\n"
        f"- Monte Carlo Projection (End of Year {profile.get('years', 10)}):\n"
        f"  * Median (50th percentile): ${p50[-1]:,}\n"
        f"  * Conservative (10th percentile): ${p10[-1]:,}\n"
        f"  * Optimistic (90th percentile): ${p90[-1]:,}\n\n"
        "Guidelines:\n"
        "1. Answer concisely (max 180 words).\n"
        "2. Use clean markdown formatting (bolding, lists).\n"
        "3. Emphasize that projections are simulated (Monte Carlo).\n"
        "4. Recommend broad index funds/ETFs rather than individual volatile stocks."
    )

def generate_advisor_response(
    message: str,
    chat_history: List[Dict[str, str]],
    profile: Dict[str, Any],
    projection: Dict[str, Any],
    client_api_key: str = None
) -> str:
    """
    Generates advice using Gemini API if a key is provided, or uses the built-in 100% Free AI Engine.
    """
    api_key = client_api_key or os.environ.get("GEMINI_API_KEY")
    
    if api_key and api_key.strip():
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={api_key.strip()}"
            sys_instruction = get_system_instruction(profile, projection)
            
            contents = []
            for h in chat_history[:-1]:
                role = "user" if h.get("role") == "user" else "model"
                contents.append({"role": role, "parts": [{"text": h.get("content", "")}]})
                
            contents.append({"role": "user", "parts": [{"text": message}]})
            
            payload = {
                "contents": contents,
                "systemInstruction": {"parts": [{"text": sys_instruction}]},
                "generationConfig": {"temperature": 0.4, "maxOutputTokens": 400}
            }
            
            res = requests.post(url, json=payload, headers={"Content-Type": "application/json"}, timeout=10)
            res.raise_for_status()
            res_json = res.json()
            return res_json['candidates'][0]['content']['parts'][0]['text']
        except Exception as e:
            return generate_free_smart_response(message, profile, projection, error_notice=str(e))
    else:
        return generate_free_smart_response(message, profile, projection)

def generate_free_smart_response(
    message: str,
    profile: Dict[str, Any],
    projection: Dict[str, Any],
    error_notice: str = None
) -> str:
    """
    100% Free Built-in Intelligent Financial AI Engine.
    Parses intent, analyzes live portfolio context, and generates structured financial guidance.
    """
    msg_lower = message.lower()
    alloc = profile.get("allocation", {})
    p10 = projection.get("p10", [0])
    p50 = projection.get("p50", [0])
    p90 = projection.get("p90", [0])
    
    age = profile.get("age", 30)
    goal = profile.get("goal", "Wealth Accumulation")
    risk = profile.get("risk_tolerance", "moderate")
    years = profile.get("years", 10)
    initial = profile.get("initial_deposit", 10000)
    monthly = profile.get("monthly_saving", 500)
    
    med_val = p50[-1] if len(p50) > 0 else 0
    pess_val = p10[-1] if len(p10) > 0 else 0
    opt_val = p90[-1] if len(p90) > 0 else 0
    
    header_notice = ""
    if error_notice:
        header_notice = f"> ℹ️ *Switched to Free Built-in AI Engine (Gemini key note: `{error_notice}`)*\n\n"
        
    # Topic 1: Risk profile & volatility
    if any(k in msg_lower for k in ["risk", "profile", "conservative", "moderate", "aggressive", "volatile", "safe"]):
        return (
            f"{header_notice}### 🛡️ Risk Analysis: {risk.upper()} Profile\n\n"
            f"At age **{age}**, your **{risk}** profile allocates **{alloc.get('Stocks', 0)}%** to Equities and **{alloc.get('Bonds', 0)}%** to Fixed Income:\n"
            f"- **Equity Cushion**: Having {alloc.get('Bonds', 0)}% in Bonds and {alloc.get('Cash/Gold', 0)}% in Cash/Gold buffers your portfolio during bear markets.\n"
            f"- **Growth Potential**: Your equity and real estate holdings drive long-term inflation beating returns.\n"
            f"- **Action Tip**: Stick to low-cost broad index funds (e.g., VTI, VOO, BND) to maintain diversification without unnecessary stock-picking risk."
        )

    # Topic 2: Crypto / Alternative Assets
    elif any(k in msg_lower for k in ["crypto", "bitcoin", "ethereum", "btc", "altcoin"]):
        crypto_pct = alloc.get("Crypto", 0)
        return (
            f"{header_notice}### 🪙 Crypto Allocation Insights\n\n"
            f"Your plan allocates **{crypto_pct}%** to Cryptocurrencies (${int(initial * (crypto_pct/100)):,} of your initial deposit):\n"
            f"- **High Beta Asset**: Crypto provides asymmetrical upside potential, but expects drawdowns up to 50-70%.\n"
            f"- **Risk Management**: At {crypto_pct}%, a severe crypto downturn will not jeopardize your core **{goal}** goal.\n"
            f"- **Recommendation**: Use reputable regulated exchanges or cold storage hardware wallets for long-term holding."
        )

    # Topic 3: How to start / execute plan
    elif any(k in msg_lower for k in ["start", "how", "begin", "execute", "buy", "brokerage"]):
        return (
            f"{header_notice}### 🚀 Step-by-Step Implementation Guide\n\n"
            f"To start deploying your initial **${initial:,}** and monthly **${monthly:,}**:\n"
            f"1. **Open a Brokerage Account**: Choose a low-cost platform (e.g., Fidelity, Schwab, Vanguard, or Interactive Brokers).\n"
            f"2. **Automate Monthly Deposits**: Set up an automatic transfer of **${monthly:,}/month** right after payday.\n"
            f"3. **Select Index ETFs**: Allocate according to your target mix (**{alloc.get('Stocks', 0)}% Total Stock Market, {alloc.get('Bonds', 0)}% Total Bond Market, {alloc.get('Real Estate', 0)}% REITs**).\n"
            f"4. **Rebalance Annually**: Check your portfolio once per year to adjust back to target weights."
        )

    # Topic 4: Monte Carlo / Projections
    elif any(k in msg_lower for k in ["simulation", "monte carlo", "projection", "median", "future", "forecast"]):
        return (
            f"{header_notice}### 🎲 Monte Carlo Growth Breakdown\n\n"
            f"Over a **{years}-year** horizon, our 500-run simulation calculates:\n"
            f"- 🟢 **Optimistic (90th%)**: **${opt_val:,}** (top market conditions)\n"
            f"- 🔵 **Median Expected (50th%)**: **${med_val:,}** (standard market growth)\n"
            f"- 🟣 **Conservative (10th%)**: **${pess_val:,}** (extended market stagnation)\n\n"
            f"**Key Takeaway**: Compounding your monthly **${monthly:,}** savings over {years} years contributes **${(monthly * 12 * years):,}** in fresh capital, magnifying compounding interest."
        )

    # Topic 5: Rebalancing & Drift
    elif any(k in msg_lower for k in ["rebalance", "drift", "adjust", "trade", "selling"]):
        return (
            f"{header_notice}### ⚖️ Smart Rebalancing Strategy\n\n"
            f"As markets fluctuate, your asset weights will naturally drift over time:\n"
            f"- **Use the Rebalancer**: Use our built-in **Smart Rebalancer** tool on the left panel to calculate trade amounts.\n"
            f"- **Tax Efficiency**: Direct new monthly contributions of **${monthly:,}** into underweight asset classes first to avoid selling and incurring capital gains taxes."
        )

    # Topic 6: Inflation & Market Downturns / Recession
    elif any(k in msg_lower for k in ["inflation", "recession", "downturn", "crash", "bear market", "economy"]):
        return (
            f"{header_notice}### 📉 Protecting Against Inflation & Market Downturns\n\n"
            f"Market pullbacks are a normal part of the economic cycle. Here is how your portfolio is built to handle it:\n"
            f"- **Real Estate ({alloc.get('Real Estate', 0)}%) & Equities ({alloc.get('Stocks', 0)}%)**: Historically serve as prime hedges against long-term price inflation.\n"
            f"- **Dollar Cost Averaging**: During market downturns, your **${monthly:,}** monthly contribution buys more shares at discounted prices, accelerating your recovery when markets rebound."
        )

    # Topic 7: General / Allocation Overview / Default
    else:
        return (
            f"{header_notice}### 💡 Personalized Financial Guidance\n\n"
            f"Based on your profile (**{age} y/o**, targeting **{goal}** over **{years} years**):\n\n"
            f"- **Portfolio Strategy**: Your **{risk}** mix of **{alloc.get('Stocks', 0)}% Stocks**, **{alloc.get('Bonds', 0)}% Bonds**, and **{alloc.get('Real Estate', 0)}% Real Estate** optimizes growth while cushioning volatility.\n"
            f"- **Expected Outcome**: Your median projected capital at Year {years} is **${med_val:,}**.\n"
            f"- **Pro Tip**: You can type specific questions about *rebalancing*, *crypto*, *risk*, *how to start*, or *inflation* to get tailored advice!"
        )
