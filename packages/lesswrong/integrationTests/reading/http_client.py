import json
import sys
import urllib.request


def lw(operation, items=None):
    url = f"http://127.0.0.1:{sys.argv[1]}/api/v1/{operation}?agent=atlas-review"
    body = json.dumps(items).encode() if items is not None else None
    request = urllib.request.Request(url, data=body,
                                     headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=30) as response:
        assert response.status == 200 and response.headers["X-Request-Id"]
        return json.load(response)


if len(sys.argv) == 2:
    pages = lw("search", [
        {"key": "phrase", "mode": "keyword", "query": '"deceptive alignment"'},
        {"key": "typo", "mode": "invalid"},
        {"key": "idea", "mode": "semantic", "query": "acting aligned until oversight ends"},
        {"key": "slow", "mode": "semantic", "query": "simulated timeout"},
    ])
    assert [(page["key"], page["status"]) for page in pages] == [
        ("phrase", "ok"), ("typo", "invalid"), ("idea", "ok"), ("slow", "timeout")
    ], pages
    evidence = {}
    for page in pages:
        for hit in page.get("hits", []):
            evidence.setdefault(hit["ref"], {})[page["key"]] = hit["match"]
    shared, = [ref for ref, matches in evidence.items() if len(matches) == 2]
    assert evidence[shared]["phrase"]["method"] == "keyword"
    assert evidence[shared]["idea"]["method"] == "semantic"
    print(shared)
else:
    ref = sys.argv[2]
    comment, missing = lw("fetch", [{"ref": ref}, {"ref": "post:missing"}])
    assert missing == {"status": "unavailable"}
    assert comment["karma"] == -7 and "deceptive alignment" in comment["body"]
    parents, = lw("get_comments", [{"ref": ref, "direction": "ancestors"}])
    assert parents["comments"][0]["ref"] == comment["parentRef"]
    citations, = lw("get_links", [{"ref": ref}])
    link, = citations["links"]
    assert link["sourceRef"] == ref
    for operation, item in [
        ("search", {"mode": "keyword", "query": '"deceptive alignment"'}),
        ("fetch", {"ref": ref}),
        ("get_comments", {"ref": ref, "direction": "ancestors"}),
        ("get_links", {"ref": ref}),
    ]:
        schema = lw(operation)
        assert schema["minItems"] == 1 and schema["maxItems"] == 50
        assert item.keys() <= schema["items"]["properties"].keys()
        single, = lw(operation, [item])
        assert single["status"] == "ok"
        batch = lw(operation, [dict(item, key=str(i)) for i in range(50)])
        assert batch == [dict(single, key=str(i)) for i in range(50)]
    print(link["targetRef"])
