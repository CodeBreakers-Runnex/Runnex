from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import activities, chatbot, events, groups, pet, products, shoes, users
from app.routers import recovery
from app.routers import training
from app.routers import health_imports
from app.routers import coins, vip
from app.config import settings

app = FastAPI(
    title="Runnex API",
    docs_url="/docs" if settings.api_docs else None,
    redoc_url="/redoc" if settings.api_docs else None,
    openapi_url="/openapi.json" if settings.api_docs else None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://veloxy-run.web.app",
        "https://veloxy-run.firebaseapp.com",
        # App Android (Capacitor 8 serve o app em https://localhost) e iOS.
        # Sem estas origens o WebView bloqueia toda chamada autenticada no
        # preflight de CORS - o APK logava (Firebase direto), mas nao
        # conseguia salvar corrida nem carregar nada do backend.
        "https://localhost",
        "capacitor://localhost",
    ]
    # Vite local: so fora de producao.
    + (["http://localhost:5173"] if settings.environment != "production" else []),
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(users.router)
app.include_router(activities.router)
app.include_router(shoes.router)
app.include_router(pet.router)
app.include_router(groups.router)
app.include_router(events.router)
app.include_router(products.router)
app.include_router(chatbot.router)
app.include_router(recovery.router)
app.include_router(training.router)
app.include_router(health_imports.router)
app.include_router(coins.router)
app.include_router(vip.router)


@app.get("/health")
def health():
    return {"status": "ok"}
