
<div align="center">

# BATIKMATCH

### WAStra AI STUDIO

**Discover the Story Behind Every Pattern.**

An Intelligent Platform for Batik Recognition, Visual Similarity Search, and Cultural Exploration.

<br/>

[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![React](https://img.shields.io/badge/React-Frontend-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-Bundler-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-Styling-38B2AC?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![PyTorch](https://img.shields.io/badge/PyTorch-Deep_Learning-EE4C2C?style=flat-square&logo=pytorch&logoColor=white)](https://pytorch.org/)

<br/>

*Bridging Indonesian cultural heritage and artificial intelligence through the power of computer vision.*

<br/>

[Overview](#-overview) •
[Features](#-application-features) •
[Architecture](#-system-architecture) •
[Motif Collection](#-indonesian-batik-collection) •
[Installation](#-getting-started) •
[Evaluation](#-model-evaluation) •
[Team](#-development-team)

</div>

---

## Overview

> Every batik pattern tells a story. BatikMatch helps you discover it.

Indonesia's batik heritage represents a remarkable diversity of visual patterns, regional identities, and philosophical meanings. However, identifying individual motifs can be challenging, particularly when different patterns share similar ornamental structures.

**BatikMatch — Wastra AI Studio** is an AI-powered web application designed to make Indonesian batik recognition and cultural exploration more accessible.

The platform integrates **Convolutional Neural Networks (CNN)** and **Content-Based Image Retrieval (CBIR)** through a fine-tuned **EfficientNet-B0** architecture. By combining image classification, L2-normalized feature embeddings, and Cosine Similarity, BatikMatch enables users to identify batik motifs and discover visually related patterns.

### What Makes BatikMatch Different?

| Capability | Description |
|:---|:---|
| **AI-Powered Recognition** | Automatically classifies images into 15 Indonesian batik motif categories using EfficientNet-B0. |
| **Visual Similarity Search** | Retrieves visually related motifs through L2-normalized feature embeddings and Cosine Similarity. |
| **Confidence & OOD Guard** | Applies confidence thresholds and Out-of-Distribution safeguards to handle uncertain predictions. |
| **Cultural Encyclopedia** | Presents motif origins, wastra classifications, pattern anatomy, and philosophical meanings. |
| **User & Admin Experience** | Provides scan history, favorites, reporting, interface preferences, and administrative threshold calibration. |

---

## Application Features

BatikMatch is organized into several interactive modules designed to connect AI-based image analysis with cultural learning.

### 01 — Batik Scanning Studio

**From image input to intelligent recognition.**

- Upload batik images through drag-and-drop or file selection.
- Capture images directly using the device camera.
- Crop images using an interactive 1:1 framing tool.
- Focus the model on the main ornamental region before analysis.

### 02 — AI Recognition & Visual Retrieval

**Go beyond classification. Discover visually related motifs.**

- Predict the most likely batik motif category.
- Display model confidence scores and similarity scores.
- Retrieve Top-K visually similar motifs through CBIR.
- Apply confidence thresholds and OOD safeguards.
- Explore detailed cultural information through dedicated sections:
  - Philosophy & Meaning
  - History & Origin
  - Pattern Anatomy & Isen
  - Traditional Rules & Attire

### 03 — Motif Encyclopedia & Comparison

**Explore the diversity of Indonesian wastra.**

- Browse the collection of 15 batik motif categories.
- Explore motifs based on names, regional origins, and wastra classifications.
- Compare two motifs side by side.
- Examine their visual characteristics and cultural meanings.

### 04 — Scan History & Favorites

**Keep every discovery within reach.**

- Automatically maintain scan history.
- Save selected motifs to personal favorites.
- Revisit previous analysis results.

### 05 — Data Center, Reports & Settings

**Additional tools for application insights and management.**

| Module | Capabilities |
|:---|:---|
| **Data Center** | Displays motif-class distribution, geographical origins, and model architecture information. |
| **Reports** | Provides scan statistics and report exports in CSV and JSON formats. |
| **User Settings** | Supports Top-K configuration, crop-ratio preferences, and interface customization. |
| **Admin Settings** | Provides confidence and similarity threshold configuration. |

---

## System Architecture

BatikMatch combines two computer vision tasks within a unified image-processing pipeline: motif classification and visual similarity retrieval.

### 1. Image Processing & Inference Pipeline

```mermaid
flowchart TD
    A["Image Input<br/>Upload / Camera"] --> B["MIME Type & File Size Validation"]
    B --> C["1:1 Cropping & Preprocessing"]
    C --> D["EfficientNet-B0 Backbone"]

    D --> E["Classification Head"]
    D --> F["Feature Extractor"]

    E --> G["Predicted Motif Class"]
    G --> H["Confidence & OOD Threshold Guard"]

    F --> I["L2-Normalized Embedding"]
    I --> J["Cosine Similarity Search"]
    J --> K["Top-K Similar Motifs"]

    H --> L["Analysis Results"]
    K --> L
    L --> M["Cultural Information"]
```

### 2. Full-Stack Architecture

```mermaid
flowchart TB
    USER["User / Administrator"]

    subgraph FRONTEND["Frontend Layer"]
        FE["React + Vite + Tailwind CSS"]
        LS[("LocalStorage<br/>History, Favorites & Preferences")]
        FE <--> LS
    end

    subgraph BACKEND["Backend Layer"]
        API["FastAPI + Uvicorn<br/>REST API"]
        STORE["Catalog, Calibration<br/>& Application Store"]
    end

    subgraph AI["AI & Retrieval Layer"]
        MODEL["EfficientNet-B0<br/>PyTorch"]
        RETRIEVAL["Feature Embedding<br/>Cosine Similarity"]
    end

    USER --> FE
    FE <-->|"JSON / Multipart"| API
    API <--> STORE
    API --> MODEL
    MODEL --> RETRIEVAL
    RETRIEVAL --> API
    API --> FE
```

### Core Technologies

| Component | Technology | Responsibility |
|:---|:---|:---|
| Frontend | React, Vite | Interactive web application |
| Styling | Tailwind CSS | Responsive user interface |
| Backend | FastAPI, Uvicorn | REST API and application services |
| Deep Learning | PyTorch | Model execution and inference |
| CNN Backbone | EfficientNet-B0 | Motif classification and feature extraction |
| Feature Processing | L2 Normalization | Feature-vector normalization |
| Retrieval Algorithm | Cosine Similarity | Visual similarity measurement |
| Persistence | LocalStorage | User history, favorites, and preferences |

---

## Indonesian Batik Collection

BatikMatch covers 15 motif categories representing different traditional patterns and regional characteristics across Indonesia.

| No. | Motif | Category / Wastra Tradition |
|:---:|:---|:---|
| 01 | Parang | Classical / Inland |
| 02 | Kawung | Classical / Inland |
| 03 | Sidomukti | Classical / Inland |
| 04 | Sidoluhur | Classical / Inland |
| 05 | Truntum | Classical / Inland |
| 06 | Sekar Jagad | Classical / Inland |
| 07 | Tambal | Classical / Inland |
| 08 | Ceplok | Classical / Inland |
| 09 | Nitik | Classical / Inland |
| 10 | Sogan | Classical / Inland |
| 11 | Megamendung | Coastal |
| 12 | Tujuh Rupa | Coastal |
| 13 | Gentongan | Coastal |
| 14 | Priyangan | Regional |
| 15 | Batik Bali / Simbut | Regional |

---

## Technology Stack

The application combines modern web development technologies with deep learning and computer vision components.

| Layer | Technology |
|:---|:---|
| Programming Language | Python, JavaScript |
| Frontend Framework | React |
| Frontend Build Tool | Vite |
| CSS Framework | Tailwind CSS |
| Backend Framework | FastAPI |
| API Server | Uvicorn |
| Deep Learning Framework | PyTorch |
| CNN Architecture | EfficientNet-B0 |
| Image Processing | Pillow / OpenCV |
| Feature Processing | NumPy |
| Similarity Measurement | Cosine Similarity |
| Client-Side Persistence | LocalStorage |
| Version Control | Git & GitHub |

---

## Project Structure

```text
batiklens/
│
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI entry point & middleware
│   │   ├── engine.py                # EfficientNet-B0 inference & CBIR
│   │   ├── calibration.py           # Prediction threshold calibration
│   │   ├── catalog.py               # 15-motif encyclopedia metadata
│   │   ├── config.py                # Environment and path configuration
│   │   ├── deps.py                  # Dependency injection
│   │   ├── store.py                 # Application state and logging
│   │   ├── models/                  # Pydantic schemas
│   │   └── routes/                  # API endpoints
│   │
│   ├── tests/                       # API testing
│   ├── tools/                       # Threshold calibration utilities
│   ├── model_refinements.py         # Embedding and OOD refinements
│   └── security_and_thresholds.py   # Upload validation and admin guards
│
├── frontend/
│   ├── public/
│   │   └── motif/                   # Motif images and local assets
│   │
│   └── src/
│       └── modules/
│           └── extras/              # Data Center, Reports & Settings
│
├── ml/                              # Training, embedding and evaluation
│
├── src/                             # Dataset EDA and preprocessing scripts
│
└── README.md
```

---

## Getting Started

Follow these steps to set up and run BatikMatch locally.

### Prerequisites

Make sure the following tools are installed:

| Requirement | Version |
|:---|:---|
| Python | 3.10+ |
| Node.js | 18+ |
| npm | Included with Node.js |
| Git | Latest stable version |

### 01. Clone the Repository

```bash
git clone https://github.com/lindanggara/batikmatch.git
cd batikmatch
```

### 02. Set Up the Backend

Navigate to the backend directory:

```powershell
cd backend

python -m venv .venv

.\.venv\Scripts\Activate.ps1

pip install -r requirements.txt
```

Start the FastAPI development server:

```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The interactive API documentation is available at:

**Swagger UI:** http://localhost:8000/docs

### 03. Set Up the Frontend

Open a separate terminal from the project root:

```powershell
cd frontend

npm install

npm run dev
```

Access the application through:

**Frontend:** http://localhost:5173

### 04. Production Build

To generate an optimized frontend build:

```powershell
cd frontend

npm run build
```

The production-ready assets are generated in:

```text
frontend/dist/
```

---

## Model Evaluation

BatikMatch evaluates model performance through classification metrics, retrieval metrics, and inference performance.

The evaluation workflow uses the project's evaluation scripts:

```powershell
cd D:\batiklens

.\backend\.venv\Scripts\python.exe ml\evaluate.py
```

### Evaluation Metrics

| Evaluation Component | Metric | Description |
|:---|:---|:---|
| Classification | Accuracy | Overall prediction accuracy across 15 classes. |
| Classification | Macro Precision | Average precision across all motif classes. |
| Classification | Macro Recall | Average recall across all motif classes. |
| Classification | Macro F1-Score | Balance between macro precision and macro recall. |
| Visual Retrieval | Precision@5 | Relevance of the five highest-ranked retrieval results. |
| Visual Retrieval | mAP | Overall ranking quality of similarity retrieval. |
| System Performance | Inference Latency | Average time required to process an image. |

### Experimental Results

Record the actual measurements obtained from the evaluation process below.

| Metric | Evaluation Result |
|:---|:---:|
| Accuracy | Pending |
| Macro Precision | Pending |
| Macro Recall | Pending |
| Macro F1-Score | Pending |
| Precision@5 | Pending |
| Mean Average Precision | Pending |
| Average Inference Latency | Pending |

> Evaluation values should be obtained from the actual test set. Do not substitute estimated values for experimental measurements.

---

## Development Team

BatikMatch is developed by students of **Applied Data Science — Electronic Engineering Polytechnic Institute of Surabaya (PENS)**.

| Team Member |
|:---|
| Linda Anggara Wati |
| Yuhanidz Habibah |
| Intan Azzuhra Permadani |
| Siti Cholilah Mi'Rodtul Rohma |

**Project Repository:** [github.com/lindanggara/batikmatch](https://github.com/lindanggara/batikmatch)

---

<div align="center">

## BATIKMATCH

### Wastra AI Studio

*Preserving Indonesian Heritage Through Artificial Intelligence.*

**EXPLORE · RECOGNIZE · APPRECIATE**

</div>
