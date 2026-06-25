def test_health(client):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


def test_metrics_authenticated(client, admin_token):
    resp = client.get("/api/metrics", headers={"Authorization": f"Bearer {admin_token}"})
    assert resp.status_code == 200
    assert "total_documents" in resp.json()


def test_list_batches_authenticated(client, admin_token):
    resp = client.get("/api/batches", headers={"Authorization": f"Bearer {admin_token}"})
    assert resp.status_code == 200
    assert "items" in resp.json()


def test_list_batches_unauthenticated(client):
    resp = client.get("/api/batches")
    assert resp.status_code == 401


def test_generate_demo_batch_admin(client, admin_token):
    resp = client.post(
        "/api/batches/generate-demo",
        json={"count": 3},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert "batch" in data
    assert len(data["documents"]) == 3


def test_generate_demo_batch_viewer_forbidden(client, viewer_token):
    resp = client.post(
        "/api/batches/generate-demo",
        json={"count": 3},
        headers={"Authorization": f"Bearer {viewer_token}"},
    )
    assert resp.status_code == 403


def test_list_documents_authenticated(client, admin_token):
    resp = client.get("/api/documents", headers={"Authorization": f"Bearer {admin_token}"})
    assert resp.status_code == 200
    assert "items" in resp.json()


def test_queue_authenticated(client, admin_token):
    resp = client.get("/api/queue", headers={"Authorization": f"Bearer {admin_token}"})
    assert resp.status_code == 200


def test_reports_summary_authenticated(client, admin_token):
    resp = client.get("/api/reports/summary", headers={"Authorization": f"Bearer {admin_token}"})
    assert resp.status_code == 200
    assert "total_documents" in resp.json()
