# backend/tests/test_api_endpoints.py
import pytest
import httpx
from backend.main import app

@pytest.mark.asyncio
async def test_health_check_endpoint():
    # Use httpx.ASGITransport to support newer HTTPX versions async requests
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        response = await ac.get("/health")
        
    assert response.status_code == 200
    json_data = response.json()
    
    assert "status" in json_data
    assert "environment" in json_data
    assert "services" in json_data
    
    services = json_data["services"]
    assert "database" in services
    assert "resend" in services
    assert "fcm" in services
