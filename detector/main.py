import os
import cv2
import numpy as np
from fastapi import FastAPI, UploadFile, File, Form
from fastapi.responses import JSONResponse
from ultralytics import YOLO

app = FastAPI(title="WoodGuard Pest Detector")

# Load the pre-trained YOLOv8 model (downloads automatically on first run)
model = YOLO('yolov8n.pt')

@app.get("/health")
def health_check():
    return {"ok": True, "detector_mode": "yolov8"}

@app.post("/detect")
async def detect_pest(
    file: UploadFile = File(...),
    pest_labels: str = Form(default="")
):
    try:
        # Read image
        contents = await file.read()
        nparr = np.frombuffer(contents, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if img is None:
            return JSONResponse(status_code=400, content={"message": "Invalid image file"})

        # Run inference
        results = model(img)
        result = results[0]

        detected = False
        boxes_data = []
        best_confidence = 0.0
        best_label = None

        target_labels = [lbl.strip().lower() for lbl in pest_labels.split(",")] if pest_labels else []

        for box in result.boxes:
            conf = float(box.conf[0])
            cls_id = int(box.cls[0])
            label_name = result.names[cls_id].lower()

            # Check if this class is considered a pest
            if not target_labels or label_name in target_labels:
                detected = True
                if conf > best_confidence:
                    best_confidence = conf
                    best_label = label_name
                
                # Extract coordinates
                x1, y1, x2, y2 = map(int, box.xyxy[0])
                boxes_data.append({
                    "label": label_name,
                    "confidence": conf,
                    "box": [x1, y1, x2, y2]
                })

                # Draw bounding box on image (optional, can be saved or returned)
                cv2.rectangle(img, (x1, y1), (x2, y2), (0, 0, 255), 2)
                cv2.putText(img, f"{label_name} {conf:.2f}", (x1, max(y1-10, 0)), 
                            cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 255), 2)

        return {
            "detected": detected,
            "label": best_label,
            "confidence": best_confidence if detected else 0.0,
            "boxes": boxes_data,
            "source": "yolo"
        }

    except Exception as e:
        return JSONResponse(status_code=500, content={"message": str(e)})
