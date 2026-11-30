"""ЛР 7. Простейший веб-сервер на FastAPI для нагрузочного теста JMeter.
Запуск: uvicorn main:app --reload  →  http://127.0.0.1:8000"""
from fastapi import FastAPI

app = FastAPI()
users = []          # «база» в памяти: сюда складываем всех, кто пришёл с запросом


@app.get("/")
def root():
    return {"message": "Lab 7 server is running"}


@app.get("/users")
def add_user(name: str, age: int):
    # ручка users: параметры name и age приходят в строке запроса ?name=...&age=...
    users.append({"name": name, "age": age})
    return {"id": len(users), "name": name, "age": age}


@app.get("/stats")
def stats():
    # сколько запросов дошло до сервера — сверяем с числом запросов в JMeter
    return {"users_received": len(users)}
