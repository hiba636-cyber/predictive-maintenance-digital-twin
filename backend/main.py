import asyncio
import json
import random
from datetime import datetime
import joblib
import numpy as np
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Predictive Maintenance Digital Twin API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

clf = joblib.load("models/anomaly_classifier.pkl")
reg = joblib.load("models/rul_regressor.pkl")

machine_state = {
    "wear": 15.0,
    "fault_injected": False,
    "fault_type": None
}

def diagnose_component(temp: float, vib: float, pressure: float) -> tuple[str, str]:
    if vib > 5.0:
        return "CRITICAL", "Bearing_Assembly"
    if temp > 88.0:
        return "CRITICAL", "Cooling_Unit"
    if pressure < 86.0:
        return "WARNING", "Pressure_Valve"
    if vib > 3.8 or temp > 80.0:
        return "WARNING", "Main_Rotor"
    return "HEALTHY", "None"

@app.post("/api/simulate-fault/{fault_type}")
def inject_fault(fault_type: str):
    machine_state["fault_injected"] = True
    machine_state["fault_type"] = fault_type.upper()
    return {"message": f"Injected fault: {machine_state['fault_type']}"}

@app.post("/api/maintenance/reset")
def perform_maintenance():
    machine_state["wear"] = 5.0
    machine_state["fault_injected"] = False
    machine_state["fault_type"] = None
    return {"message": "Maintenance completed."}

@app.websocket("/ws/telemetry")
async def telemetry_stream(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            machine_state["wear"] = min(100.0, machine_state["wear"] + 0.15)
            w = machine_state["wear"]

            temp = 65.0 + (w * 0.25) + random.uniform(-1.2, 1.2)
            vib = 1.2 + (w * 0.04) + random.uniform(-0.15, 0.15)
            pressure = 100.0 - (w * 0.12) + random.uniform(-0.8, 0.8)

            if machine_state["fault_injected"]:
                if machine_state["fault_type"] == "OVERHEAT":
                    temp += 22.0
                elif machine_state["fault_type"] == "BEARING_VIBRATION":
                    vib += 4.2

            features = np.array([[temp, vib, pressure, w]])
            failure_prob = float(clf.predict_proba(features)[0][1])
            estimated_rul = max(0.0, float(reg.predict(features)[0]))
            status, at_risk_part = diagnose_component(temp, vib, pressure)

            if failure_prob > 0.75 and status == "HEALTHY":
                status = "WARNING"

            payload = {
                "timestamp": datetime.now().strftime("%H:%M:%S"),
                "sensors": {
                    "temperature": round(temp, 1),
                    "vibration": round(vib, 2),
                    "pressure": round(pressure, 1),
                    "wear_percent": round(w, 1)
                },
                "ai_prediction": {
                    "status": status,
                    "risk_score": round(failure_prob * 100, 1),
                    "estimated_rul_hours": round(estimated_rul, 1),
                    "at_risk_component": at_risk_part
                }
            }

            await websocket.send_text(json.dumps(payload))
            await asyncio.sleep(1.0)

    except WebSocketDisconnect:
        print("Frontend disconnected.")
