from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    DATABASE_URL: str = "sqlite:///./soundcite.db"
    UPLOAD_DIR: str = "./uploads"
    API_HOST: str = "0.0.0.0"
    API_PORT: int = 8000
    CORS_ORIGINS: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]
    LLM_API_KEY: str = ""
    LLM_API_BASE: str = "http://litellm.colby.edu:4000/v1"
    LLM_MODEL: str = "qwen-3.6-27b"
    COURTLISTENER_API_TOKEN: str = ""
    COURTLISTENER_API_BASE: str = "https://www.courtlistener.com/api/rest/v4/"

    class Config:
        env_file = ".env"


settings = Settings()
