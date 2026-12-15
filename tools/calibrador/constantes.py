# -*- coding: utf-8 -*-
"""Constantes compartilhadas: tipos do glTF, as 6 direções das faces, papéis e cores."""
import numpy as np

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT2": 4, "MAT3": 9, "MAT4": 16}
DIRS = [(0, 1), (0, -1), (1, 1), (1, -1), (2, 1), (2, -1)]
DNAME = ["+X", "-X", "+Y", "-Y", "+Z", "-Z"]
ROLES = ["sem arte", "frente", "verso", "lombada"]
RKEY = {"sem arte": None, "frente": "front", "verso": "back", "lombada": "spine"}
RCOL = {None: "#8a4a4a", "front": "#3fae6a", "back": "#4a7fd0", "spine": "#e6962f"}
NEUTRAL = "#5d6370"
