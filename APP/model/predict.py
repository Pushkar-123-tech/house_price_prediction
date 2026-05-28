import os
import sys
import json
import pickle
import pandas as pd
import numpy as np

# =====================================================
# MODEL PATHS
# =====================================================

base_dir = os.path.dirname(os.path.abspath(__file__))
root_dir = os.path.normpath(os.path.join(base_dir, ".."))

model_path = os.path.join(base_dir, "house_price_model.pkl")
encoder_path = os.path.join(base_dir, "encoder.pkl")

if not os.path.exists(model_path):
    model_path = os.path.join(root_dir, "house_price_model.pkl")

if not os.path.exists(encoder_path):
    encoder_path = os.path.join(root_dir, "encoder.pkl")

with open(model_path, "rb") as file:
    model = pickle.load(file)

with open(encoder_path, "rb") as file:
    encoder = pickle.load(file)

# =====================================================
# GET INPUT DATA
# =====================================================

if len(sys.argv) > 1:
    data = json.loads(sys.argv[1])
else:
    # read JSON from stdin (when invoked with stdin)
    try:
        data = json.load(sys.stdin)
    except Exception:
        # fallback: empty dict
        data = {}

# =====================================================
# EXTRACT VALUES
# =====================================================

carpet_area = float(data['carpet_area'])

bathroom = float(data['bathroom'])

balcony = float(data['balcony'])

bhk = float(data['bhk'])

floor_number = float(data['floor_number'])

total_floor = float(data['total_floor'])

location_freq = float(data['location_freq'])

location_price_level = float(
    data['location_price_level']
)

transaction = data['transaction']

furnishing = data['furnishing']

# =====================================================
# FEATURE ENGINEERING
# =====================================================

area_per_room = carpet_area / bhk

bathroom_per_bhk = bathroom / bhk

room_density = bhk / carpet_area

floor_ratio = floor_number / total_floor

location_bhk = location_freq * bhk

# =====================================================
# CREATE DATAFRAME
# =====================================================

sample_input = pd.DataFrame({

    'Carpet Area': [carpet_area],

    'Bathroom': [bathroom],

    'Balcony': [balcony],

    'BHK': [bhk],

    'Floor_Number': [floor_number],

    'Total_Floor': [total_floor],

    'location_freq': [location_freq],

    'location_price_level': [
        location_price_level
    ],

    'area_per_room': [area_per_room],

    'bathroom_per_bhk': [
        bathroom_per_bhk
    ],

    'room_density': [room_density],

    'floor_ratio': [floor_ratio],

    'location_bhk': [location_bhk],

    'Transaction': [transaction],

    'Furnishing': [furnishing]
})

# =====================================================
# ENCODE
# =====================================================

categorical_cols = [
    'Transaction',
    'Furnishing'
]

sample_input[categorical_cols] = (
    encoder.transform(
        sample_input[categorical_cols]
    )
)

# =====================================================
# PREDICT
# =====================================================

pred_log = model.predict(sample_input)

pred_price_per_sqft = np.expm1(pred_log)[0]

final_price = pred_price_per_sqft * carpet_area

output = {
    "estimated_price": round(final_price, 2),
    "currency": "INR",
}

print(json.dumps(output))